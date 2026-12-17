# Sprint 3: Phòng chat thời gian thực

## Component `ChatRoom({ roomId })`
- Chưa đăng nhập: chỉ hiện nút "Đăng nhập với Google"; không có ô nhập, không tải lịch sử, không mở kết nối Pusher.
- Đã đăng nhập: hiện tên người dùng, nút "Đăng xuất", danh sách tin, ô nhập "Tin nhắn" và nút "Gửi".
- Danh sách tin có `role="log"` và `aria-live="polite"`; mỗi tin là một `<li>` gồm tên người gửi, nội dung (render dạng văn bản thuần, không HTML) và `<time dateTime>`.

## Dữ liệu
- Đăng nhập xong: GET `${VITE_API_URL}/api/v2/rooms/${roomId}/messages` với `Authorization: Bearer <token>`; token lấy mới ở mỗi request. Trong lúc tải hiện "Đang tải tin nhắn"; lỗi hiện `role="alert"` "Không tải được tin nhắn".
- Gửi tin: POST cùng đường dẫn với body `{ text }` (đã cắt khoảng trắng hai đầu). Nút "Gửi" bị khóa khi đang gửi hoặc khi nội dung rỗng. Thành công (201): thêm tin trả về vào danh sách và xóa ô nhập. Thất bại: giữ nguyên nội dung ô nhập và hiện `role="alert"` "Không gửi được tin nhắn".
- Nhận tin: dùng `useRealtimeRoom(roomId, onMessage)` chỉ khi đã đăng nhập (chưa đăng nhập thì truyền `null`). Tin đến được ghép vào danh sách.
- Hợp nhất theo `_id`: không bao giờ có hai tin cùng `_id` (tin vừa gửi xong rồi lại đến qua Pusher, hoặc tin đến trong lúc lịch sử đang tải). Sắp xếp tăng dần theo `createdAt`.
- Đổi `roomId`: xóa tin của phòng cũ, tải lại lịch sử, hủy request đang chờ của phòng cũ.
- Gỡ component: hủy request đang chờ.
- Đăng nhập thất bại (ví dụ đóng cửa sổ popup): hiện `role="alert"` "Không đăng nhập được" và vẫn ở trạng thái chưa đăng nhập.

## Giới hạn và bảo mật
- Ô nhập có `maxLength` 1000.
- Chỉ dùng biến `VITE_` công khai. Không bao giờ dùng `PUSHER_SECRET` ở client.
- Kênh Pusher hiện là kênh công khai; chỉ người đăng nhập mới mở kết nối, nhưng ai biết tên kênh vẫn có thể nghe. Ghi vào AI_FAILURE_AUDIT.md như một giới hạn đã biết (cách khắc phục: private channel có endpoint xác thực).

## Kiểm chứng thủ công
- Hai tab, hai tài khoản (hoặc một tab ẩn danh) cùng phòng: tin gửi ở tab này hiện ở tab kia.
- DevTools → Network → WS: đúng **một** kết nối WebSocket sau 15 đến 20 tin.
