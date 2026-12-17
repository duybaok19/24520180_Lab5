# Homework 1: Telemetry Reels (frontend)

Mọi dữ liệu (người chơi, trận, số đo) là dữ liệu mẫu hư cấu, không phản ánh người hay sự việc có thật.

## Yêu cầu (slide 19, 30)
- HUD telemetry (fps, verticalRecoilDeg, syncOffsetMs) với huy hiệu NOMINAL / MARGINAL / DESYNC, chạy chữ bằng `@keyframes` thuần CSS.
- Lọc clip theo người chơi và giai đoạn bằng giá trị suy ra khi render (không effect), điều khiển gốc bằng `<button aria-pressed>`, khóa ổn định theo `_id`.
- Nút ký kháng nghị gọi `POST /api/v2/reels/:id/signatures`, có `AbortController`.

## `telemetry.js` (hàm thuần)
- `getBadgeState(fps)`: `fps >= 59.4` là `NOMINAL`, `fps >= 55` là `MARGINAL`, còn lại `DESYNC`. Giá trị không phải số hữu hạn (NaN, undefined, chuỗi) là `DESYNC`.
- `formatTelemetry({ fps, verticalRecoilDeg, syncOffsetMs })` trả `fps: 60.0 | verticalRecoilDeg: 14.2° | syncOffset: 0ms` (fps và recoil làm tròn 1 chữ số thập phân).
- `filterClips(clips, { player, stage })`: giá trị `'all'` hoặc thiếu nghĩa là không lọc; trả mảng mới, giữ thứ tự, không sửa mảng gốc.
- `listOptions(clips, key)`: các giá trị khác nhau của `key`, sắp xếp tăng dần.

## `RecoilTelemetryHud.jsx` và `RecoilTelemetryHud.css`
- Props `{ telemetry }`. Gốc là `div.hud-overlay-canvas` có `role="group"`, `aria-label="Telemetry HUD"`.
- Huy hiệu `span.hud-badge` có `data-state` bằng trạng thái và chữ bằng trạng thái. Dòng chữ là `formatTelemetry(telemetry)`. Dải chạy `p.hud-marquee` có `aria-hidden="true"` (trùng nội dung nên ẩn khỏi trình đọc màn hình).
- CSS: mọi selector bắt đầu bằng `.hud-`; có `@keyframes hud-marquee` được dùng bởi `animation`; trong `@media (prefers-reduced-motion: reduce)` thì `animation: none`; màu chữ và nền của huy hiệu mỗi trạng thái đạt tương phản ít nhất 4.5:1.

## `signaturesApi.js`
- `signAppeal(reelId, { token, signal })`: không có token thì ném `Error('Not signed in')` và không gọi mạng. POST `${VITE_API_URL}/api/v2/reels/${encodeURIComponent(reelId)}/signatures` với `Authorization: Bearer <token>` và `signal`.
- 201 với `endorsements` nguyên không âm trả `{ status: 'signed', endorsements }` (sai thì ném lỗi); 409 trả `{ status: 'duplicate' }`; trạng thái khác ném `Error('Sign request failed with status N')`.

## `Homework1Telemetry.jsx` (trang `/homework-1`)
- Props `{ clips = SAMPLE_CLIPS, getToken = getCurrentIdToken }`.
- `h1` "Homework 1: Telemetry Reels", link "Về trang chủ" tới `/`, ghi chú "Dữ liệu mẫu hư cấu".
- Hai nhóm lọc (`role="group"`, tên "Lọc theo người chơi" và "Lọc theo giai đoạn"), mỗi nhóm có nút "Tất cả" và một nút cho từng giá trị, `aria-pressed` phản ánh lựa chọn. Mặc định chọn "Tất cả".
- Danh sách `article` theo `filterClips`; không có clip phù hợp thì hiện `role="status"` "Không có clip phù hợp".
- Mỗi clip: tiêu đề, `RecoilTelemetryHud`, nút "Ký kháng nghị" và vùng `role="status"` kết quả.
- Bấm ký: lấy token bằng `getToken()`; không có token thì `role="alert"` "Cần đăng nhập để ký" và không gọi `signAppeal`. Có token thì gọi `signAppeal(id, { token, signal })`. `signed`: "Đã ký, tổng N chữ ký"; `duplicate`: "Bạn đã ký kháng nghị này rồi"; lỗi khác: `role="alert"` "Không ký được". Nút bị vô hiệu khi đang gửi và chỉ gửi một lần dù bấm nhiều lần. Rời trang thì abort các yêu cầu đang chờ.
