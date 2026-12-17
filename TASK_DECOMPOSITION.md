# TASK_DECOMPOSITION.md - Lab 5 (Exercises, Sprints, Homework 1-3)

**Môn:** Web Application Development - Lab 5: Real-time, Agentic Web và Deploy
**Sinh viên:** Phan Lê Duy Bảo - MSSV 24520180 | **Ngày:** 17/12/2026

> **Quy tắc:** 1 prompt = 1 sub-task, mọi prompt đính kèm `project-rules.md`. Mỗi sub-task đi theo vòng **Contract -> Fail Test -> Implement -> Refactor** và có commit riêng (Atomic Git Commits). Kiểm tra mỗi bước: chạy test, chạy lint, và với test mới thì cố ý phá code (đột biến) để chứng minh test đỏ.

**Ràng buộc chung (từ `project-rules.md`):** React 19 + Vite, React Router v7 (`import from 'react-router'`), Express 5, Mongoose 8, Firebase v10 modular, không dùng API cũ; fetch có `AbortController`; UI ngữ nghĩa, nút từ 44px, tương phản từ 4.5:1; không commit bí mật (`.env` nằm trong `.gitignore`, chỉ commit `.env.example`); dữ liệu mẫu hư cấu.

**Cấu trúc thư mục:**
```
src/exercises/ex0-1-split-context, ex0-2-derived-pagination, ex1-1-reels-frontend,
              ex2-1-realtime-frontend, ex3-1-webmcp-read-only, ex3-2-webmcp-consent
src/sprints/sprint-1-evidence-dashboard, sprint-2-endorse, sprint-3-realtime-chat
src/homework/hw1-telemetry, hw2-webmcp, hw3-adaptive-chat
server/exercises/ex1-2-atomic-inc, ex2-2-change-streams
server/homework/hw1-signatures
```

> **Về số commit:** toàn bộ Lab 5 hiện có khoảng 130 commit nhỏ. Bảng dưới liệt kê các commit chính của từng sub-task.

---

## Exercise 0.1 và 0.2 (nền tảng)

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E0-1 | Scaffold Vite, quy tắc, mẫu audit | `chore: scaffold vite react app for lab 5`, `docs: add project rules, audit template and readme` | [x] |
| E0-2 | Reducer thuần (Fail Test, Implement) | `test: add fail tests for app reducer`, `feat: pure app reducer` | [x] |
| E0-3 | Split context, ThemeToggle | `test: add fail tests for split context`, `feat: split context app provider and theme toggle` | [x] |
| E0-4 | Dữ liệu clip mẫu, EvidenceGrid phân trang suy ra (zero-effect) | `chore: add sample evidence clips data`, `test: add fail tests for evidence grid`, `feat: add evidence grid with derived pagination` | [x] |

## Sprint 1 - Evidence Dashboard

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| S1-1 | Khung dashboard | `test: add fail tests for sprint 1 dashboard shell`, `feat: compose app shell with evidence dashboard` | [x] |
| S1-2 | Responsive 320px, giao diện sáng/tối | `style: add responsive dashboard layout` | [x] |
| S1-3 | Route `/sprint-1` | `test: add fail tests for app routes`, `feat: route sprint 1 dashboard in app` | [x] |

## Exercise 1.1 - Reels dọc 60fps

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E1-1 | Dữ liệu reel mẫu | `chore: add sample reels data` | [x] |
| E1-2 | ReelCard với IntersectionObserver (race của `play()`) | `test: add fail tests for reel card`, `feat: add reel card with intersection observer` | [x] |
| E1-3 | ReelsFeed và hợp đồng CSS | `test: add fail tests for reels feed and css contract`, `feat: add reels feed`, `test: read reels css from disk instead of raw import` | [x] |
| E1-4 | CSS 60fps, route `/reels` | `style: add 60fps reels styles`, `feat: route reels demo in app`, `test: add tests for reels route` | [x] |

## Exercise 1.2 - Express 5 và Mongoose 8 atomic `$inc`

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E1-5 | Model EvidenceReel | `test: add fail tests for evidence reel model`, `feat: add evidence reel model` | [x] |
| E1-6 | Router endorse (`findByIdAndUpdate` + `$inc`) | `test: add fail tests for endorse router`, `feat: add endorse router with atomic inc` | [x] |
| E1-7 | Kết nối Mongo, kiểm tra biến môi trường khi khởi động | `test: add fail tests for mongo uri config`, `feat: add mongo uri validation and connection`, `feat: add server entry with startup config check` | [x] |
| E1-8 | Script seed và stress 50 request | `chore: add seed and stress scripts for endorse endpoint` | [x] |

## Sprint 2 - Nút Ủng hộ

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| S2-1 | Contract | `docs: add sprint 2 endorse contract` | [x] |
| S2-2 | API client có `AbortSignal` | `test: add fail tests for endorse api`, `feat: add endorse api client` | [x] |
| S2-3 | EndorseButton (chống bấm đôi, hủy khi unmount) | `test: add fail tests for endorse button`, `feat: add endorse button with abortable request` | [x] |
| S2-4 | Nối vào ReelCard | `test: add fail tests for endorse button in reel card`, `test: fix import paths in endorse integration test`, `feat: wire endorse button into reel card` | [x] |

## Exercise 2.1 - Real-time hook và Firebase v10

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E2-1 | Thêm `pusher-js`, `firebase` | `chore: add pusher-js, firebase and lucide-react` | [x] |
| E2-2 | Hook `useRealtimeRoom` (đúng 1 socket, cleanup đủ) | `test: add fail tests for realtime room hook`, `feat: add realtime room hook without websocket leak` | [x] |
| E2-3 | Module Firebase modular | `test: add fail tests for firebase module`, `feat: add firebase v10 modular auth module` | [x] |

## Exercise 2.2 - Change Streams và xác thực token

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E2-4 | Thêm `pusher`, `firebase-admin`; tinh chỉnh contract | `chore: add pusher and firebase-admin to server`, `docs: refine exercise 2.2 contract` | [x] |
| E2-5 | Model Message | `test: add fail tests for message model`, `feat: add message model` | [x] |
| E2-6 | Middleware `verifyFirebaseToken` (401) | `test: add fail tests for firebase token middleware`, `feat: add firebase token middleware` | [x] |
| E2-7 | Chat router (người gửi lấy từ token) | `docs: clarify chat router sender and wiring rules`, `test: add fail tests for chat router`, `feat: add chat router` | [x] |
| E2-8 | Change Stream phát lên Pusher | `test: add fail tests for change stream`, `feat: add message change stream publisher` | [x] |
| E2-9 | Nối vào `app.js` và `server.js` | `test: add fail tests for chat router wiring`, `feat: mount chat router in app`, `feat: wire pusher, firebase admin and change stream in server` | [x] |

## Sprint 3 - Phòng chat thời gian thực

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| S3-1 | Contract, đăng ký trạng thái đăng nhập | `docs: add sprint 3 realtime chat contract`, `test: add fail tests for auth state subscription`, `feat: add auth state subscription to firebase module` | [x] |
| S3-2 | Quy tắc lỗi đăng nhập, ChatRoom | `docs: add sign-in failure rule to sprint 3 contract`, `test: add fail tests for chat room component`, `test: fix empty textbox case in chat room test`, `feat: add realtime chat room component` | [x] |
| S3-3 | Trang Sprint 3 và route | `test: add fail tests for sprint 3 chat page`, `feat: add sprint 3 chat page`, `feat: add sprint 3 route and home link` | [x] |
| S3-4 | Sửa màu nút | `fix: set explicit button colors on the sprint 3 page` | [x] |

## Exercise 3.1 - WebMCP chỉ đọc

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E3-1 | Contract (đối chiếu API WebMCP hiện hành, khác slide) | `docs: define the webmcp read-only tool contract` | [x] |
| E3-2 | Fail Test cho hook `useEvidenceMcp` (19 test đỏ) | `test: add fail tests for evidence mcp hook` | [x] |
| E3-3 | Implement hook | `feat: add evidence mcp hook` | [x] |

## Exercise 3.2 - WebMCP có xác nhận người dùng và llms.txt

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| E3-4 | Contract | `docs: define the webmcp consent contract` | [x] |
| E3-5 | Tool `sendSupportMessage` (consent trước mọi request) | `test: add fail tests for support message tool`, `test: fix undefined token case in support message test`, `feat: add support message tool with user consent` | [x] |
| E3-6 | Hook đăng ký tool | `test: add fail tests for webmcp chat tools hook`, `feat: add webmcp chat tools hook` | [x] |
| E3-7 | `public/llms.txt` (dữ liệu tĩnh, commit `docs`) | `docs: add llms.txt with api schema, rate limits and agent safety policy` | [x] |

## Homework 1 - Telemetry Reels và chữ ký idempotent

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| H1-1 | Contract server | `docs: define the signatures contract for homework 1` | [x] |
| H1-2 | Fail Test server | `test: add fail tests for voter hash`, `test: add fail tests for appeal signature model`, `test: add fail tests for signatures router` | [x] |
| H1-3 | Implement server (băm `ip + uid`, chỉ mục duy nhất, 409) | `feat: add voter hash`, `feat: add appeal signature model with compound unique index`, `feat: add idempotent signatures endpoint` | [x] |
| H1-4 | Contract frontend | `docs: define the telemetry reels contract for homework 1` | [x] |
| H1-5 | Fail Test frontend (kèm test bấm đôi, key ổn định) | `test: add fail tests for telemetry helpers`, `test: add fail tests for recoil telemetry hud`, `test: add fail tests for signatures api client`, `test: add fail tests for homework 1 telemetry page`, `test: cover double click and stable keys in homework 1 page` | [x] |
| H1-6 | Implement frontend (HUD NOMINAL/MARGINAL/DESYNC, marquee CSS) | `feat: add telemetry helpers`, `feat: add recoil telemetry hud with css marquee`, `feat: add signatures api client`, `feat: add homework 1 telemetry page` | [x] |
| H1-7 | Route | `test: add fail tests for homework 1 route`, `feat: add homework 1 route and home link` | [x] |

## Homework 2 - Agentic WebMCP Evidence và Chat Copilot

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| H2-1 | Thêm `zod` để kiểm tra đầu vào tool | `chore: add zod for webmcp tool input validation` | [x] |
| H2-2 | Contract 3 tool, hook đăng ký, trang, `llms.txt`, `robots.txt` | `docs: define the homework 2 webmcp copilot contract` | [x] |
| H2-3 | Fail Test | `test: add fail tests for evidence tools`, `test: add fail tests for webmcp registration hook`, `test: add fail tests for agent discovery files`, `test: add fail tests for homework 2 copilot page` | [x] |
| H2-4 | Implement (Zod strict, consent gate, chống injection) | `feat: add evidence tools with zod validation and consent gate`, `feat: add webmcp registration hook`, `docs: add robots.txt and document homework 2 tools in llms.txt`, `feat: add homework 2 copilot page` | [x] |
| H2-5 | Kiểm tra đột biến, bổ sung biên | `test: cover zero gap and tab handling in evidence tools` | [x] |
| H2-6 | Route | `test: add fail tests for homework 2 route`, `feat: add homework 2 route and home link` | [x] |

## Homework 3 - Chat thích ứng và Deploy

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| H3-1 | Contract (hai phòng, container query `chatWorkspace`, drawer) | `docs: define the homework 3 adaptive chat contract` | [x] |
| H3-2 | Fail Test (giao diện và quy tắc CSS truy cập) | `test: add fail tests for homework 3 chat workspace`, `test: add fail tests for homework 3 css accessibility rules` | [x] |
| H3-3 | Implement, route | `feat: add homework 3 adaptive chat workspace with container query drawer`, `test: add fail tests for homework 3 route`, `feat: add homework 3 route and home link` | [x] |
| H3-4 | Sửa test Escape (chuyển focus trước khi kiểm tra) | `test: move focus away before checking escape focus return` | [x] |
| H3-5 | Sửa lỗi Lighthouse: tin nhắn nằm trong `<ul>` thật | `test: require chat messages to sit inside a real list`, `fix: put chat messages in a real list inside the log region` | [x] |
| H3-6 | Deploy: server trên Render, giao diện trên Vercel (`vercel.json` rewrite SPA) | `chore: add vercel spa rewrite for client routes` | [x] |

## Tài liệu quản trị

| Task | Sub-task | Commit | Xong |
|---|---|---|---|
| D-1 | `AI_FAILURE_AUDIT.md` (mục 1-28), `project-rules.md` (quy tắc 18-19) | `docs: add lab 5 ai failure audit`, `docs: extend ai failure audit and rules for exercise 3 and homework` | [x] |
| D-2 | `.env.example` có `TRUST_PROXY`, không có bí mật | `chore: document TRUST_PROXY in env example` | [x] |
| D-3 | Danh sách prompt | `docs: record ai prompts for exercise 3 and homework` | [x] |
| D-4 | Phân rã công việc (file này) | `docs: add task decomposition for lab 5` | [x] |
