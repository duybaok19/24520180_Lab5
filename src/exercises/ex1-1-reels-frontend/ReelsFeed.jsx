import './Reels.css';
import { ReelCard } from './ReelCard.jsx';

export function ReelsFeed({ reels }) {
  return (
    <section
      className="reels-feed"
      aria-label="Danh sách reel"
      tabIndex={0}
    >
      {reels.length === 0 ? (
        <p>Chưa có reel</p>
      ) : (
        reels.map((reel) => (
          <ReelCard key={reel._id} reel={reel} />
        ))
      )}
    </section>
  );
}