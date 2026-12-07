import { AppProvider } from '../../exercises/ex0-1-split-context/AppProvider.jsx';
import { EVIDENCE_CLIPS } from '../../exercises/ex0-2-derived-pagination/evidenceData.js';
import { AppShell } from './AppShell.jsx';
import { EvidenceDashboard } from './EvidenceDashboard.jsx';

export function Sprint1Dashboard() {
  return (
    <AppProvider>
      <AppShell>
        <EvidenceDashboard clips={EVIDENCE_CLIPS} />
      </AppShell>
    </AppProvider>
  );
}