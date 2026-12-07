import crypto from 'node:crypto';
import { FastifyReply, FastifyRequest } from 'fastify';
import { AppDatabase } from '../db/database';

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createInstallationSession(db: AppDatabase): {
  ownerId: string;
  token: string;
} {
  const ownerId = `inst_${crypto.randomUUID()}`;
  const token = `avt_${crypto.randomBytes(32).toString('hex')}`;
  const tokenHash = hashToken(token);
  const now = new Date().toISOString();

  db.db
    .prepare(
      `INSERT INTO installations (id, token_hash, created_at, last_seen_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(ownerId, tokenHash, now, now);

  return { ownerId, token };
}

export function resolveOwnerByToken(db: AppDatabase, rawToken: string): string | null {
  if (!rawToken || rawToken.length < 20) {
    return null;
  }
  const tokenHash = hashToken(rawToken);
  const row = db.db
    .prepare('SELECT id FROM installations WHERE token_hash = ?')
    .get(tokenHash) as { id: string } | undefined;

  if (!row) {
    return null;
  }

  db.db
    .prepare('UPDATE installations SET last_seen_at = ? WHERE id = ?')
    .run(new Date().toISOString(), row.id);

  return row.id;
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

export function buildAuthPreHandler(db: AppDatabase) {
  return async function requireInstallationAuth(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      await reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'Authentication token is required.',
      });
      return;
    }

    const ownerId = resolveOwnerByToken(db, token);
    if (!ownerId) {
      await reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'Invalid or expired installation session token.',
      });
      return;
    }

    (request as FastifyRequest & { ownerId: string }).ownerId = ownerId;
  };
}

