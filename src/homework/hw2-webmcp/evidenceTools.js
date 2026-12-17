import { z } from 'zod';
import { getBadgeState } from '../hw1-telemetry/telemetry.js';

const REEL_ID = /^[0-9a-f]{24}$/;
const MIN_SUMMARY = 10;
const MAX_SUMMARY = 500;

const reelIdSchema = z.string().regex(REEL_ID).describe('24-character lowercase hex reel id');
const reelInput = z.strictObject({ reelId: reelIdSchema });
const appealInput = z.strictObject({
  reelId: reelIdSchema,
  summary: z.string().describe(`Appeal summary, ${MIN_SUMMARY} to ${MAX_SUMMARY} characters`),
  verifiedData: z
    .strictObject({ fps: z.number().min(0).max(240), syncOffsetMs: z.number() })
    .optional(),
});

const toJsonSchema = (schema) => {
  const jsonSchema = z.toJSONSchema(schema);
  delete jsonSchema.$schema;
  return jsonSchema;
};

const withSummaryBounds = (schema) => ({
  ...schema,
  properties: {
    ...schema.properties,
    summary: { ...schema.properties.summary, minLength: MIN_SUMMARY, maxLength: MAX_SUMMARY },
  },
});

const isAllowedChar = (char) => {
  const code = char.charCodeAt(0);
  return code === 9 || code === 10 || (code >= 32 && code !== 127);
};

const sanitizeSummary = (text) => [...text].filter(isAllowedChar).join('').trim();

const parseOrThrow = (schema, input) => {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error('Invalid input');
  return result.data;
};

export function createEvidenceTools({ clips, banLog, stageAppeal, askUser }) {
  const findClip = (reelId) => clips.find((clip) => clip._id === reelId);

  const queryEvidenceTelemetry = {
    name: 'queryEvidenceTelemetry',
    description:
      'Read-only. Returns the FPS, recoil, sync offset and HUD state of one evidence reel by its reel id.',
    inputSchema: toJsonSchema(reelInput),
    annotations: { readOnlyHint: true },
    execute: async (input) => {
      const { reelId } = parseOrThrow(reelInput, input);
      const clip = findClip(reelId);
      if (!clip) throw new Error('Reel not found');
      return {
        reelId,
        title: clip.title,
        fps: clip.fps,
        verticalRecoilDeg: clip.verticalRecoilDeg,
        syncOffsetMs: clip.syncOffsetMs,
        state: getBadgeState(clip.fps),
      };
    },
  };

  const compareBanTimeline = {
    name: 'compareBanTimeline',
    description:
      'Read-only. Compares when a reel was banned with when its proof was captured, in seconds.',
    inputSchema: toJsonSchema(reelInput),
    annotations: { readOnlyHint: true },
    execute: async (input) => {
      const { reelId } = parseOrThrow(reelInput, input);
      const record = banLog.find((entry) => entry.reelId === reelId);
      if (!record) throw new Error('No ban record');
      const deltaSeconds = (Date.parse(record.bannedAt) - Date.parse(record.proofCapturedAt)) / 1000;
      return {
        reelId,
        bannedAt: record.bannedAt,
        proofCapturedAt: record.proofCapturedAt,
        deltaSeconds,
        proofPredatesBan: deltaSeconds > 0,
      };
    },
  };

  const draftCommunityAppeal = {
    name: 'draftCommunityAppeal',
    description:
      'Writes data. Stages a community appeal draft for a reel. The human user must confirm before anything is saved.',
    inputSchema: withSummaryBounds(toJsonSchema(appealInput)),
    annotations: { readOnlyHint: false, untrustedContentHint: true },
    execute: async (input, client) => {
      const parsed = parseOrThrow(appealInput, input);
      const summary = sanitizeSummary(parsed.summary);
      if (summary.length < MIN_SUMMARY || summary.length > MAX_SUMMARY) {
        throw new Error('Invalid input');
      }
      const { reelId, verifiedData } = parsed;
      if (!findClip(reelId)) throw new Error('Reel not found');

      const approved = await client.requestUserInteraction(() => askUser({ reelId, summary }));
      if (approved !== true) throw new Error('Action canceled by user');

      const staged = await stageAppeal({ reelId, summary, verifiedData });
      return { status: 'staged', draftId: staged.draftId };
    },
  };

  return [queryEvidenceTelemetry, compareBanTimeline, draftCommunityAppeal];
}
