# Prompt đã dùng - Lab 5 (Ex 3.1 đến Homework 3)

Ghi chú trung thực: phần này được AI trợ lý thực hiện trực tiếp trên máy theo từng bước Contract -> Fail Test -> Implement -> Refactor. Các prompt dưới đây là bản dựng lại theo đúng thứ tự commit, gửi kèm `project-rules.md`. Mỗi prompt chỉ làm một việc.

Quy ước chung cho mọi prompt: đính kèm `project-rules.md`; dữ liệu mẫu hư cấu; không dán khóa hay mật khẩu; chỉ trả về file của bước hiện tại.

## Exercise 3.1 - WebMCP chỉ đọc (`src/exercises/ex3-1-webmcp-read-only/`)
1. Contract: viết `README.md` cho hook `useEvidenceMcp(queryClips)` đăng ký tool `searchEvidenceClips` (chỉ đọc, `inputSchema`, `annotations.readOnlyHint`, `player` dài 1 đến 60 ký tự sau `trim`, tối đa 20 clip, hủy bằng `AbortSignal`, có guard khi không có `modelContext`). Nêu rõ khác biệt giữa slide và tài liệu Chrome hiện hành.
2. Fail test: viết `useEvidenceMcp.test.jsx` (Vitest + RTL), gồm biên 1/60/61 ký tự, đăng ký đồng bộ lỗi và reject, StrictMode, unmount. Chạy và xác nhận đỏ vì thiếu hook.
3. Implement: viết `useEvidenceMcp.js` tối thiểu để test xanh, dùng `useEffectEvent`.

## Exercise 3.2 - Consent và llms.txt (`src/exercises/ex3-2-webmcp-consent/`, `public/llms.txt`)
1. Contract: README cho tool `sendSupportMessage` (kiểm tra `roomId` và `message`, `requestUserInteraction(callback)` trước mọi request, chỉ `=== true` mới gửi, lỗi `Action canceled by user`).
2. Fail test: `sendSupportMessage.test.js`, sau đó `useWebMcpChatTools.test.jsx`.
3. Implement: `sendSupportMessage.js`, `useWebMcpChatTools.js`.
4. Static: `public/llms.txt` (API, giới hạn tần suất, chính sách an toàn; dữ liệu tĩnh nên không cần test).

## Homework 1 - Telemetry và chữ ký idempotent
Server (`server/homework/hw1-signatures/`):
1. Contract README (băm `sha256(ip + uid)`, chỉ mục duy nhất `{reelId, voterHash}`, 201/400/401/404/409, `$inc` sau khi chèn, hoàn tác khi lỗi, `trust proxy`).
2. Fail test: `voterHash.test.js`, `AppealSignature.test.js`, `signaturesRouter.test.js` (có 10 request đồng thời).
3. Implement: `voterHash.js`, `AppealSignature.js`, `signaturesRouter.js`, nối vào `app.js` và `server.js`.

Frontend (`src/homework/hw1-telemetry/`):
1. Contract README (HUD NOMINAL >= 59.4, MARGINAL >= 55, DESYNC; bộ lọc; nút ký).
2. Fail test, rồi implement lần lượt: `telemetry.js`, `RecoilTelemetryHud`, `signaturesApi.js`, `Homework1Telemetry` và route `/homework-1`.

## Homework 2 - WebMCP Evidence và Chat Copilot (`src/homework/hw2-webmcp/`)
1. Contract README (3 tool `queryEvidenceTelemetry`, `compareBanTimeline`, `draftCommunityAppeal`; Zod strict; consent; hook đăng ký; trang; `llms.txt`, `robots.txt`).
2. Fail test: `evidenceTools.test.js`, `useWebMcpTools.test.jsx`, `agentFiles.test.js`, `Homework2Copilot.test.jsx`.
3. Implement: `evidenceTools.js`, `useWebMcpTools.js`, `robots.txt`, `llms.txt`, `Homework2Copilot.jsx`, route `/homework-2`.
4. Sau đột biến: thêm test biên 0 giây và ký tự tab.

## Homework 3 - Chat thích ứng (`src/homework/hw3-adaptive-chat/`)
1. Contract README (hai phòng `appeal-hub` và `tactical-room`, container `chatWorkspace`, drawer `aria-expanded`, nút 44px, tương phản 4.5:1).
2. Fail test: `Homework3Chat.test.jsx`, `homework3Css.test.js`.
3. Implement: `Homework3Chat.jsx`, `Homework3Chat.css`, route `/homework-3`.
4. Sửa test Escape để chuyển focus trước khi kiểm tra.

## Tài liệu
Cập nhật `AI_FAILURE_AUDIT.md` (mục 19 đến 28), `project-rules.md` (quy tắc 18, 19), `.env.example` (`TRUST_PROXY`).
