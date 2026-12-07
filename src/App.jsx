const EXERCISES = [
  'Exercise 0.1: Pure useReducer và Split Context',
  'Exercise 0.2: Phân trang suy ra (zero-effect) và responsive',
  'Exercise 1.1: Reels dọc 60fps với IntersectionObserver',
  'Exercise 1.2: Express 5 và Mongoose 8 atomic $inc',
  'Exercise 2.1: Real-time hook không rò rỉ WebSocket và Firebase v10',
  'Exercise 2.2: MongoDB Change Streams và API xác thực token',
  'Exercise 3.1: WebMCP tool chỉ đọc',
  'Exercise 3.2: WebMCP consent, llms.txt',
];

function App() {
  return (
    <main>
      <h1>Lab 5 - 24520180</h1>
      <p>Các exercise nằm trong src/exercises, server/exercises.</p>
      <ul>
        {EXERCISES.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
    </main>
  );
}

export default App;
