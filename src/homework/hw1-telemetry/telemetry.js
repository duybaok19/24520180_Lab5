const NOMINAL_MIN_FPS = 59.4;
const MARGINAL_MIN_FPS = 55;

export function getBadgeState(fps) {
  if (typeof fps !== 'number' || !Number.isFinite(fps)) return 'DESYNC';
  if (fps >= NOMINAL_MIN_FPS) return 'NOMINAL';
  if (fps >= MARGINAL_MIN_FPS) return 'MARGINAL';
  return 'DESYNC';
}

export function formatTelemetry({ fps, verticalRecoilDeg, syncOffsetMs }) {
  return `fps: ${fps.toFixed(1)} | verticalRecoilDeg: ${verticalRecoilDeg.toFixed(1)}° | syncOffset: ${syncOffsetMs}ms`;
}

const isUnfiltered = (value) => value === undefined || value === null || value === 'all';

export function filterClips(clips, { player, stage } = {}) {
  return clips.filter(
    (clip) =>
      (isUnfiltered(player) || clip.player === player) &&
      (isUnfiltered(stage) || clip.stage === stage),
  );
}

export function listOptions(clips, key) {
  return [...new Set(clips.map((clip) => clip[key]))].sort();
}
