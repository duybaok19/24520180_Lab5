import { useCallback, useEffect, useRef, useState } from 'react';
import { EndorseButton } from '../../sprints/sprint-2-endorse/EndorseButton.jsx';

export function ReelCard({ reel }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hasError, setHasError] = useState(false);

  const videoRef = useRef(null);
  const articleRef = useRef(null);
  const wantsPlayRef = useRef(false);

  const startPlayback = useCallback(async () => {
    const video = videoRef.current;

    if (!video) return;

    wantsPlayRef.current = true;

    try {
      await video.play();
    } catch {
      video.muted = true;
      setMuted(true);

      if (!wantsPlayRef.current) return;

      try {
        await video.play();
      } catch {
        if (wantsPlayRef.current) {
          setIsPlaying(false);
        }
        return;
      }
    }

    if (wantsPlayRef.current) {
      setIsPlaying(true);
    }
  }, []);

  const stopPlayback = useCallback(() => {
    wantsPlayRef.current = false;

    const video = videoRef.current;

    if (video) {
      video.pause();
    }

    setIsPlaying(false);
  }, []);

  useEffect(() => {
    const article = articleRef.current;

    if (!article) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startPlayback();
          } else {
            stopPlayback();
          }
        });
      },
      { threshold: 0.75 },
    );

    observer.observe(article);

    return () => {
      observer.disconnect();
    };
  }, [startPlayback, stopPlayback]);

  function handlePlayClick() {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  return (
    <article className="reel-card" ref={articleRef}>
      <video
        ref={videoRef}
        className="reel-video"
        src={reel.videoUrl}
        loop
        playsInline
        preload="metadata"
        muted={muted}
        onError={() => setHasError(true)}
      />

      <h2>{reel.title}</h2>

      <p className="ticker">
        <span className="ticker-track">
          <span>{`${reel.fps} fps · ${reel.tag}`}</span>
          <span aria-hidden="true">{`${reel.fps} fps · ${reel.tag}`}</span>
        </span>
      </p>

      <button
        type="button"
        aria-pressed={isPlaying}
        onClick={handlePlayClick}
      >
        Phát video
      </button>

      <div className="reel-endorse">
        <EndorseButton reelId={reel._id} initialCount={reel.endorsements} />
      </div>

      {hasError && <p role="status">Không tải được video</p>}
    </article>
  );
}