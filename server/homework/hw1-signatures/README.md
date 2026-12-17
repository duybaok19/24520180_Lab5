# Homework 1: Chữ ký kháng nghị idempotent (server)

Dữ liệu trong bài này hoàn toàn hư cấu, chỉ dùng để minh họa.

## Yêu cầu (slide 19, 30)
- Model Mongoose 8 `AppealSignature` với chỉ mục duy nhất ghép `{ reelId, voterHash }`.
- `POST /api/v2/reels/:id/signatures`: chèn chữ ký, rồi mới `$inc` bộ đếm; trùng khóa (E11000) trả 409 và không tăng bộ đếm.
- `voterHash = sha256(req.ip + req.user.uid)`.

## `voterHash.js`
- `createVoterHash(ip, uid)` trả chuỗi hex 64 ký tự thường của SHA-256 trên chuỗi `ip + uid` (UTF-8). Thiếu `ip` (undefined/null) được coi là chuỗi rỗng.
- Cùng (ip, uid) luôn cho cùng kết quả; đổi ip hoặc uid cho kết quả khác.

## `AppealSignature.js`
- Trường: `reelId` (ObjectId, bắt buộc), `voterHash` (chuỗi khớp `/^[0-9a-f]{64}$/`, bắt buộc), kèm `{ timestamps: true }`.
- Đúng MỘT chỉ mục duy nhất: `{ reelId: 1, voterHash: 1 }`. Không có chỉ mục duy nhất trên một trường riêng (sẽ chặn nhầm chữ ký cho reel khác).
- Export named `AppealSignature`, tên model `AppealSignature`.

## `signaturesRouter.js`
- `createSignaturesRouter({ AppealSignature, EvidenceReel, verifyIdToken })`, route đầy đủ `POST /api/v2/reels/:id/signatures`, áp `createVerifyFirebaseToken` cho riêng route này.
- Thứ tự: xác thực (401) -> kiểm tra `:id` là 24 ký tự hex (400 `{ error: 'Invalid reel id' }`) -> `AppealSignature.create({ reelId, voterHash })` -> `EvidenceReel.findByIdAndUpdate(id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true })`.
- Lỗi mã 11000 khi tạo chữ ký: 409 `{ error: 'Already signed' }`, KHÔNG gọi `$inc`.
- Reel không tồn tại (`$inc` trả null): hoàn tác bằng `AppealSignature.deleteOne({ reelId, voterHash })`, trả 404 `{ error: 'Reel not found' }`.
- `$inc` ném lỗi: hoàn tác chữ ký rồi để lỗi đi tới middleware lỗi (500 `Internal Server Error`).
- Lỗi tạo chữ ký khác 11000: không gọi `$inc`, lỗi đi tới middleware lỗi (500).
- Thành công: 201 với tài liệu reel đã cập nhật. Mọi `voterHash` trong body bị bỏ qua.
- Bất biến idempotent: với cùng (ip, uid, reel) dù gửi đồng thời N lần, đúng 1 lần thành công và bộ đếm chỉ tăng 1.

## `createApp` và `server.js`
- `createApp` nhận thêm `AppealSignature` và `trustProxy`. Chỉ mount router chữ ký khi có cả `AppealSignature` và `verifyIdToken`. Chỉ gọi `app.set('trust proxy', trustProxy)` khi `trustProxy` được truyền, để `req.ip` không bị giả mạo bằng `X-Forwarded-For`.
- `server.js` đọc `TRUST_PROXY` (số bước proxy, vd `1` trên Render), gọi `await AppealSignature.init()` sau khi kết nối DB để chỉ mục duy nhất tồn tại trước khi nhận request.

## Hạn chế đã biết
- Ghép chuỗi `ip + uid` không có dấu phân cách (theo slide) có thể va chạm giả định giữa các cặp khác nhau; xác suất thực tế rất thấp với uid Firebase.
- Người dùng đổi mạng vẫn tạo được chữ ký thứ hai vì `voterHash` phụ thuộc IP.
