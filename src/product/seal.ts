import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { env } from "../server/env.ts";

// Seals names, phones and birth dates before they reach the database file, so a stolen copy of it shows none.
// The key comes from RECORDS_KEY, or from AUTH_SECRET when that is not set. Losing it loses the names.
const keys = new Map<string, Buffer>();
function keyFor(workspaceId: string) {
  const secret = env.named("RECORDS_KEY") ?? env.authSecret, at = `${secret}|${workspaceId}`;
  let k = keys.get(at);
  if (!k) { if (keys.size > 500) keys.clear(); keys.set(at, k = Buffer.from(hkdfSync("sha256", secret, workspaceId, "funderpack records", 32))); }
  return k;
}
export function sealBytes(workspaceId: string, plain: Buffer): Buffer {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", keyFor(workspaceId), iv);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
export function openBytes(workspaceId: string, sealed: Buffer): Buffer {
  const d = createDecipheriv("aes-256-gcm", keyFor(workspaceId), sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([d.update(sealed.subarray(28)), d.final()]);
}
export const seal = (workspaceId: string, value: unknown) => sealBytes(workspaceId, Buffer.from(JSON.stringify(value))).toString("base64");
export const open = <T>(workspaceId: string, sealed: string) => JSON.parse(openBytes(workspaceId, Buffer.from(sealed, "base64")).toString()) as T;
