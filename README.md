# Lab 5 - 24520180 - Phan Lê Duy Bảo

Pure reducer, reels, real-time chat và WebMCP (React 19 + Vite, Express 5, Mongoose 8).

## Cách chạy

```bash
npm install
cp .env.example .env      # điền giá trị thật vào .env (không commit)
npm run dev               # client http://localhost:5173
npm run dev:server        # server http://localhost:3001
npm test                  # test client
npm run test:server       # test server
npm run lint
```

Cần cài thêm khi tới bước tương ứng: `npm install pusher-js firebase`, và trong `server/`: `npm --prefix server install pusher firebase-admin`.

## Cấu trúc theo exercise

| Exercise | Thư mục |
|---|---|
| 0.1 Pure useReducer và Split Context | `src/exercises/ex0-1-split-context` |
| 0.2 Phân trang suy ra và responsive | `src/exercises/ex0-2-derived-pagination` |
| 1.1 Reels dọc 60fps | `src/exercises/ex1-1-reels-frontend` |
| 1.2 Atomic $inc (server) | `server/exercises/ex1-2-atomic-inc` |
| 2.1 Real-time hook, Firebase v10 | `src/exercises/ex2-1-realtime-frontend` |
| 2.2 Change Streams, xác thực token (server) | `server/exercises/ex2-2-change-streams` |
| 3.1 WebMCP chỉ đọc | `src/exercises/ex3-1-webmcp-read-only` |
| 3.2 WebMCP consent, llms.txt | `src/exercises/ex3-2-webmcp-consent` |
| Sprint 1, 2, 3 | `src/sprints/` |

Mỗi thư mục có `README.md` ghi yêu cầu, file cần làm và cách kiểm chứng. Bằng chứng nằm trong `docs/verification/`.

## Tài liệu bắt buộc

`project-rules.md`, `AI_FAILURE_AUDIT.md`, `.env.example`.
