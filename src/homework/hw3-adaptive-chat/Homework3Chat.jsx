import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ChatRoom } from '../../exercises/ex2-1-realtime-frontend/ChatRoom.jsx';
import './Homework3Chat.css';

const ROOMS = [
  { id: 'appeal-hub', label: 'Community Appeal Hub' },
  { id: 'tactical-room', label: 'Phòng chiến thuật' },
];

export function Homework3Chat({ rooms = ROOMS }) {
  const [roomId, setRoomId] = useState(rooms[0].id);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const current = rooms.find((room) => room.id === roomId) ?? rooms[0];

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const selectRoom = (id) => {
    setRoomId(id);
    setOpen(false);
  };

  return (
    <main className="hw3">
      <h1>Homework 3: Adaptive Chat Workspace</h1>
      <Link to="/">Về trang chủ</Link>
      <div className="hw3-workspace">
        <button
          ref={toggleRef}
          type="button"
          className="hw3-drawer-toggle"
          aria-expanded={open}
          aria-controls="hw3-rooms"
          onClick={() => setOpen((value) => !value)}
        >
          Danh sách phòng
        </button>
        <nav id="hw3-rooms" aria-label="Chọn phòng" data-open={open ? 'true' : 'false'}>
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              aria-pressed={room.id === current.id}
              onClick={() => selectRoom(room.id)}
            >
              {room.label}
            </button>
          ))}
        </nav>
        <section aria-labelledby="hw3-room-title">
          <h2 id="hw3-room-title">{current.label}</h2>
          <ChatRoom roomId={current.id} />
        </section>
      </div>
    </main>
  );
}
