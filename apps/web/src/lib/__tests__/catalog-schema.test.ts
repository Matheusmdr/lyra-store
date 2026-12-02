import { describe, expect, it } from "vitest";

import { parseProductSort } from "@/lib/catalog-schema";

describe("parseProductSort", () => {
  it.each(["featured", "price_asc", "price_desc", "name_asc"] as const)(
    "accepts %s",
    (sort) => {
      expect(parseProductSort(sort)).toBe(sort);
    },
  );

  it.each([undefined, null, "unknown", ["price_asc"]])(
    "defaults invalid values to featured",
    (sort) => {
      expect(parseProductSort(sort)).toBe("featured");
    },
  );
});
