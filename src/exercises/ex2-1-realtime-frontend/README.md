# Exercise 2.1: Real-time hook không rò rỉ WebSocket và Firebase v10

## Yêu cầu (slide 13, 25)
- `useRealtimeRoom(roomId)`: effect chỉ phụ thuộc `[roomId, dispatch]`, KHÔNG có `messages`.
- Cleanup: `channel.unbind_all()`, `pusher.unsubscribe(...)`, `pusher.disconnect()`.
- Key lấy từ `import.meta.env.VITE_PUSHER_KEY` và `VITE_PUSHER_CLUSTER`.
- Firebase v10+ modular: `initializeApp`, `getAuth`, `GoogleAuthProvider`, `signInWithPopup`.
- Chọn MỘT tên event dùng chung client và server (slide dùng lẫn `chat-message` và `new-message`).

## File
- `useRealtimeRoom.js` (+ test khi viết)
- `firebase.js`
- `ChatRoom.jsx`

## Kiểm chứng
Chrome DevTools, Network, lọc WS: đúng 1 kết nối đang mở sau 20 tin nhắn. Lưu ý StrictMode ở dev mở rồi đóng một kết nối đầu. Ảnh vào `docs/verification/`.
