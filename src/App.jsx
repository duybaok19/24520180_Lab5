import { Link, Route, Routes } from 'react-router';

import { SAMPLE_REELS } from './exercises/ex1-1-reels-frontend/reelsData.js';
import { ReelsFeed } from './exercises/ex1-1-reels-frontend/ReelsFeed.jsx';
import { Sprint1Dashboard } from './sprints/sprint-1-evidence-dashboard/Sprint1Dashboard.jsx';
import { Sprint3Chat } from './sprints/sprint-3-realtime-chat/Sprint3Chat.jsx';
import { Homework1Telemetry } from './homework/hw1-telemetry/Homework1Telemetry.jsx';
import { Homework2Copilot } from './homework/hw2-webmcp/Homework2Copilot.jsx';
import { Homework3Chat } from './homework/hw3-adaptive-chat/Homework3Chat.jsx';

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

function Home() {
  return (
    <main>
      <h1>Lab 5 - 24520180</h1>
      <p>Các exercise nằm trong src/exercises, server/exercises.</p>
      <nav aria-label="Các sprint và demo">
        <ul>
          <li>
            <Link to="/sprint-1">Sprint 1: Evidence Dashboard</Link>
          </li>
          <li>
            <Link to="/reels">Demo Exercise 1.1: Reels</Link>
          </li>
          <li>
            <Link to="/sprint-3">Sprint 3: Phòng chat thời gian thực</Link>
          </li>
          <li>
            <Link to="/homework-1">Homework 1: Telemetry Reels</Link>
          </li>
          <li>
            <Link to="/homework-2">Homework 2: Evidence &amp; Chat Copilot</Link>
          </li>
          <li>
            <Link to="/homework-3">Homework 3: Adaptive Chat Workspace</Link>
          </li>
        </ul>
      </nav>
      <ul>
        {EXERCISES.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/sprint-1" element={<Sprint1Dashboard />} />
      <Route path="/reels" element={<ReelsFeed reels={SAMPLE_REELS} />} />
      <Route path="/sprint-3" element={<Sprint3Chat />} />
      <Route path="/homework-1" element={<Homework1Telemetry />} />
      <Route path="/homework-2" element={<Homework2Copilot />} />
      <Route path="/homework-3" element={<Homework3Chat />} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

export default App;