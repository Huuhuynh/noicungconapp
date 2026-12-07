import { createHash, randomBytes } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import pg, { type PoolClient } from 'pg';
import { pool } from './db.js';
import { env } from './env.js';

const secret = new TextEncoder().encode(env.JWT_SECRET);
const accessTtlSeconds = 15 * 60;
const refreshTtlMs = 30 * 24 * 60 * 60 * 1000;

export type PublicUser = {
  id: string;
  email: string | null;
  phone: string | null;
  display_name: string;
};

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function signAccessToken(userId: string) {
  const accessToken = await new SignJWT({ typ: 'access' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${accessTtlSeconds}s`)
    .sign(secret);

  return { accessToken, expiresIn: accessTtlSeconds };
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, secret);
  if (payload.typ !== 'access' || !payload.sub) {
    throw new Error('invalid access token');
  }
  return payload.sub;
}

async function insertRefreshToken(db: pg.Pool | PoolClient, userId: string) {
  const refreshToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + refreshTtlMs);
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, hashToken(refreshToken), expiresAt],
  );
  return refreshToken;
}

export async function issueTokens(user: PublicUser) {
  const { accessToken, expiresIn } = await signAccessToken(user.id);
  const refreshToken = await insertRefreshToken(pool, user.id);
  return {
    user,
    tokens: {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: expiresIn,
    },
  };
}

export async function rotateRefreshToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{
      id: string;
      user_id: string;
      expires_at: Date;
      revoked_at: Date | null;
    }>(
      `SELECT id, user_id, expires_at, revoked_at
       FROM refresh_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash],
    );
    const row = rows[0];
    if (!row || row.revoked_at || row.expires_at.getTime() <= Date.now()) {
      await client.query('ROLLBACK');
      return null;
    }
    await client.query(
      `UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1`,
      [row.id],
    );
    const userResult = await client.query<PublicUser>(
      `SELECT id, email, phone, display_name FROM users WHERE id = $1`,
      [row.user_id],
    );
    const user = userResult.rows[0];
    if (!user) {
      await client.query('ROLLBACK');
      return null;
    }
    const { accessToken, expiresIn } = await signAccessToken(user.id);
    const refreshToken = await insertRefreshToken(client, user.id);
    await client.query('COMMIT');
    return {
      user,
      tokens: {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: expiresIn,
      },
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function revokeRefreshToken(rawToken: string) {
  await pool.query(
    `UPDATE refresh_tokens
     SET revoked_at = now()
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [hashToken(rawToken)],
  );
}
