import { useState } from 'react';
import { EvidenceGrid } from '../../exercises/ex0-2-derived-pagination/EvidenceGrid.jsx';

export function EvidenceDashboard({ clips }) {
  const [page, setPage] = useState(1);

  return (
    <section className="evidence-dashboard">
      <h2>Cảnh quay bằng chứng</h2>

      <EvidenceGrid
        clips={clips}
        page={page}
        pageSize={6}
        onPageChange={setPage}
      />
    </section>
  );
}