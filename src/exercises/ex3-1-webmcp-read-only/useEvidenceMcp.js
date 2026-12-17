import { useEffect, useEffectEvent } from 'react';

const TOOL_NAME = 'searchEvidenceClips';
const MAX_PLAYER_LENGTH = 60;
const MAX_CLIPS = 20;

const getModelContext = () => document.modelContext ?? navigator.modelContext;

export function useEvidenceMcp(queryClips) {
  const runQuery = useEffectEvent((player) => queryClips(player));

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return undefined;

    const controller = new AbortController();
    const tool = {
      name: TOOL_NAME,
      description:
        'Search FPS telemetry and handcam evidence clips for a player. Read-only: it never changes any data.',
      inputSchema: {
        type: 'object',
        properties: { player: { type: 'string' } },
        required: ['player'],
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const player = typeof input?.player === 'string' ? input.player.trim() : '';
        if (player.length < 1 || player.length > MAX_PLAYER_LENGTH) {
          throw new Error('Invalid player');
        }
        const clips = await runQuery(player);
        return { player, clips: clips.slice(0, MAX_CLIPS) };
      },
    };

    try {
      Promise.resolve(modelContext.registerTool(tool, { signal: controller.signal })).catch(
        () => {},
      );
    } catch {
      // Registration is best effort: the page keeps working without WebMCP.
    }

    return () => controller.abort();
  }, []);
}
