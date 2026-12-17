const BEARER_PATTERN = /^Bearer (\S+)$/;

export function createVerifyFirebaseToken({ verifyIdToken }) {
  return async (req, res, next) => {
    const match = BEARER_PATTERN.exec(req.headers.authorization ?? '');

    if (!match) {
      res.status(401).json({ error: 'Missing token' });
      return;
    }

    const token = match[1];
    let decoded;

    try {
      decoded = await verifyIdToken(token);
    } catch {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    req.user = decoded;
    next();
  };
}