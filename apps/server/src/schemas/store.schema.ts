import { z } from "zod";

export { productQuerySchema } from "@app/contracts";
export type { ProductQueryInput } from "@app/contracts";

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres").max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens")
    .optional(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  active: z.boolean().default(true),
}).strict();

export const updateCategorySchema = createCategorySchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Informe ao menos um campo para atualização",
);

export const createProductSchema = z.object({
  requiresShipping: z.literal(true, { error: "A loja aceita somente produtos físicos." }).optional(),
  name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens")
    .optional(),
  subtitle: z.string().trim().min(3, "Subtítulo obrigatório").max(180),
  description: z.string().trim().min(10, "Descrição deve ter pelo menos 10 caracteres").max(2000),
  priceCents: z.number().int().min(100, "Preço mínimo de R$ 1,00").max(100_000_000),
  categoryId: z.string().trim().min(1, "Categoria obrigatória"),
  imageUrl: z.string().trim().min(1, "URL da imagem obrigatória").max(500),
  badge: z.string().trim().max(40).nullable().optional(),
  specs: z.array(z.string().trim().min(1).max(100)).max(12).optional(),
  stock: z.number().int().min(0, "Estoque não pode ser negativo").max(100_000),
  active: z.boolean().default(true),
}).strict();

export const updateProductSchema = createProductSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Informe ao menos um campo para atualização",
);

export const updateOrderFulfillmentSchema = z.object({
  status: z.enum(["PROCESSING", "SHIPPED", "DELIVERED"]),
  trackingCode: z.string().trim().max(120).optional(),
}).strict().superRefine((input, context) => {
  if (input.trackingCode !== undefined && input.status !== "SHIPPED") {
    context.addIssue({ code: "custom", path: ["trackingCode"], message: "O código de rastreio só pode ser enviado ao marcar o pedido como enviado." });
  }
});

export const cartItemInputSchema = z.object({
  productId: z.string().trim().min(1, "Produto obrigatório"),
  quantity: z.number().int().min(1, "Quantidade mínima é 1").max(99, "Quantidade máxima é 99"),
}).strict();

export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(0, "Quantidade inválida").max(99, "Quantidade máxima é 99"),
}).strict();

export const cartMergeSchema = z.object({
  items: z.array(cartItemInputSchema).max(50),
}).strict();

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Nome completo obrigatório").max(120),
  customerEmail: z.email("E-mail inválido").max(180),
  customerDocument: z
    .string()
    .trim()
    .max(32)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  shippingAddress: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  items: z
    .array(cartItemInputSchema)
    .min(1, "O carrinho deve ter pelo menos um item")
    .max(50, "Limite de 50 itens por pedido"),
}).strict();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type CartItemInput = z.infer<typeof cartItemInputSchema>;
export type CartUpdateInput = z.infer<typeof cartUpdateSchema>;
export type CartMergeInput = z.infer<typeof cartMergeSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
