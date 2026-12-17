# AI_FAILURE_AUDIT - Lab 5

Sinh viên: Phan Lê Duy Bảo - MSSV 24520180
Phạm vi: Exercise 0.1 đến 3.2, Sprint 1 đến 3 và Homework 1 đến 3.

Quy trình: mỗi file test và code do AI viết đều được đọc lại, chạy, rồi kiểm tra bằng đột biến (cố ý phá code để xem test có đỏ không). Tài liệu này ghi lại những chỗ AI hoặc hướng dẫn trong quá trình làm sai, cách phát hiện, cách sửa và quy tắc rút ra.

## 1. Tổng hợp

| # | Bài | Loại lỗi | Nguồn | Mức độ |
|---|-----|----------|-------|--------|
| 1 | Ex 0.1 | Test ràng buộc quá chặt, dữ liệu mẫu yếu | Output của ChatGPT | Thấp |
| 2 | Ex 0.2 | Test "xanh giả" do React loại trùng cảnh báo key | Output của ChatGPT | Cao |
| 3 | Ex 0.2 | Assertion yếu, test không chứng minh được "không có effect" | Output của ChatGPT | Trung bình |
| 4 | Ex 0.2 | Mock rò rỉ giữa các test do thứ tự `afterEach` | Output của ChatGPT | Trung bình |
| 5 | Sprint 1 | Dán lẫn số thứ tự dòng, import thừa | Output và thao tác dán | Thấp |
| 6 | Ex 1.1 | Thiếu test race condition của `play()` | Output của ChatGPT | Cao |
| 7 | Ex 1.1 | Regex CSS lỏng (`height` khớp `min-height`, keyframes lazy) | Output của ChatGPT | Trung bình |
| 8 | Ex 1.1 | Test phủ định "xanh giả" khi CSS đọc ra chuỗi rỗng | Quá trình sửa | Cao |
| 9 | Ex 1.1 | `?raw` và `import.meta.url` không dùng được trong Vitest + jsdom | Hướng dẫn của reviewer | Trung bình |
| 10 | Ex 1.1 | Rủi ro `react-hooks/exhaustive-deps` với hàm tạo mới mỗi lần render | Output của ChatGPT | Thấp |
| 11 | Ex 1.2 | Thiếu test CORS preflight và các biên | Output của ChatGPT | Trung bình |
| 12 | Ex 1.2 | Middleware lỗi 4 tham số bị ESLint `no-unused-vars` | Output của ChatGPT | Thấp |
| 13 | Sprint 2 | So sánh `AbortSignal` bằng `toHaveBeenCalledWith` luôn đúng | Output của ChatGPT | Cao |
| 14 | Sprint 2 | Test thông báo lỗi và payload sai quá yếu, thiếu biên `0` | Output của ChatGPT | Trung bình |
| 15 | Sprint 2 | Test unmount "xanh giả" do React 19 không cảnh báo `setState` sau unmount | Output của ChatGPT | Cao |
| 16 | Sprint 2 | Test bấm đôi chỉ đi qua nút `disabled`, `clearAllMocks` rò implementation | Output của ChatGPT | Trung bình |
| 17 | Sprint 2 | Import sai kiểu (`default` thay vì named), test gọi `getByRole('article')` lồng nhau | Output của ChatGPT | Trung bình |
| 18 | Sprint 2 | Sai đường dẫn tương đối, thêm import mới nhưng quên xóa import cũ | Hướng dẫn của reviewer và thao tác dán | Thấp |
| 19 | Ex 3.1, 3.2, HW2 | Tài liệu WebMCP trong slide đã lỗi thời (`navigator.modelContext`, `parameters`, `unregisterTool`, `requestUserInteraction({...})`) | Slide và AI | Cao |
| 20 | Ex 3.2, HW1 | Tham số mặc định nuốt `undefined` trong hàm dựng test (`makePost({ token: undefined })`, `build({ trustProxy: undefined })`) | Output của AI | Trung bình |
| 21 | Ex 3.1 | Test thiếu biên độ dài 60 ký tự sau `trim()`; ước lượng số test đỏ sai (14 so với 19 thực tế) | Output của AI | Thấp |
| 22 | Sprint 3 | Nút và ô nhập không có màu chữ rõ ràng nên chữ vô hình trên nền tối | Output của ChatGPT | Trung bình |
| 23 | HW1 | Chữ ký ủng hộ trùng: `ip + uid` không có dấu phân cách, phụ thuộc IP, cần `trust proxy` sau Render | Thiết kế của AI | Trung bình |
| 24 | HW1 | Test trang thiếu bấm đôi cùng một tick và key ổn định; đột biến sống sót | Output của AI | Trung bình |
| 25 | HW2 | Test "xanh giả": đột biến `>=` ở biên 0 giây và bỏ `\t` khỏi bộ lọc ký tự điều khiển đều sống sót | Output của AI | Trung bình |
| 26 | HW2 | `react-hooks/refs` chặn đọc ref khi render, `no-unused-vars` chặn `_ignored`; phải đổi sang `useState` khởi tạo lười và `delete` | Output của AI | Thấp |
| 27 | HW3 | Test Escape xanh giả: nút bật drawer vốn đã giữ focus nên bỏ lệnh `focus()` vẫn đỗ | Output của AI | Trung bình |
| 28 | Ex 2.1, 2.2 | Hạn chế đã biết, chưa sửa: không có resume token cho Change Stream, kênh Pusher công khai (chưa có endpoint auth), StrictMode tạo thêm một dòng WebSocket "Finished" khi chạy dev | Thiết kế | Trung bình |

Nhận xét chung: nhóm lỗi nguy hiểm nhất là test "xanh giả", tức test vẫn đỗ khi code sai (mục 2, 6, 8, 13, 15). Lỗi cú pháp hay import sai thì tự lộ ngay khi chạy, còn test xanh giả chỉ lộ khi chủ động phá code.

## 2. Chi tiết

### 1. Ex 0.1 - Test ràng buộc quá chặt, dữ liệu mẫu yếu
- Lỗi: một số test của reducer bó vào chi tiết cài đặt nội bộ và dùng payload quá đơn giản, không phát hiện được các lỗi thật.
- Phát hiện: đọc lại từng test khi duyệt.
- Cách sửa: kiểm tra qua hành vi quan sát được (state mới, không đột biến state cũ) và dùng payload có nhiều biến thể.
- Quy tắc: test mô tả hành vi, không mô tả cách cài đặt.

### 2. Ex 0.2 - Cảnh báo key trùng không bị bắt
- Lỗi: React chỉ in cảnh báo key trùng một lần cho mỗi thông điệp. Test kiểm tra "không có cảnh báo key" có thể xanh chỉ vì cảnh báo đã bị in và loại trùng ở test trước.
- Phát hiện: nghi ngờ khi một test xanh dù cố ý để trùng key.
- Cách sửa: gom các lệnh gọi `console.error` trong `afterEach` cấp file, khôi phục mock trước rồi mới `expect`.
- Quy tắc: mọi test dựa vào "không có log" phải được chứng minh sẽ đỏ khi code sai.

### 3. Ex 0.2 - Assertion yếu
- Lỗi: kiểm tra "không có mục thứ 7" yếu, và test số 10 không chứng minh phân trang được suy ra khi render (không dùng effect).
- Cách sửa: kiểm tra chính xác số phần tử và nội dung, thêm test chứng minh không có render dư/effect; xác nhận bằng đột biến.
- Quy tắc: assertion phải cụ thể (đếm chính xác, so sánh giá trị), tránh `toBeTruthy`.

### 4. Ex 0.2 - Mock rò rỉ do thứ tự afterEach
- Lỗi: khôi phục mock sau khi `expect` làm lỗi ở một test để lại mock cho test sau.
- Cách sửa: chụp lại các lệnh gọi, khôi phục mock, rồi mới `expect`.
- Quy tắc: dọn dẹp luôn đứng trước assertion trong hook cuối test.

### 5. Sprint 1 - Dán lẫn số thứ tự, import thừa
- Lỗi: file test có số thứ tự dòng bị dán vào và một import không dùng.
- Phát hiện: lint và lỗi cú pháp khi chạy.
- Cách sửa: xóa phần dán thừa, bỏ import thừa.
- Quy tắc: luôn chạy `npm run lint` trước mỗi commit.

### 6. Ex 1.1 - Thiếu test race condition của `play()`
- Lỗi: bộ test ban đầu của `ReelCard` không có trường hợp `play()` resolve hoặc reject muộn sau khi thẻ đã rời viewport.
- Hậu quả nếu bỏ sót: video đã bị dừng nhưng trạng thái vẫn "đang phát", hoặc retry phát lại khi đã rời màn hình.
- Cách sửa: thêm test cho cả hai trường hợp, và cài `wantsPlayRef` để chặn.
- Quy tắc: mọi tác vụ bất đồng bộ gắn với trạng thái UI cần test thứ tự hoàn thành đảo ngược.

### 7. Ex 1.1 - Regex CSS lỏng
- Lỗi: regex tìm `height` khớp cả `min-height`; regex keyframes dạng lazy khớp sai; tìm selector khớp cả `.a .selector`.
- Cách sửa: viết hàm `bodyOf` và `declares` khớp chính xác tên selector và tên thuộc tính.
- Quy tắc: test CSS dùng ranh giới từ chính xác (`(?<![\w-])`), kiểm tra rằng test đỏ khi sửa giá trị.

### 8. Ex 1.1 - Test phủ định xanh giả
- Lỗi: các test dạng "không chứa X" vẫn đỗ khi nội dung CSS đọc ra là chuỗi rỗng.
- Phát hiện: một commit "đỏ" lại có một test đỗ ngay.
- Cách sửa: thêm `expect(reelsCss.trim()).not.toBe('')` trước các assertion phủ định, sửa commit đỏ bằng `--amend` (chưa push).
- Quy tắc: test phủ định phải kèm một điều kiện khẳng định rằng dữ liệu đầu vào có thật.

### 9. Ex 1.1 - `?raw` và `import.meta.url` trong Vitest
- Lỗi trong hướng dẫn: đề xuất `import css from './Reels.css?raw'` (Vitest thay mọi CSS, kể cả `?raw`, bằng chuỗi rỗng), sau đó đề xuất `new URL(..., import.meta.url)` (trong jsdom không phải địa chỉ `file://`).
- Cách sửa: đọc file bằng `readFileSync(resolve(process.cwd(), ...))` với `import process from 'node:process'`.
- Quy tắc: ghi chú vào test lý do chọn cách đọc file và chạy thử trước khi chốt.

### 10. Ex 1.1 - `exhaustive-deps`
- Lỗi: `startPlayback`/`stopPlayback` tạo mới mỗi lần render có thể gây cảnh báo hoặc tạo lại observer.
- Cách sửa: bọc bằng `useCallback`, effect chỉ phụ thuộc hai hàm ổn định.

### 11. Ex 1.2 - Thiếu CORS preflight và biên
- Lỗi: bộ test router không có kiểm tra preflight `OPTIONS` cho `PATCH`, và thiếu biên (id sai độ dài, id hợp lệ nhưng không tồn tại, JSON hỏng, 50 request đồng thời).
- Cách sửa: bổ sung test cho preflight, 400, 404, JSON hỏng, lỗi 500 chung và 50 request song song với mô hình giả có tính nguyên tử; xác nhận thực tế bằng `stress.js` (50 request, 50 giá trị liên tiếp 1 đến 50, PASS).
- Quy tắc: endpoint ghi dữ liệu luôn có test đồng thời và test lỗi.

### 12. Ex 1.2 - Middleware lỗi 4 tham số
- Lỗi: Express nhận diện middleware lỗi bằng đúng 4 tham số, nhưng `next` không dùng nên ESLint báo `no-unused-vars`.
- Cách sửa: giữ 4 tham số và thêm `// eslint-disable-next-line no-unused-vars` đúng một dòng, có lý do.

### 13. Sprint 2 - So sánh AbortSignal luôn đúng
- Lỗi: `expect(fetch).toHaveBeenCalledWith(url, { method: 'PATCH', signal })` so sánh theo cấu trúc, mà hai `AbortSignal` khác nhau đều không có thuộc tính tự thân nên được coi là bằng nhau. Test vẫn xanh nếu implementation truyền signal khác.
- Cách sửa: đọc `fetch.mock.calls[0][1].signal` và kiểm tra bằng `toBe(signal)`.
- Quy tắc: đối tượng không có thuộc tính tự thân phải so sánh bằng định danh.

### 14. Sprint 2 - Test lỗi và payload sai quá yếu
- Lỗi: test "không chứa URL trong message lỗi" vẫn đỗ khi message rỗng; các test payload sai chỉ kiểm tra `Error` nên đỗ cả khi lỗi do nguyên nhân khác; thiếu biên `endorsements: 0` (lỗi kinh điển khi dùng `if (!value)`), thiếu JSON hỏng và thân `null`.
- Cách sửa: kiểm tra message chứa mã trạng thái `500` và không chứa `api.test`; xác nhận `fetch` và `json()` đã được gọi; thêm các biên còn thiếu.

### 15. Sprint 2 - Test unmount xanh giả
- Lỗi: test kiểm tra `console.error` không được gọi sau unmount, nhưng React 19 không còn cảnh báo `setState` sau unmount nên test luôn đúng.
- Cách sửa: giữ kiểm tra có giá trị thật là `signal.aborted === true` sau unmount, thêm test reject bằng `AbortError` sau unmount (Vitest làm đỏ cả lần chạy nếu có unhandled rejection), và chờ bằng một tick thật thay cho `Promise.resolve()` hai lần.
- Quy tắc: không dựa vào cảnh báo mà phiên bản framework đã gỡ bỏ.

### 16. Sprint 2 - Bấm đôi và mock
- Lỗi: `user.dblClick` bấm lần hai lên nút đã `disabled` nên không chứng minh được cờ chống gửi trùng; `vi.clearAllMocks()` không xóa implementation nên `mockReturnValue` rò sang test khác.
- Cách sửa: thêm test hai click trong cùng một `act` (bắt buộc có `inFlightRef`), đổi sang `vi.resetAllMocks()`.
- Quy tắc: kiểm tra chống gửi trùng ở cả mức giao diện và mức cùng tick.

### 17. Sprint 2 - Import và truy vấn sai
- Lỗi: `ReelsFeed` là named export nhưng test viết `import ReelsFeed from ...` (default); test dùng `within(article).getByRole('article')` trong khi không có article lồng nhau; biến tên `video` thực ra là nút phát.
- Hậu quả: cả 5 test đỏ vì lỗi render, không phải vì thiếu nút "Ủng hộ", nên bước đỏ không có giá trị chứng minh.
- Cách sửa: dùng named import, `article.querySelector('video')` và đổi tên biến.
- Quy tắc: bước "đỏ" chỉ hợp lệ khi đỏ đúng lý do (kiểm tra nội dung thông báo lỗi).

### 18. Sprint 2 - Đường dẫn sai và import trùng
- Lỗi: hướng dẫn đưa đường dẫn `../ex1-1-reels-frontend/` trong khi test nằm ở `src/sprints/sprint-2-endorse/` (phải là `../../exercises/ex1-1-reels-frontend/`); sau đó thêm import mới nhưng chưa xóa import cũ gây `Identifier has already been declared`.
- Cách sửa: sửa lại hai dòng import, đảm bảo mỗi tên chỉ được khai báo một lần; commit riêng `test: fix import paths in endorse integration test`.
- Quy tắc: tính đường dẫn tương đối từ vị trí file đang viết.

### 19. WebMCP - API trong slide đã lỗi thời
- Lỗi: slide dùng `navigator.modelContext`, `parameters`, `unregisterTool` và `requestUserInteraction({ type, prompt })`. Tài liệu Chrome hiện tại dùng `document.modelContext` (navigator bị bỏ dần), `inputSchema`, `annotations.readOnlyHint`, hủy đăng ký bằng `AbortSignal` và `requestUserInteraction(callback)`.
- Cách sửa: kiểm tra tài liệu hiện hành trước khi viết, dùng `document.modelContext ?? navigator.modelContext`, ghi rõ khác biệt trong README của Ex 3.1, 3.2 và HW2.
- Quy tắc: API ở bản preview phải đối chiếu tài liệu mới nhất, không tin slide hay trí nhớ của AI.

### 20. Tham số mặc định nuốt `undefined`
- Lỗi: hàm dựng test dùng `{ token = 'x' } = {}` nên `makePost({ token: undefined })` vẫn nhận giá trị mặc định, test "không có token" xanh giả. Lặp lại ở `build({ trustProxy: undefined })` (bắt được trước khi commit).
- Cách sửa: dùng `'token' in options`, commit `test: fix undefined token case in support message test`.
- Quy tắc: muốn truyền `undefined` có chủ ý thì không dùng tham số mặc định.

### 21. Ex 3.1 - Thiếu biên 60 ký tự
- Lỗi: không có test đo độ dài sau `trim()`; số test đỏ dự đoán sai (14), thực tế 19.
- Cách sửa: thêm test "measures the 60-character limit after trimming"; luôn ghi số đỏ thật vào commit.

### 22. Sprint 3 - Chữ nút vô hình
- Lỗi: `.sprint-3 button` không đặt `color` và `background-color` nên chữ trùng nền tối của trình duyệt.
- Cách sửa: đặt màu tường minh, commit `fix: set explicit button colors on the sprint 3 page`.
- Quy tắc: luôn đặt cặp màu chữ và nền cùng nhau; HW3 có test độ tương phản cho các cặp màu.

### 23. HW1 - Chữ ký ủng hộ trùng
- Rủi ro: `voterHash = sha256(ip + uid)` ghép chuỗi không có dấu phân cách và phụ thuộc IP (đổi mạng thì ký lại được). Sau proxy Render, `req.ip` là IP của proxy nếu không bật `trust proxy`.
- Cách xử lý: chỉ mục duy nhất `{ reelId, voterHash }`, chèn chữ ký trước rồi mới `$inc`, 409 khi trùng, hoàn tác khi `$inc` lỗi; thêm biến `TRUST_PROXY`. Hạn chế (dấu phân cách, IP) được ghi nhận, chưa đổi vì README contract đã chốt công thức.

### 24. HW1 - Đột biến sống sót
- Lỗi: test trang ban đầu thiếu bấm đôi trong cùng một `act` và kiểm tra key ổn định; hai đột biến vẫn xanh.
- Cách sửa: commit `test: cover double click and stable keys in homework 1 page`, chạy lại đột biến.

### 25. HW2 - Biên 0 giây và ký tự tab
- Lỗi: đột biến `deltaSeconds >= 0` và bỏ `code === 9` (tab) vẫn xanh.
- Cách sửa: thêm test khoảng cách 0 giây và test giữ tab nhưng bỏ `\r`, `DEL`; cả hai đột biến bị diệt.

### 26. HW2 - Quy tắc lint của React 19
- Lỗi: bộ đếm bằng `useRef` bị `react-hooks/refs` chặn khi truyền vào `useMemo`; `_ignored` bị `no-unused-vars`.
- Cách sửa: bộ đếm trong `useState` khởi tạo lười, bỏ `$schema` bằng `delete`.

### 27. HW3 - Test Escape xanh giả
- Lỗi: test mở drawer bằng cách bấm nút toggle nên focus vốn đã ở nút đó; bỏ lệnh `focus()` vẫn đỗ.
- Cách sửa: chuyển focus sang nút phòng trước khi nhấn Escape; đột biến bị diệt (commit `test: move focus away before checking escape focus return`).

### 28. Hạn chế đã biết
- Change Stream không lưu resume token: tin nhắn phát sinh khi server tạm ngắt sẽ không được đẩy lại.
- Kênh Pusher là kênh công khai, chưa có endpoint xác thực kênh; bảo vệ nằm ở API có token Firebase.
- Ở chế độ dev, `StrictMode` mount, cleanup rồi mount lại nên có một dòng WebSocket "Finished"; chỉ một kết nối còn sống.
- Dữ liệu mẫu hoàn toàn hư cấu.
- Thư viện `zod` được thêm cho HW2 (kiểm tra đầu vào nghiêm ngặt theo đề); quy tắc 16 yêu cầu hỏi trước nên mục này ghi nhận quyết định.

## 3. Quy tắc rút ra (đưa vào project-rules.md)

1. Mọi test mới phải được chứng minh sẽ đỏ khi code sai (kiểm tra đột biến) trước khi tin.
2. Bước "đỏ" phải đỏ đúng lý do, không phải do lỗi import hay cú pháp.
3. Test phủ định luôn đi kèm một khẳng định rằng dữ liệu đầu vào có thật.
4. So sánh đối tượng không có thuộc tính tự thân bằng định danh (`toBe`).
5. Không dựa vào cảnh báo/log mà phiên bản thư viện có thể đã loại bỏ.
6. Tác vụ bất đồng bộ gắn trạng thái UI phải có test hoàn thành đảo thứ tự và test hủy.
7. Endpoint ghi dữ liệu phải có test đồng thời; chứng minh bằng script chạy thật.
8. Chạy `npm test` và `npm run lint` trước mỗi commit; không để `.env` vào Git.
8. Tham số mặc định nuốt `undefined`; test biên có chủ ý phải dùng `'key' in options`.
9. API ở bản preview phải đối chiếu tài liệu hiện hành, slide có thể đã cũ.
10. Test focus và hành vi bàn phím phải chuyển focus đi chỗ khác trước khi kiểm tra focus quay lại.
