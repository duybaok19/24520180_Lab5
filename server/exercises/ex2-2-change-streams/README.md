# Exercise 2.2: Change Streams và API xác thực token

## Model `Message`
- Trường: `roomId`, `senderUid`, `senderName`, `role`, `text`, kèm `{ timestamps: true }`.
- `roomId`: bắt buộc, chỉ gồm chữ thường, số và dấu gạch ngang, dài 1 đến 40 ký tự (tên phòng đi vào tên kênh Pusher nên phải chặt).
- `senderUid`: bắt buộc, tối đa 128 ký tự. `senderName`: bắt buộc, tối đa 60 ký tự.
- `role`: `user` hoặc `agent`, mặc định `user`.
- `text`: bắt buộc, cắt khoảng trắng hai đầu, từ 1 đến 1000 ký tự.

## `verifyFirebaseToken`
- Không có header `Authorization: Bearer <token>`: 401 `{ error: 'Missing token' }`.
- Token sai hoặc hết hạn: 401 `{ error: 'Unauthorized' }`, không lộ nội dung lỗi gốc.
- Token đúng: gắn `req.user` (token đã giải mã) và gọi `next()` đúng một lần.
- Luôn chạy TRƯỚC mọi thao tác ghi MongoDB.

## `chatRouter`
- `POST /api/v2/rooms/:roomId/messages` (cần token): body `{ text }`. `senderUid` và `senderName` lấy từ `req.user`, `role` do server đặt là `user`; mọi `senderUid`, `role`, `senderName` trong body bị bỏ qua. Trả 201 với tài liệu vừa tạo.
- `GET /api/v2/rooms/:roomId/messages` (cần token): trả tối đa 50 tin mới nhất của phòng, theo thứ tự cũ đến mới.
- `roomId` hoặc `text` không hợp lệ: 400. Router KHÔNG gọi Pusher, việc phát tin là của Change Stream.
- `senderName` lấy từ `req.user.name`; nếu token không có `name` thì dùng `Anonymous`; cắt còn tối đa 60 ký tự để không bị model từ chối.
- Router nhận `{ Message, verifyIdToken }` và tự áp `createVerifyFirebaseToken` cho cả hai route; route định nghĩa đủ đường dẫn `/api/v2/rooms/:roomId/messages` và gắn bằng `app.use(router)`.

## `changeStream`
- `Message.watch([{ $match: { operationType: 'insert' } }])`.
- Mỗi insert: `pusher.trigger('room-' + roomId, 'chat-message', { _id: chuỗi, text, senderName, role, createdAt })`.
- Lỗi trigger không làm sập tiến trình (bắt và ghi log). Lỗi stream: đóng và mở lại sau một khoảng chờ. Có hàm `stop()` để dừng.

## Bảo mật
- Khóa lấy từ `process.env`. `PUSHER_SECRET` chỉ ở server.
- Change Streams cần replica set (MongoDB Atlas dùng được).