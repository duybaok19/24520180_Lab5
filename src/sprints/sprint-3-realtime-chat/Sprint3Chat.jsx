import { useState } from 'react';
import { Link } from 'react-router';
import { ChatRoom } from '../../exercises/ex2-1-realtime-frontend/ChatRoom.jsx';
import './Sprint3Chat.css';

const ROOMS = ['appeal-hub', 'hen-ho'];

export function Sprint3Chat() {
  const [roomId, setRoomId] = useState('appeal-hub');

  return (
    <main className="sprint-3">
      <h1>Sprint 3: Phòng chat thời gian thực</h1>
      <Link to="/">Về trang chủ</Link>
      <nav aria-label="Chọn phòng">
        {ROOMS.map((room) => (
          <button
            key={room}
            type="button"
            aria-pressed={room === roomId}
            onClick={() => setRoomId(room)}
          >
            {`Phòng ${room}`}
          </button>
        ))}
      </nav>
      <ChatRoom roomId={roomId} />
    </main>
  );
}