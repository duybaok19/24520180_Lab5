import { createHash } from 'node:crypto';

export function createVoterHash(ip, uid) {
  return createHash('sha256')
    .update(`${ip ?? ''}${uid}`, 'utf8')
    .digest('hex');
}
