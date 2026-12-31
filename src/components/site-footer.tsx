import Link from "next/link";
import { Mail, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import { SiteLogo } from "@/components/site-logo";
import { contactEmail } from "@/lib/site";

type ContactKind = "email" | "phone" | "whatsapp";

const contactIcons: Record<ContactKind, LucideIcon> = {
  email: Mail,
  phone: Phone,
  whatsapp: MessageCircle,
};

const contactLinks: ReadonlyArray<{
  label: string;
  href: string;
  kind: ContactKind;
}> = [
  {
    label: contactEmail,
    href: `mailto:${contactEmail}`,
    kind: "email",
  },
  {
    label: "+256 782 605 693",
    href: "tel:+256782605693",
    kind: "phone",
  },
  {
    label: "+256 701 605 693",
    href: "tel:+256701605693",
    kind: "phone",
  },
  {
    label: "+256 772 014 191 (WhatsApp)",
    href: "https://wa.me/256772014191",
    kind: "whatsapp",
  },
];

const footerLinks = [
  {
    title: "Discover",
    links: [
      { name: "Message of Our Lady of Kibeho", href: "/messages" },
      { name: "Daily Reflection", href: "/#daily" },
      { name: "About the Apparitions", href: "/messages#about" },
    ],
  },
  {
    title: "Prayer Life",
    links: [
      { name: "Prayers", href: "/prayers" },
      { name: "Novenas", href: "/novenas" },
      { name: "Prayer Requests", href: "/prayer-requests" },
    ],
  },
  {
    title: "Community",
    links: [
      { name: "Events", href: "/events" },
      { name: "Videos & Testimonies", href: "/videos" },
      { name: "Photo Gallery", href: "/gallery" },
      { name: "Newsletter", href: "/newsletter" },
    ],
  },
];

export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="border-t border-border bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center gap-2">
              <SiteLogo />
              <div className="flex flex-col">
                <span className="font-serif text-xl font-bold">
                  Nyina wa Jambo
                </span>
                <span className="text-xs text-primary-foreground/50">
                  Friends of the Mother of the Word
                </span>
              </div>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/70">
              An organization helping people everywhere learn about Our Lady of
              Kibeho, Mother of the Word, and her Message of hope, repentance,
              and peace.
            </p>
          </div>

          {/* Links */}
          {footerLinks.map((section) => (
            <div key={section.title}>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">
                {section.title}
              </h3>
              <ul className="flex flex-col gap-3">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-sm text-primary-foreground/90 transition-colors hover:text-primary-foreground"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">
              Contact
            </h3>
            <ul className="flex flex-col gap-3">
              {contactLinks.map((contact) => {
                const Icon = contactIcons[contact.kind];
                return (
                  <li key={contact.href}>
                    <a
                      href={contact.href}
                      target={
                        contact.kind === "whatsapp" ? "_blank" : undefined
                      }
                      rel={
                        contact.kind === "whatsapp"
                          ? "noopener noreferrer"
                          : undefined
                      }
                      className="inline-flex items-center gap-2 text-sm text-primary-foreground/90 transition-colors hover:text-primary-foreground"
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span
                        className={
                          contact.kind === "email" ? "break-all" : undefined
                        }
                      >
                        {contact.label}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-primary-foreground/20 pt-8 md:flex-row">
          <p className="text-sm text-primary-foreground/60">
            Friends of Nyina wa Jambo. All rights reserved. Pray for us.
          </p>
          <p className="text-sm italic text-primary-foreground/60">
            &ldquo;My children, pray, pray, pray.&rdquo; - Our Lady of Kibeho
          </p>
        </div>
      </div>
    </footer>
  );
}
