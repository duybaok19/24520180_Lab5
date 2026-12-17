import { useEffect, useRef, useState } from 'react';
import { getCurrentIdToken, onAuthChange, signInWithGoogle, signOutUser } from './firebase.js';
import { useRealtimeRoom } from './useRealtimeRoom.js';

const MAX_TEXT_LENGTH = 1000;

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
});

const formatTime = (createdAt) => timeFormatter.format(new Date(createdAt));

const messagesUrl = (roomId) =>
  `${import.meta.env.VITE_API_URL}/api/v2/rooms/${encodeURIComponent(roomId)}/messages`;

const mergeMessages = (current, incoming) => {
  const byId = new Map([...current, ...incoming].map((message) => [message._id, message]));
  return [...byId.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
};

async function fetchHistory(roomId, signal) {
  const token = await getCurrentIdToken();
  const response = await fetch(messagesUrl(roomId), {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!response.ok) {
    throw new Error('History request failed');
  }

  return response.json();
}

async function sendMessage(roomId, text) {
  const token = await getCurrentIdToken();
  const response = await fetch(messagesUrl(roomId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (response.status !== 201) {
    throw new Error('Send request failed');
  }

  return response.json();
}

function SignInPanel() {
  const [failed, setFailed] = useState(false);

  const handleSignIn = async () => {
    setFailed(false);

    try {
      await signInWithGoogle();
    } catch {
      setFailed(true);
    }
  };

  return (
    <section>
      <button type="button" onClick={handleSignIn}>
        Đăng nhập với Google
      </button>
      {failed && <p role="alert">Không đăng nhập được</p>}
    </section>
  );
}

function RoomSession({ roomId, user }) {
  const [messages, setMessages] = useState([]);
  const [historyStatus, setHistoryStatus] = useState('loading');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const sendingRef = useRef(false);

  const handleRealtime = (message) => {
    setMessages((current) => mergeMessages(current, [message]));
  };

  useRealtimeRoom(user ? roomId : null, handleRealtime);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;

    fetchHistory(roomId, signal)
      .then((rows) => {
        if (signal.aborted) {
          return;
        }

        setMessages((current) => mergeMessages(current, rows));
        setHistoryStatus('ready');
      })
      .catch(() => {
        if (!signal.aborted) {
          setHistoryStatus('error');
        }
      });

    return () => controller.abort();
  }, [roomId, user]);

  if (!user) {
    return <SignInPanel />;
  }

  const trimmedText = text.trim();

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (trimmedText === '' || sendingRef.current) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setSendFailed(false);

    try {
      const created = await sendMessage(roomId, trimmedText);
      setMessages((current) => mergeMessages(current, [created]));
      setText('');
    } catch {
      setSendFailed(true);
    }

    sendingRef.current = false;
    setSending(false);
  };

  return (
    <section>
      <header>
        <span>{user.displayName}</span>
        <button type="button" onClick={() => signOutUser()}>
          Đăng xuất
        </button>
      </header>

      {historyStatus === 'loading' && <p>Đang tải tin nhắn</p>}
      {historyStatus === 'error' && <p role="alert">Không tải được tin nhắn</p>}

      <div role="log" aria-live="polite">
        <ul>
          {messages.map(({ _id, senderName, text: messageText, createdAt }) => (
            <li key={_id}>
              <strong>{senderName}</strong> <span>{messageText}</span>{' '}
              <time dateTime={createdAt}>{formatTime(createdAt)}</time>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          aria-label="Tin nhắn"
          maxLength={MAX_TEXT_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" disabled={sending || trimmedText === ''}>
          Gửi
        </button>
      </form>

      {sendFailed && <p role="alert">Không gửi được tin nhắn</p>}
    </section>
  );
}

export function ChatRoom({ roomId }) {
  const [user, setUser] = useState(null);

  useEffect(() => onAuthChange(setUser), []);

  return <RoomSession key={`${roomId}:${user?.uid ?? ''}`} roomId={roomId} user={user} />;
}