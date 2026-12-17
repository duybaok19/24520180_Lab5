import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { getCurrentIdToken } from '../../exercises/ex2-1-realtime-frontend/firebase.js';
import { SAMPLE_CLIPS } from './clipsData.js';
import { RecoilTelemetryHud } from './RecoilTelemetryHud.jsx';
import { signAppeal } from './signaturesApi.js';
import { filterClips, listOptions } from './telemetry.js';
import './Homework1Telemetry.css';

function FilterGroup({ label, options, value, onChange }) {
  return (
    <div className="hw1-filter-group" role="group" aria-label={label}>
      {['all', ...options].map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {option === 'all' ? 'Tất cả' : option}
        </button>
      ))}
    </div>
  );
}

function ClipCard({ clip, getToken }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const pendingRef = useRef(false);
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function handleSign() {
    if (pendingRef.current) return;

    pendingRef.current = true;
    const controller = new AbortController();
    controllerRef.current = controller;
    setPending(true);
    setMessage('');
    setErrorMessage('');

    try {
      const token = await getToken();
      if (!token) {
        setErrorMessage('Cần đăng nhập để ký');
        return;
      }

      const result = await signAppeal(clip._id, { token, signal: controller.signal });
      if (controller.signal.aborted) return;

      setMessage(
        result.status === 'signed'
          ? `Đã ký, tổng ${result.endorsements} chữ ký`
          : 'Bạn đã ký kháng nghị này rồi',
      );
    } catch (error) {
      if (error?.name !== 'AbortError' && !controller.signal.aborted) {
        setErrorMessage('Không ký được');
      }
    } finally {
      pendingRef.current = false;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <article className="hw1-clip">
      <h2>{clip.title}</h2>
      <RecoilTelemetryHud telemetry={clip} />
      <button type="button" disabled={pending} onClick={handleSign}>
        Ký kháng nghị
      </button>
      <p role="status">{message}</p>
      {errorMessage && <p role="alert">{errorMessage}</p>}
    </article>
  );
}

export function Homework1Telemetry({ clips = SAMPLE_CLIPS, getToken = getCurrentIdToken }) {
  const [player, setPlayer] = useState('all');
  const [stage, setStage] = useState('all');

  const visibleClips = filterClips(clips, { player, stage });

  return (
    <main className="hw1">
      <h1>Homework 1: Telemetry Reels</h1>
      <Link to="/">Về trang chủ</Link>
      <p>Dữ liệu mẫu hư cấu</p>
      <FilterGroup
        label="Lọc theo người chơi"
        options={listOptions(clips, 'player')}
        value={player}
        onChange={setPlayer}
      />
      <FilterGroup
        label="Lọc theo giai đoạn"
        options={listOptions(clips, 'stage')}
        value={stage}
        onChange={setStage}
      />
      {visibleClips.length === 0 ? (
        <p role="status">Không có clip phù hợp</p>
      ) : (
        <div className="hw1-clips">
          {visibleClips.map((clip) => (
            <ClipCard key={clip._id} clip={clip} getToken={getToken} />
          ))}
        </div>
      )}
    </main>
  );
}
