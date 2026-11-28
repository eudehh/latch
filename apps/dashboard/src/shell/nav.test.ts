import { describe, expect, it } from "vitest";

import { currentNavItem, isActive, NAV_GROUPS } from "./nav";

const item = (href: string) => NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === href);

describe("navigation", () => {
  it("finds the page for exact and nested paths", () => {
    expect(currentNavItem("/app/requests").name).toBe("Requests");
    expect(currentNavItem("/guardian/sign").name).toBe("Co-sign");
    expect(currentNavItem("/app/developers").name).toBe("Developers");
    expect(currentNavItem("/somewhere").name).toBe("Overview");
  });

  it("does not mark Overview or the guardian console active on their sub-pages", () => {
    const overview = item("/app");
    const guardian = item("/guardian");
    expect(overview && isActive(overview, "/app/requests")).toBe(false);
    expect(guardian && isActive(guardian, "/guardian/sign")).toBe(false);
    expect(guardian && isActive(guardian, "/guardian")).toBe(true);
  });
});
