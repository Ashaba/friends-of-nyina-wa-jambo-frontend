"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { confirmNewsletterSubscription } from "@/lib/form-actions";

interface NewsletterConfirmContentProps {
  token: string;
}

type ConfirmState =
  | { status: "loading" }
  | { status: "confirmed" }
  | { status: "error"; message: string };

export function NewsletterConfirmContent({
  token,
}: NewsletterConfirmContentProps): React.JSX.Element {
  const [state, setState] = useState<ConfirmState>(() =>
    token.trim()
      ? { status: "loading" }
      : {
          status: "error",
          message: "This confirmation link is missing a token or is invalid.",
        }
  );

  useEffect(() => {
    if (!token.trim()) return;
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname
      );
    }
    let active = true;

    confirmNewsletterSubscription(token)
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setState({ status: "confirmed" });
        } else {
          setState({
            status: "error",
            message:
              result.error ??
              "This confirmation link is invalid or has expired.",
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setState({
          status: "error",
          message:
            "We couldn't confirm your subscription just now. Please try again in a moment.",
        });
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-xl px-6">
        <div className="rounded-lg border border-border bg-card p-8 text-center md:p-10">
          {state.status === "loading" && (
            <div className="flex flex-col items-center">
              <Loader2 className="h-10 w-10 animate-spin text-accent" />
              <h2 className="mt-5 font-serif text-2xl text-foreground">
                Confirming your subscription&hellip;
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Please wait a moment while we verify your link.
              </p>
            </div>
          )}

          {state.status === "confirmed" && (
            <div className="flex flex-col items-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/15">
                <Check className="h-7 w-7 text-accent" />
              </div>
              <h2 className="mt-5 font-serif text-2xl text-foreground">
                Subscription Confirmed
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Thank you for confirming your email address. You are now
                subscribed to Friends of Nyina wa Jambo, and a welcome email is
                on its way.
              </p>
              <Button asChild className="mt-7">
                <Link href="/">Return Home</Link>
              </Button>
            </div>
          )}

          {state.status === "error" && (
            <div className="flex flex-col items-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="h-7 w-7 text-destructive" />
              </div>
              <h2 className="mt-5 font-serif text-2xl text-foreground">
                Unable to Confirm
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {state.message}
              </p>
              <Button asChild className="mt-7">
                <Link href="/newsletter">Sign Up Again</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
