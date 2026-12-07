# Exercise 3.1: WebMCP tool chỉ đọc

## Yêu cầu (slide 15)
- Đăng ký tool `searchEvidenceClips` với `readOnlyHint: true`, hủy đăng ký khi unmount.
- Có guard kiểm tra trình duyệt hỗ trợ `modelContext`.

## Lưu ý quan trọng
Hình dạng API trong slide không khớp tài liệu hiện tại. Dùng `inputSchema` (không phải `parameters`), `annotations: { readOnlyHint: true }`, và hủy đăng ký bằng `AbortController` signal. Đối chiếu tài liệu Chrome / W3C WebMCP trước khi viết code.

## File
- `useEvidenceMcp.js` (+ test khi viết)

## Kiểm chứng
Ảnh cho thấy tool được liệt kê khi trang mở và biến mất khi rời trang. Vào `docs/verification/`.
