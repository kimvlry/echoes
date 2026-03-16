import { createHmac, timingSafeEqual } from "crypto";

type SessionPayload = {
  userId: string;
  exp: number;
};

function sign(data: string, secret: string) {
  return createHmac("sha256", secret).update(data).digest("hex");
}

export function createSignedSession(
  userId: string,
  ttlMs: number,
  secret: string,
): string {
  const payload: SessionPayload = { userId, exp: Date.now() + ttlMs };
  const data = `${payload.userId}.${payload.exp}`;
  const sig = sign(data, secret);
  return `${data}.${sig}`;
}

export function verifySignedSession(
  token: string,
  secret: string,
): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [userId, expRaw, sig] = parts;
  const exp = Number(expRaw);
  if (!userId || !Number.isFinite(exp)) {
    return null;
  }
  if (exp <= Date.now()) {
    return null;
  }

  const data = `${userId}.${exp}`;
  const expected = sign(data, secret);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  return { userId, exp };
}
