const ROOM_ID_PATTERN = /^[a-z0-9-]{1,40}$/;
const MAX_MESSAGE_LENGTH = 1000;
const TOOL_NAME = 'sendSupportMessage';

const isControlCharacter = (character) => {
  const code = character.charCodeAt(0);
  return code <= 0x08 || (code >= 0x0b && code <= 0x1f) || code === 0x7f;
};

const cleanMessage = (text) =>
  [...text]
    .filter((character) => !isControlCharacter(character))
    .join('')
    .trim();

export function createPostSupportMessage({ baseUrl, getIdToken, fetchFn = fetch }) {
  return async (roomId, message) => {
    const token = await getIdToken();
    if (!token) throw new Error('Not signed in');

    const response = await fetchFn(`${baseUrl}/api/v2/rooms/${roomId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: message }),
    });

    if (response.status !== 201) throw new Error('Send failed');
  };
}

export function createSendSupportMessageTool({ postMessage, askUser }) {
  return {
    name: TOOL_NAME,
    description:
      'Post a message to a chat room as the signed-in user. This changes data, so the user must confirm every message first.',
    inputSchema: {
      type: 'object',
      properties: { roomId: { type: 'string' }, message: { type: 'string' } },
      required: ['roomId', 'message'],
    },
    annotations: { readOnlyHint: false, untrustedContentHint: true },
    execute: async (input, client) => {
      const roomId = input?.roomId;
      const message = typeof input?.message === 'string' ? cleanMessage(input.message) : '';
      const isValid =
        typeof roomId === 'string' &&
        ROOM_ID_PATTERN.test(roomId) &&
        message.length >= 1 &&
        message.length <= MAX_MESSAGE_LENGTH;
      if (!isValid) throw new Error('Invalid input');

      const approved = await client.requestUserInteraction(() => askUser({ roomId, message }));
      if (approved !== true) throw new Error('Action canceled by user');

      await postMessage(roomId, message);
      return { status: 'sent', roomId };
    },
  };
}
