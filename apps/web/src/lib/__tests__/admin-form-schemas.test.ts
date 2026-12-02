import { describe, expect, it } from "vitest";

import { categoryFormSchema, productFormSchema } from "../admin-form-schemas";

describe("admin form validation", () => {
  it("allows an omitted category slug and reports the 60-character name limit", () => {
    expect(categoryFormSchema.safeParse({ name: "Áudio", slug: "", sortOrder: 0, active: true }).success).toBe(true);

    const result = categoryFormSchema.safeParse({
      name: "c".repeat(61), slug: "", sortOrder: 0, active: true,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toContain("60 caracteres");
  });

  it("rejects malformed category slugs and out-of-range display order", () => {
    const result = categoryFormSchema.safeParse({
      name: "Áudio", slug: "Audio & Video", sortOrder: 1001, active: true,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(expect.arrayContaining(["slug", "sortOrder"]));
    }
  });

  it("validates product price, stock, required category and image", () => {
    const valid = {
      name: "Fone", subtitle: "Fone sem fio", description: "Descrição detalhada do fone.",
      priceCents: 2500, categoryId: "category_1", imageUrl: "https://cdn.test/fone.png",
      badge: "", stock: 3, active: true,
    };
    expect(productFormSchema.safeParse(valid).success).toBe(true);

    const result = productFormSchema.safeParse({ ...valid, priceCents: 50, categoryId: "", imageUrl: "", stock: -1 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
        expect.arrayContaining(["priceCents", "categoryId", "imageUrl", "stock"]),
      );
    }
  });
});
