import type { Metadata } from "next";
import { PageLayout } from "@/components/page-layout";
import { PageHero } from "@/components/page-hero";
import { sitePhotos } from "@/lib/site-photos";
import { NewsletterConfirmContent } from "@/components/newsletter-confirm-content";

export const metadata: Metadata = {
  title: "Confirm Newsletter Subscription",
  description:
    "Confirm your email address to join the Friends of Nyina wa Jambo newsletter.",
  alternates: { canonical: "/newsletter/confirm" },
  robots: { index: false, follow: false },
};

interface ConfirmPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function NewsletterConfirmPage({
  searchParams,
}: ConfirmPageProps): Promise<React.JSX.Element> {
  const params = await searchParams;
  const rawToken = params.token;
  const token = Array.isArray(rawToken)
    ? (rawToken[0] ?? "")
    : (rawToken ?? "");

  return (
    <PageLayout>
      <PageHero
        photo={sitePhotos.pathToTheShrine}
        title="Confirm Your Subscription"
        subtitle="Newsletter verification"
        description="Complete your email verification to receive daily reflections and community updates."
      />
      <NewsletterConfirmContent token={token} />
    </PageLayout>
  );
}
