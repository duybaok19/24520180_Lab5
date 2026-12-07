# Exercise 1.1: Reels dọc 60fps và IntersectionObserver

## Yêu cầu (slide 10, 23)
- Container `100dvh`, `scroll-snap-type: y mandatory`, video `object-fit: cover`.
- `IntersectionObserver({ threshold: 0.75 })`: `video.play().catch(...)` khi vào khung, `pause()` khi ra; cleanup `observer.disconnect()`.
- Ticker dùng CSS `@keyframes` + `translate3d`, tôn trọng `prefers-reduced-motion`. Không dùng `react-ticker`, MUI v4.
- Nút điều khiển là `<button>` có `aria-pressed` / `aria-label`.

## File
- `ReelCard.jsx` (+ test khi viết)
- `ReelsFeed.jsx`
- `Reels.css`

## Lưu ý
Video bắt đầu `muted` và `playsInline`, nếu không `play()` bị trình duyệt chặn.

## Kiểm chứng
Cuộn nhanh: video ngoài khung dừng. Ảnh minh chứng vào `docs/verification/`.
