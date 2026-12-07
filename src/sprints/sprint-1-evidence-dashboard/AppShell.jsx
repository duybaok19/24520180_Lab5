import './dashboard.css';
import { ThemeToggle } from '../../exercises/ex0-1-split-context/ThemeToggle.jsx';

export function AppShell({ children }) {
  return (
    <div className="app-shell">
      <header className="app-shell__header">
        <h1>Kho bằng chứng kỹ thuật</h1>
        <p>
          Dữ liệu mẫu hư cấu, không phản ánh người hay sự việc có thật.
        </p>
        <ThemeToggle />
      </header>

      <main className="app-shell__main">
        {children}
      </main>
    </div>
  );
}