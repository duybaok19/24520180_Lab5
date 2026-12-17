# Homework 2: Agentic WebMCP Evidence & Chat Copilot

Mọi dữ liệu (clip, nhật ký cấm, mốc thời gian) là dữ liệu mẫu hư cấu, không phản ánh người hay sự việc có thật.

## Yêu cầu (slide 20, 31)
- Ba tool có kiểu rõ ràng: `queryEvidenceTelemetry` (chỉ đọc), `compareBanTimeline` (chỉ đọc), `draftCommunityAppeal` (ghi, kiểm tra đầu vào bằng Zod/JSON schema).
- Mọi thao tác ghi phải `await client.requestUserInteraction(callback)` trước khi thay đổi trạng thái.
- Đăng ký trong `useEffect`, hủy khi unmount bằng `AbortSignal`, có guard khi trình duyệt không hỗ trợ.
- `public/llms.txt` và `public/robots.txt`; chống prompt injection và không có thay đổi ngầm.

## Khác biệt giữa slide và tài liệu hiện tại
Giống Exercise 3.1 và 3.2: `inputSchema` thay `parameters`, `annotations.readOnlyHint` thay `readOnlyHint`, hủy bằng `AbortSignal` thay `unregisterTool`, `document.modelContext ?? navigator.modelContext`, `requestUserInteraction(callback)`.

## `evidenceTools.js`
`createEvidenceTools({ clips, banLog, stageAppeal, askUser })` trả mảng đúng 3 tool theo thứ tự trên. Mỗi tool có `name`, `description` không rỗng, `inputSchema` (JSON schema suy ra từ Zod, không có khóa `$schema`), `annotations`, `execute(input, client)`.
- `reelId` là chuỗi đúng 24 ký tự hex; đầu vào có khóa lạ hoặc sai kiểu thì ném `Error('Invalid input')`.
- `queryEvidenceTelemetry` (`annotations: { readOnlyHint: true }`): trả `{ reelId, title, fps, verticalRecoilDeg, syncOffsetMs, state }` với `state = getBadgeState(fps)` (từ Homework 1). Không có clip: `Error('Reel not found')`.
- `compareBanTimeline` (`readOnlyHint: true`): trả `{ reelId, bannedAt, proofCapturedAt, deltaSeconds, proofPredatesBan }` với `deltaSeconds = (bannedAt - proofCapturedAt) / 1000` và `proofPredatesBan = deltaSeconds > 0`. Không có bản ghi cấm: `Error('No ban record')`.
- `draftCommunityAppeal` (`annotations: { readOnlyHint: false, untrustedContentHint: true }`): đầu vào `{ reelId, summary, verifiedData? }`. `summary` bỏ ký tự điều khiển (trừ xuống dòng và tab), `trim()`, dài 10 đến 500; `verifiedData` nếu có là `{ fps: số 0..240, syncOffsetMs: số }`. Thứ tự: kiểm tra đầu vào (`Invalid input`) -> clip phải tồn tại (`Reel not found`) -> `client.requestUserInteraction(() => askUser({ reelId, summary }))` -> kết quả đúng bằng `true` (khác thì `Error('Action canceled by user')`, không gọi `stageAppeal`) -> `stageAppeal({ reelId, summary, verifiedData })` -> trả `{ status: 'staged', draftId }`. Từ chối hoặc lỗi trước đó thì không gọi `stageAppeal`.
- Hai tool đọc không gọi `requestUserInteraction`, `askUser` hay `stageAppeal`.
- Nội dung `summary` là dữ liệu không tin cậy: chỉ được đưa vào bản nháp sau xác nhận của người dùng.

## `useWebMcpTools.js`
- `getModelContext()` trả `document.modelContext ?? navigator.modelContext`.
- `useWebMcpTools(tools)`: nếu không có modelContext thì không làm gì. Ngược lại tạo một `AbortController` cho mỗi lần effect chạy, gọi `registerTool(tool, { signal })` cho từng tool và `abort()` khi unmount hoặc khi `tools` đổi. Một tool đăng ký lỗi (ném đồng bộ hoặc reject) không ngăn các tool còn lại và không gây lỗi chưa xử lý. Không gọi `unregisterTool`.

## `Homework2Copilot.jsx` (trang `/homework-2`)
- Props `{ clips = SAMPLE_CLIPS, banLog = BAN_LOG, getToken = getCurrentIdToken, baseUrl = import.meta.env.VITE_API_URL, askUser }`. `askUser` mặc định hỏi bằng `window.confirm`.
- Đăng ký 5 tool: `searchEvidenceClips` (hook Exercise 3.1, tìm clip theo tên người chơi không phân biệt hoa thường), ba tool của bài này, và `sendSupportMessage` (Exercise 3.2). Chỉ `draftCommunityAppeal` và `sendSupportMessage` ghi dữ liệu.
- `h1` "Homework 2: Evidence & Chat Copilot", link "Về trang chủ", ghi chú "Dữ liệu mẫu hư cấu", và đúng một `p role="status"` cho biết "WebMCP: sẵn sàng" hoặc "Trình duyệt chưa hỗ trợ WebMCP".
- Mục `h2` "Bằng chứng": mỗi clip là `article` với tiêu đề `h3` và HUD.
- Mục `h2` "Bản nháp kháng nghị": `p` "Chưa có bản nháp" khi trống, ngược lại `ul` có `aria-label` "Bản nháp kháng nghị" liệt kê bản nháp đã được người dùng xác nhận (kèm nội dung tóm tắt). Từ chối thì không thêm gì.
- Mã bản nháp có dạng `draft-N` với N tăng dần từ 1.

## `public/llms.txt` và `public/robots.txt`
- `llms.txt` nêu tên và tính chất (chỉ đọc hay ghi) của cả 3 tool HW2 cùng giới hạn tần suất.
- `robots.txt`: `User-agent: *`, cho phép `/` và `/llms.txt`, chặn `/api/`.
