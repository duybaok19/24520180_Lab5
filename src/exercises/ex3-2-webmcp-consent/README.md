# Exercise 3.2: WebMCP consent, llms.txt

## Yêu cầu (slide 16, 26)
- Tool làm thay đổi dữ liệu phải `await client.requestUserInteraction(...)` TRƯỚC khi gọi mạng; người dùng từ chối thì ném lỗi.
- `public/llms.txt`: API schema, rate limit, chính sách an toàn cho agent.
- React 9 refactor: bỏ `styled-components` và `phosphor-react`.

## File
- `sendSupportMessage.js` (+ test khi viết)
- `useWebMcpChatTools.js`
- `../../../public/llms.txt`

## Lưu ý
`requestUserInteraction` nhận một callback trả Promise (không phải object `{ reason }`). Kiểm tra tài liệu hiện tại.
Nội dung chat là dữ liệu không tin cậy: chuẩn hóa đầu vào, không để agent âm thầm gửi.

## Kiểm chứng
Ảnh hộp thoại xác nhận khi agent gửi tin, và ảnh khi người dùng từ chối (không có request nào đi). Vào `docs/verification/`.
