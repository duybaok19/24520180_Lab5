import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getCurrentIdToken } from '../../exercises/ex2-1-realtime-frontend/firebase.js';
import { useEvidenceMcp } from '../../exercises/ex3-1-webmcp-read-only/useEvidenceMcp.js';
import { useWebMcpChatTools } from '../../exercises/ex3-2-webmcp-consent/useWebMcpChatTools.js';
import { RecoilTelemetryHud } from '../hw1-telemetry/RecoilTelemetryHud.jsx';
import { SAMPLE_CLIPS } from '../hw1-telemetry/clipsData.js';
import { createEvidenceTools } from './evidenceTools.js';
import { BAN_LOG } from './banLogData.js';
import { getModelContext, useWebMcpTools } from './useWebMcpTools.js';
import './Homework2Copilot.css';

const confirmAppeal = async ({ summary }) =>
  window.confirm(`Cho phép agent tạo bản nháp kháng nghị?\n\n${summary}`);

export function Homework2Copilot({
  clips = SAMPLE_CLIPS,
  banLog = BAN_LOG,
  getToken = getCurrentIdToken,
  baseUrl = import.meta.env.VITE_API_URL,
  askUser,
}) {
  const [drafts, setDrafts] = useState([]);
  const [nextDraftId] = useState(() => {
    let count = 0;
    return () => {
      count += 1;
      return `draft-${count}`;
    };
  });

  const stageAppeal = useCallback(async ({ reelId, summary }) => {
    const draftId = nextDraftId();
    setDrafts((current) => [...current, { draftId, reelId, summary }]);
    return { draftId };
  }, [nextDraftId]);

  const ask = useCallback((details) => (askUser ?? confirmAppeal)(details), [askUser]);

  const tools = useMemo(
    () => createEvidenceTools({ clips, banLog, stageAppeal, askUser: ask }),
    [clips, banLog, stageAppeal, ask],
  );

  const searchClips = useCallback(
    async (player) => {
      const needle = player.toLowerCase();
      return clips
        .filter((clip) => clip.player.toLowerCase() === needle)
        .map((clip) => ({ reelId: clip._id, title: clip.title, stage: clip.stage }));
    },
    [clips],
  );

  useWebMcpTools(tools);
  useEvidenceMcp(searchClips);
  useWebMcpChatTools({ baseUrl, getIdToken: getToken });

  const [supported] = useState(() => Boolean(getModelContext()));

  return (
    <main className="hw2">
      <Link to="/">Về trang chủ</Link>
      <h1>Homework 2: Evidence &amp; Chat Copilot</h1>
      <p>Dữ liệu mẫu hư cấu</p>
      <p role="status">{supported ? 'WebMCP: sẵn sàng' : 'Trình duyệt chưa hỗ trợ WebMCP'}</p>

      <h2>Bằng chứng</h2>
      {clips.map((clip) => (
        <article key={clip._id} className="hw2-clip">
          <h3>{clip.title}</h3>
          <RecoilTelemetryHud telemetry={clip} />
        </article>
      ))}

      <h2>Bản nháp kháng nghị</h2>
      {drafts.length === 0 ? (
        <p>Chưa có bản nháp</p>
      ) : (
        <ul aria-label="Bản nháp kháng nghị">
          {drafts.map((draft) => (
            <li key={draft.draftId}>
              {draft.draftId}: {draft.summary}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
