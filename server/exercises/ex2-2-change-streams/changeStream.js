const PIPELINE = [{ $match: { operationType: 'insert' } }];
const CHAT_EVENT = 'chat-message';

const closeQuietly = async (stream) => {
  try {
    await stream.close();
  } catch {
    return;
  }
};

export function startMessageStream({
  Message,
  pusher,
  retryDelayMs = 2000,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  onError = console.error,
}) {
  let current = null;
  let stopped = false;
  let retryTimer = null;

  const scheduleRetry = () => {
    retryTimer = setTimer(() => {
      retryTimer = null;
      if (!stopped) {
        open();
      }
    }, retryDelayMs);
  };

  const open = () => {
    let stream;

    try {
      stream = Message.watch(PIPELINE);
    } catch (error) {
      onError(error);
      scheduleRetry();
      return;
    }

    current = stream;

    stream.on('change', async (event) => {
      if (stopped || stream !== current) {
        return;
      }

      const doc = event?.fullDocument;

      if (!doc) {
        return;
      }

      try {
        await pusher.trigger(`room-${doc.roomId}`, CHAT_EVENT, {
          _id: String(doc._id),
          text: doc.text,
          senderName: doc.senderName,
          role: doc.role,
          createdAt: doc.createdAt,
        });
      } catch (error) {
        onError(error);
      }
    });

    stream.on('error', (error) => {
      if (stopped || stream !== current) {
        return;
      }

      current = null;
      onError(error);
      closeQuietly(stream);
      scheduleRetry();
    });
  };

  const stop = async () => {
    if (stopped) {
      return;
    }

    stopped = true;

    if (retryTimer !== null) {
      clearTimer(retryTimer);
      retryTimer = null;
    }

    const stream = current;
    current = null;

    if (stream) {
      try {
        await stream.close();
      } catch (error) {
        onError(error);
      }
    }
  };

  open();

  return { stop };
}