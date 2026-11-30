import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "delu_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSecretKey(): string {
  return (
    process.env.ADMIN_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "delulogic_default_admin_secret_key_2026"
  );
}

export function createSessionToken(): string {
  const timestamp = Date.now().toString();
  const secret = getSecretKey();
  const signature = crypto
    .createHmac("sha256", secret)
    .update(timestamp)
    .digest("hex");
  return `${timestamp}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [timestampStr, signature] = parts;
  const timestamp = Number.parseInt(timestampStr, 10);
  if (Number.isNaN(timestamp)) return false;

  // Check expiration (30 days)
  const now = Date.now();
  if (now - timestamp > SESSION_MAX_AGE_SECONDS * 1000) {
    return false;
  }

  const secret = getSecretKey();
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(timestampStr)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature, "hex"),
      Buffer.from(expectedSignature, "hex")
    );
  } catch {
    return false;
  }
}

export function verifyAdminPassword(password: string): boolean {
  const configuredPassword = process.env.ADMIN_PASSWORD || "delulogic2025";
  if (!password) return false;
  return password.trim() === configuredPassword.trim();
}

export async function isUserAdminAuthenticated(request?: Request): Promise<boolean> {
  // 1. Check Authorization or x-admin-token header
  if (request) {
    const authHeader = request.headers.get("x-admin-token");
    if (authHeader && verifySessionToken(authHeader)) {
      return true;
    }

    const cookieHeader = request.headers.get("cookie");
    if (cookieHeader) {
      const match = cookieHeader.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
      if (match && verifySessionToken(decodeURIComponent(match[1]))) {
        return true;
      }
    }
  }

  // 2. Check Next.js cookies API
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(COOKIE_NAME);
    if (sessionCookie?.value && verifySessionToken(sessionCookie.value)) {
      return true;
    }
  } catch {
    // If running in a context where cookies() is not available, fail gracefully
  }

  return false;
}

export { COOKIE_NAME, SESSION_MAX_AGE_SECONDS };
