# Exercise 0.2: Phân trang suy ra (zero-effect) và responsive

## Yêu cầu (slide 8)
- Không dùng `useEffect` để cắt mảng: `totalPages`, `visibleItems` tính ngay trong lúc render.
- `useState([])` khởi tạo mảng đúng kiểu; `key={clip._id}` ổn định.
- Bỏ container cứng 800px; dùng `100dvh`, `@container`, nút cảm ứng >= 44x44px.

## File
- `evidenceData.js` (dữ liệu mẫu, đánh dấu là dữ liệu mẫu)
- `EvidenceCard.jsx`
- `EvidenceGrid.jsx` (+ test khi viết)

## Kiểm chứng
`grep -n "useEffect" src/exercises/ex0-2-derived-pagination` không ra dòng nào; không có cảnh báo key trong console.
