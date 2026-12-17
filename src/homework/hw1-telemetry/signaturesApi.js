export async function signAppeal(reelId, { token, signal } = {}) {
  if (!token) throw new Error('Not signed in');

  const response = await fetch(
    `${import.meta.env.VITE_API_URL}/api/v2/reels/${encodeURIComponent(reelId)}/signatures`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      signal,
    },
  );

  if (response.status === 409) return { status: 'duplicate' };

  if (response.status !== 201) {
    throw new Error(`Sign request failed with status ${response.status}`);
  }

  const body = await response.json();
  const endorsements = body?.endorsements;

  if (!Number.isInteger(endorsements) || endorsements < 0) {
    throw new Error('Invalid endorsements value in response');
  }

  return { status: 'signed', endorsements };
}
