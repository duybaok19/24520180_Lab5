# Homework 3: Adaptive Chat Workspace

Dữ liệu và tên phòng là hư cấu. Hai phòng: `appeal-hub` ("Community Appeal Hub") và `tactical-room` ("Phòng chiến thuật"). Mỗi phòng dùng kênh Pusher `room-<roomId>` riêng (server Exercise 2.2 đã lọc Change Stream theo `roomId`), nên chuyển phòng không mở thêm WebSocket.

## `Homework3Chat.jsx` (trang `/homework-3`)
- Props `{ rooms = ROOMS }`, `ROOMS` là `[{ id: 'appeal-hub', label: 'Community Appeal Hub' }, { id: 'tactical-room', label: 'Phòng chiến thuật' }]`.
- `h1` "Homework 3: Adaptive Chat Workspace"; link "Về trang chủ".
- Vùng làm việc `div.hw3-workspace` là container query tên `chatWorkspace`.
- Nút `button.hw3-drawer-toggle` tên "Danh sách phòng", `aria-expanded` ("false" lúc đầu), `aria-controls="hw3-rooms"`; bấm để đảo trạng thái.
- `nav#hw3-rooms` có `aria-label="Chọn phòng"`, thuộc tính `data-open` bằng "true" hoặc "false" theo trạng thái drawer, chứa một nút cho mỗi phòng (tên là `label`, `aria-pressed` cho phòng đang chọn). Phòng đầu tiên được chọn lúc đầu.
- Chọn một phòng: đổi phòng và đóng drawer. Nhấn Escape khi drawer mở: đóng drawer và trả focus về nút "Danh sách phòng".
- `h2` hiển thị label phòng hiện tại; bên dưới là `ChatRoom` với `roomId` tương ứng (chỉ một ChatRoom tại một thời điểm).

## `Homework3Chat.css`
- `.hw3-workspace { container: chatWorkspace / inline-size; }` và khối `@container chatWorkspace (max-width: 600px)`: ẩn danh sách phòng như drawer (`nav[data-open='false']` ẩn, `nav[data-open='true']` hiện), hiện nút toggle. Ở container rộng hơn nút toggle bị ẩn và danh sách phòng luôn hiện.
- Mọi `button` và `input` có `min-height: 44px` và `min-width: 44px` cho nút.
- Màu khai báo bằng biến `--hw3-text` trên `--hw3-bg`, `--hw3-button-text` trên `--hw3-button-bg`, `--hw3-selected-text` trên `--hw3-selected-bg`; mỗi cặp có độ tương phản WCAG ≥ 4.5:1.
- Có `:focus-visible` outline rõ ràng.

## Tiêu chí kiểm thử ngoài unit test (người dùng chạy)
Lighthouse Accessibility ≥ 95 trên bản deploy; chỉ một WebSocket sống sau 20 tin nhắn; 401 khi gọi API không token; cần cấu hình `.env` theo `.env.example` khi deploy.
