# Exercise 1.2: Express 5 và Mongoose 8 atomic $inc

## Yêu cầu (slide 11, 24)
- Schema `EvidenceReel`: `endorsements: { type: Number, default: 0, min: 0 }`, `fps`, `verticalRecoilDeg` bắt buộc, `{ timestamps: true }`. Bỏ `likes: String`.
- `PATCH /api/v2/reels/:id/endorse` chỉ dùng `findByIdAndUpdate(id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true })`.
- Cấm đọc rồi sửa rồi lưu (mất cập nhật khi đồng thời).
- Express 5, Mongoose 8: không callback, không `useNewUrlParser`.

## File
- `EvidenceReel.js` (model)
- `reelsRouter.js` (nhận model qua tham số để test bằng model giả) (+ test khi viết)

## Kiểm chứng
Id sai kiểu trả 400, id không tồn tại trả 404; gọi đồng thời N lần thì `endorsements` tăng đúng N. Ảnh vào `docs/verification/`.
