# Exercise 3.2: WebMCP consent, llms.txt

## Yêu cầu (slide 16, 26)
- Tool làm thay đổi dữ liệu phải `await client.requestUserInteraction(...)` TRƯỚC khi gọi mạng; người dùng từ chối thì ném lỗi.
- `public/llms.txt`: API schema, rate limit, chính sách an toàn cho agent.
- React 9 refactor: bỏ `styled-components` và `phosphor-react`.

## Khác biệt giữa slide và tài liệu hiện tại
- Slide truyền object `{ type, prompt }`. Thực tế `client.requestUserInteraction(callback)` nhận một callback không tham số trả Promise; UI xác nhận nằm trong callback.
- Slide dùng `navigator.modelContext`; tài liệu hiện tại dùng `document.modelContext`.

## Contract `sendSupportMessage.js`
- `createPostSupportMessage({ baseUrl, getIdToken, fetchFn = fetch })` trả `async (roomId, message)`:
  gọi `getIdToken()`; token rỗng/null thì ném `Error('Not signed in')` và không gọi `fetchFn`; ngược lại POST `${baseUrl}/api/v2/rooms/${roomId}/messages` với header `Authorization: Bearer <token>`, `Content-Type: application/json`, body `{ "text": message }`; status khác 201 thì ném `Error('Send failed')`.
- `createSendSupportMessageTool({ postMessage, askUser })` trả tool: `name: 'sendSupportMessage'`, `description` không rỗng, `inputSchema` `{ type:'object', properties:{ roomId:{type:'string'}, message:{type:'string'} }, required:['roomId','message'] }`, `annotations: { readOnlyHint: false, untrustedContentHint: true }`, và `execute`.
- `execute(input, client)`:
  1. Chuẩn hóa: `roomId` phải khớp `/^[a-z0-9-]{1,40}$/`; `message` là chuỗi, bỏ ký tự điều khiển (trừ xuống dòng và tab), `trim()`, dài 1 đến 1000; sai thì ném `Error('Invalid input')` và không gọi `client.requestUserInteraction`, `askUser`, `postMessage`.
  2. Gọi `await client.requestUserInteraction(() => askUser({ roomId, message }))` với dữ liệu đã chuẩn hóa. `askUser` trả Promise của boolean.
  3. Chỉ khi kết quả đúng bằng `true` mới gọi `postMessage(roomId, message)` đúng một lần, sau khi `requestUserInteraction` đã resolve. Kết quả khác `true` (false, undefined, 'yes', 1) thì ném `Error('Action canceled by user')`, không gọi `postMessage`.
  4. `requestUserInteraction` hoặc `askUser` bị reject thì lỗi truyền ra ngoài và `postMessage` không được gọi. `postMessage` bị reject thì lỗi truyền ra ngoài.
  5. Thành công trả `{ status: 'sent', roomId }`.
- Nội dung `message` là dữ liệu không tin cậy: không bao giờ được gửi nếu chưa có xác nhận.

## Contract `useWebMcpChatTools.js`
- `useWebMcpChatTools({ baseUrl, getIdToken, askUser })` đăng ký `sendSupportMessage` giống 3.1 (`document.modelContext ?? navigator.modelContext`, `registerTool(tool, { signal })`, abort khi unmount, không `unregisterTool`, bắt lỗi đăng ký). Nếu không truyền `askUser` thì dùng `window.confirm` với roomId và message.

## File
- `sendSupportMessage.js` (+ `sendSupportMessage.test.js`)
- `useWebMcpChatTools.js` (+ `useWebMcpChatTools.test.jsx`)
- `../../../public/llms.txt`

## Kiểm chứng
Ảnh hộp thoại xác nhận khi agent gửi tin, và ảnh khi người dùng từ chối (không có request nào đi). Vào `docs/verification/`.
