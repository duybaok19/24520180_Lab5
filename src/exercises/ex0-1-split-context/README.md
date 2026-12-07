# Exercise 0.1: Pure useReducer và Split Context

## Yêu cầu (slide 7)
- `appReducer(state, action)` thuần, không side-effect.
- Tách `AppStateContext` và `AppDispatchContext`, kèm hook `useAppState()` / `useAppDispatch()`.
- Sửa lỗi cũ: `class=` thành `className`, đảo đúng logic toggle `dataset.theme`.
- `dataset.theme` đồng bộ bằng `useEffect([state.theme])` (hợp lệ vì cập nhật DOM).

## File
- `appReducer.js` (+ `appReducer.test.js` khi viết test)
- `AppProvider.jsx`
- `ThemeToggle.jsx`

## Lưu ý
Để `ThemeToggle` không render khi đổi trang (Sprint 1), `theme` và `currentPage` không được nằm chung một context mà ThemeToggle đọc.

## Kiểm chứng
Ảnh React DevTools Profiler: bấm nút chỉ dùng dispatch, các thẻ chỉ đọc không render lại. Lưu vào `docs/verification/`.
