import { z } from "zod";

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Informe pelo menos 2 caracteres.").max(60, "Use no máximo 60 caracteres."),
  slug: z.string().trim().max(60, "Use no máximo 60 caracteres.").refine(
    (value) => value === "" || (value.length >= 2 && /^[a-z0-9-]+$/.test(value)),
    "Use pelo menos 2 caracteres: letras minúsculas, números e hífens.",
  ),
  sortOrder: z.number().int("Informe um número inteiro.").min(0, "A ordem mínima é 0.").max(1000, "A ordem máxima é 1000."),
  active: z.boolean(),
});

export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Informe pelo menos 2 caracteres.").max(120, "Use no máximo 120 caracteres."),
  subtitle: z.string().trim().min(3, "Informe pelo menos 3 caracteres.").max(180, "Use no máximo 180 caracteres."),
  description: z.string().trim().min(10, "Informe pelo menos 10 caracteres.").max(2000, "Use no máximo 2000 caracteres."),
  priceCents: z.number().int("Informe um valor válido.").min(100, "O preço mínimo é R$ 1,00.").max(100_000_000, "O preço máximo é R$ 1.000.000,00."),
  categoryId: z.string().trim().min(1, "Selecione uma categoria."),
  imageUrl: z.string().trim().min(1, "Envie uma imagem para continuar.").max(500, "A URL da imagem é muito longa."),
  badge: z.string().trim().max(40, "Use no máximo 40 caracteres."),
  stock: z.number().int("Informe uma quantidade inteira.").min(0, "O estoque não pode ser negativo.").max(100_000, "O limite é 100.000 unidades."),
  active: z.boolean(),
});

export const imageUploadSchema = z.file()
  .max(5 * 1024 * 1024, "A imagem deve ter no máximo 5 MB.")
  .mime(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/svg+xml", "image/avif", "image/gif"], "Selecione um arquivo de imagem válido.");
