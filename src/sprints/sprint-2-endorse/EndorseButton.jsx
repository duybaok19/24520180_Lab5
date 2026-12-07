import { useEffect, useRef, useState } from 'react';
import { endorseReel } from './endorseApi.js';

export function EndorseButton({ reelId, initialCount }) {
  const [count, setCount] = useState(initialCount);
  const [isPending, setIsPending] = useState(false);
  const [hasError, setHasError] = useState(false);

  const inFlightRef = useRef(false);
  const controllerRef = useRef(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  async function handleClick() {
    if (inFlightRef.current) return;

    inFlightRef.current = true;

    const controller = new AbortController();
    controllerRef.current = controller;

    setIsPending(true);
    setHasError(false);

    try {
      const updatedCount = await endorseReel(reelId, {
        signal: controller.signal,
      });

      if (!controller.signal.aborted) {
        setCount(updatedCount);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setHasError(true);
      }
    } finally {
      inFlightRef.current = false;

      if (!controller.signal.aborted) {
        setIsPending(false);
      }
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        aria-busy={isPending ? 'true' : 'false'}
        onClick={handleClick}
      >
        Ủng hộ
      </button>

      <p aria-live="polite">{`${count} lượt ủng hộ`}</p>

      {hasError && <p role="alert">Không thể ủng hộ, thử lại</p>}
    </>
  );
}