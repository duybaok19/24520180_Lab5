# Exercise 2.2: Change Streams và API xác thực token

## Yêu cầu (slide 14, 27)
- Schema `Message`: `roomId`, `senderUid`, `senderName`, `role`, `text`, `{ timestamps: true }`.
- `Message.watch([{ $match: { operationType: 'insert' } }])` rồi `pusher.trigger(`room-${roomId}`, EVENT, payload)` với `_id` là chuỗi.
- Xử lý lỗi stream và subscribe lại.
- Middleware `verifyFirebaseToken`: không có Bearer token thì 401, token sai thì 401, chạy TRƯỚC khi ghi MongoDB.
- Khóa lấy từ `process.env`, không hardcode.

## File
- `Message.js`
- `changeStream.js`
- `verifyFirebaseToken.js`
- `chatRouter.js` (+ test khi viết)

## Lưu ý
Change Streams cần replica set (MongoDB Atlas dùng được). Pusher secret chỉ ở server.

## Kiểm chứng
POST không token trả 401; có token hợp lệ trả 201 và client nhận tin ngay không cần tải lại. Ảnh vào `docs/verification/`.
