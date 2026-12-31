import { createLogger } from "@/lib/logger";

const log = createLogger("turnstile");

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFY_TIMEOUT_MS = 5000;

export type TurnstileFailureReason =
  | "missing-token"
  | "http-error"
  | "rejected"
  | "network-error";

export interface TurnstileResult {
  ok: boolean;
  reason?: TurnstileFailureReason;
}

export function isTurnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

/**
 * Verifies a Cloudflare Turnstile token server-side.
 *
 * No-ops when `TURNSTILE_SECRET_KEY` is unset so local development, unit tests,
 * and deployments prior to configuring Turnstile keep working.
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return { ok: true };

  const cleaned = (token ?? "").trim();
  if (!cleaned) {
    return { ok: false, reason: "missing-token" };
  }

  const body = new URLSearchParams({ secret, response: cleaned });
  if (remoteIp && remoteIp !== "unidentified") {
    body.set("remoteip", remoteIp);
  }

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });

    if (!response.ok) {
      log.warn("verify.http_error", { status: response.status });
      return { ok: false, reason: "http-error" };
    }

    const data = (await response.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (data.success === true) {
      return { ok: true };
    }

    log.warn("verify.rejected", {
      codes: (data["error-codes"] ?? []).join(","),
    });
    return { ok: false, reason: "rejected" };
  } catch {
    log.warn("verify.network_error");
    return { ok: false, reason: "network-error" };
  }
}
