import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { verifyTurnstileToken } from "@/lib/turnstile";

describe("verifyTurnstileToken", () => {
  const originalSecret = process.env.TURNSTILE_SECRET_KEY;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.TURNSTILE_SECRET_KEY;
    } else {
      process.env.TURNSTILE_SECRET_KEY = originalSecret;
    }
  });

  it("succeeds without calling Cloudflare when TURNSTILE_SECRET_KEY is unset", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const result = await verifyTurnstileToken(undefined, "203.0.113.1");

    expect(result).toEqual({ ok: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects missing tokens when Turnstile is enabled", async () => {
    process.env.TURNSTILE_SECRET_KEY = "test-secret";
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const result = await verifyTurnstileToken("   ", "203.0.113.1");

    expect(result).toEqual({ ok: false, reason: "missing-token" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns ok when Cloudflare siteverify succeeds", async () => {
    process.env.TURNSTILE_SECRET_KEY = "test-secret";
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ success: true }), { status: 200 })
      );

    const result = await verifyTurnstileToken("valid-token", "203.0.113.1");

    expect(result).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("returns rejected when Cloudflare siteverify returns success=false", async () => {
    process.env.TURNSTILE_SECRET_KEY = "test-secret";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          "error-codes": ["invalid-input-response"],
        }),
        { status: 200 }
      )
    );

    const result = await verifyTurnstileToken("bad-token", "203.0.113.1");

    expect(result).toEqual({ ok: false, reason: "rejected" });
  });
});
