import { EvidenceCard } from './EvidenceCard.jsx';

export function EvidenceGrid({
  clips,
  page,
  pageSize = 6,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(clips.length / pageSize));

  const currentPage = Number.isInteger(page)
    ? Math.min(totalPages, Math.max(1, page))
    : 1;

  const visibleItems = clips.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return (
    <section aria-label="Kho bằng chứng">
      {clips.length === 0 ? (
        <p>Chưa có bằng chứng</p>
      ) : (
        <ul>
          {visibleItems.map((clip) => (
            <li key={clip._id}>
              <EvidenceCard clip={clip} />
            </li>
          ))}
        </ul>
      )}

      <output>{`Trang ${currentPage} / ${totalPages}`}</output>

      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Trang trước
      </button>

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Trang sau
      </button>
    </section>
  );
}