"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { SiteLogo } from "@/components/site-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Message", href: "/messages" },
  { name: "Prayers", href: "/prayers" },
  { name: "Novenas", href: "/novenas" },
  { name: "Events", href: "/events" },
  { name: "Videos", href: "/videos" },
  { name: "Gallery", href: "/gallery" },
  { name: "Prayer Requests", href: "/prayer-requests" },
];

function isActiveRoute(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader(): React.JSX.Element {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const isNewsletter = isActiveRoute(pathname, "/newsletter");

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <SiteLogo />
          <div className="flex flex-col">
            <span className="font-serif text-xl font-bold leading-tight text-primary">
              Nyina wa Jambo
            </span>
            <span className="hidden text-xs leading-tight text-muted-foreground sm:block">
              Friends of the Mother of the Word
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden lg:flex lg:items-center lg:gap-x-5 xl:gap-x-8">
          {navigation.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap text-sm transition-colors hover:text-primary",
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-foreground/80"
                )}
              >
                {item.name}
              </Link>
            );
          })}
          <Button
            asChild
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Link
              href="/newsletter"
              aria-current={isNewsletter ? "page" : undefined}
            >
              Subscribe
            </Link>
          </Button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="p-2 text-foreground/70 hover:text-foreground lg:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="border-t border-border bg-background lg:hidden">
          <div className="flex flex-col gap-3 px-6 py-4">
            {navigation.map((item) => {
              const active = isActiveRoute(pathname, item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "py-2 text-base transition-colors hover:text-primary",
                    active
                      ? "font-semibold text-primary"
                      : "font-medium text-foreground/80"
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              );
            })}
            <Button
              asChild
              className="mt-2 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Link
                href="/newsletter"
                aria-current={isNewsletter ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                Subscribe to Newsletter
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
