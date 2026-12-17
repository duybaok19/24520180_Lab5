import './RecoilTelemetryHud.css';
import { formatTelemetry, getBadgeState } from './telemetry.js';

export function RecoilTelemetryHud({ telemetry }) {
  const state = getBadgeState(telemetry.fps);
  const line = formatTelemetry(telemetry);

  return (
    <div className="hud-overlay-canvas" role="group" aria-label="Telemetry HUD">
      <span className="hud-badge" data-state={state}>
        {state}
      </span>
      <span className="hud-readout">{line}</span>
      <p className="hud-marquee" aria-hidden="true">
        <span className="hud-marquee-track">{`${line}  •  ${line}`}</span>
      </p>
    </div>
  );
}
