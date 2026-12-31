import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./site-footer";

describe("SiteFooter", () => {
  it("renders email, phone, and WhatsApp contact links", () => {
    render(<SiteFooter />);

    const emailLink = screen.getByRole("link", {
      name: /info@friendsofnyinawajambo\.org/i,
    });
    expect(emailLink.getAttribute("href")).toBe(
      "mailto:info@friendsofnyinawajambo.org"
    );
    expect(emailLink.getAttribute("target")).toBeNull();

    const phoneLink = screen.getByRole("link", {
      name: /\+256 782 605 693/i,
    });
    expect(phoneLink.getAttribute("href")).toBe("tel:+256782605693");

    const secondPhoneLink = screen.getByRole("link", {
      name: /\+256 701 605 693/i,
    });
    expect(secondPhoneLink.getAttribute("href")).toBe("tel:+256701605693");

    const whatsappLink = screen.getByRole("link", {
      name: /\+256 772 014 191 \(WhatsApp\)/i,
    });
    expect(whatsappLink.getAttribute("href")).toBe(
      "https://wa.me/256772014191"
    );
    expect(whatsappLink.getAttribute("target")).toBe("_blank");
    expect(whatsappLink.getAttribute("rel")).toBe("noopener noreferrer");
  });
});
