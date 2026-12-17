# Exercise 3.1: WebMCP tool chỉ đọc

## Yêu cầu (slide 15)
- Đăng ký tool `searchEvidenceClips` với `annotations: { readOnlyHint: true }`, hủy đăng ký khi unmount.
- Có guard kiểm tra trình duyệt hỗ trợ `modelContext`.

## Khác biệt giữa slide và tài liệu Chrome hiện tại
- Slide dùng `parameters`, `readOnlyHint` ở cấp tool, `unregisterTool()` và `navigator.modelContext`.
- Tài liệu hiện tại dùng `inputSchema`, `annotations: { readOnlyHint: true }`, hủy bằng `AbortSignal` truyền ở tham số thứ hai của `registerTool`, và `document.modelContext` (`navigator.modelContext` bị gỡ từ Chrome 152).
- Contract này theo tài liệu hiện tại.

## Contract `useEvidenceMcp(queryClips)` (src/exercises/ex3-1-webmcp-read-only/useEvidenceMcp.js)
- `export function useEvidenceMcp(queryClips)`; `queryClips(player)` trả mảng clip hoặc Promise của mảng. Hook không trả giá trị.
- Lấy `modelContext = document.modelContext ?? navigator.modelContext`. Nếu không có, hook không làm gì và không ném lỗi.
- Khi mount, gọi `modelContext.registerTool(tool, { signal })` đúng một lần với một `AbortController` mới.
- `tool.name` là `searchEvidenceClips`; `description` không rỗng; `inputSchema` là `{ type: 'object', properties: { player: { type: 'string' } }, required: ['player'] }`; `annotations` là `{ readOnlyHint: true }`. Tool không có thuộc tính `parameters` hay `readOnlyHint` ở cấp ngoài.
- Khi unmount, gọi `controller.abort()`; không gọi `unregisterTool`. Dưới StrictMode (mount, unmount, mount) có hai lần đăng ký với hai signal khác nhau và signal đầu bị abort, signal sau chưa.
- `execute(input)`: `input.player` phải là chuỗi, sau `trim()` dài 1 đến 60 ký tự, nếu không ném `Error('Invalid player')` và không gọi `queryClips`. Hợp lệ thì gọi `queryClips(player đã trim)` đúng một lần và trả `{ player, clips }` với `clips` tối đa 20 phần tử đầu.
- Đổi `queryClips` giữa các lần render không đăng ký lại; lần gọi `execute` sau đó dùng hàm mới nhất.
- `registerTool` ném lỗi hoặc trả Promise bị từ chối thì không có lỗi chưa xử lý và không ném ra ngoài hook.

## File
- `useEvidenceMcp.js` (+ `useEvidenceMcp.test.jsx`)

## Kiểm chứng
Ảnh cho thấy tool được liệt kê khi trang mở và biến mất khi rời trang. Vào `docs/verification/`.
