export async function endorseReel(reelId, { signal }) {
  const response = await fetch(
    `${import.meta.env.VITE_API_URL}/api/v2/reels/${encodeURIComponent(reelId)}/endorse`,
    {
      method: 'PATCH',
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(`Endorse request failed with status ${response.status}`);
  }

  const body = await response.json();
  const endorsements = body?.endorsements;

  if (!Number.isInteger(endorsements) || endorsements < 0) {
    throw new Error('Invalid endorsements value in response');
  }

  return endorsements;
}