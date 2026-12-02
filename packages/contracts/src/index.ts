import { z } from "zod";

export const productSortValues = ["featured", "price_asc", "price_desc", "name_asc"] as const;
export const productSortSchema = z.enum(productSortValues);

export const productQuerySchema = z.object({
  category: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  sort: productSortSchema.default("featured"),
}).strict();

export const orderStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELED",
  "REFUNDED",
  "REFUND_PENDING",
]);

export const paymentStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELED",
  "REFUNDED",
  "REFUND_PENDING",
]);

export const fulfillmentStatusSchema = z.enum([
  "NOT_APPLICABLE",
  "UNFULFILLED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
]);

export const userRoleSchema = z.enum(["CUSTOMER", "ADMIN"]);

export const categoryDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  active: z.boolean(),
  sortOrder: z.number(),
  productCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const productDtoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  subtitle: z.string(),
  description: z.string(),
  priceCents: z.number().int().nonnegative(),
  categoryId: z.string(),
  category: z.string(),
  categorySlug: z.string().optional(),
  imageUrl: z.string(),
  badge: z.string().nullable(),
  specs: z.array(z.string()),
  stock: z.number().int().nonnegative(),
  requiresShipping: z.boolean(),
  active: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const orderItemDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productName: z.string(),
  productSlug: z.string(),
  productImageUrl: z.string(),
  unitPriceCents: z.number().int().nonnegative(),
  quantity: z.number().int().positive(),
  totalCents: z.number().int().nonnegative(),
  requiresShipping: z.boolean(),
});

export const orderDtoSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  userId: z.string().nullable(),
  customerName: z.string(),
  customerEmail: z.string(),
  customerDocument: z.string().nullable(),
  shippingAddress: z.string().nullable(),
  status: orderStatusSchema,
  paymentStatus: paymentStatusSchema,
  fulfillmentStatus: fulfillmentStatusSchema,
  trackingCode: z.string().nullable(),
  shippedAt: z.string().nullable(),
  deliveredAt: z.string().nullable(),
  currency: z.string(),
  subtotalCents: z.number().int().nonnegative(),
  shippingCents: z.number().int().nonnegative(),
  totalCents: z.number().int().nonnegative(),
  stripeSessionId: z.string().nullable(),
  stripeCheckoutUrl: z.string().nullable(),
  paidAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  items: z.array(orderItemDtoSchema),
});

export const cartItemDtoSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive(),
  lineTotalCents: z.number().int().nonnegative(),
  product: productDtoSchema,
});

export const cartDtoSchema = z.object({
  items: z.array(cartItemDtoSchema),
  subtotalCents: z.number().int().nonnegative(),
  totalQuantity: z.number().int().nonnegative(),
});

export const orderListSchema = z.object({ orders: z.array(orderDtoSchema) });
export const orderEnvelopeSchema = z.object({ order: orderDtoSchema });
export const checkoutResponseSchema = z.object({
  orderId: z.string(),
  orderNumber: z.string(),
  checkoutUrl: z.string().url(),
  stripeSessionId: z.string(),
  status: orderStatusSchema,
  paymentStatus: paymentStatusSchema,
  totalCents: z.number().int().nonnegative(),
});

export const adminUploadSchema = z.object({ url: z.string().url(), key: z.string() });
export const unknownResponseSchema = z.unknown();
export const adminProductListSchema = z.object({
  products: z.array(productDtoSchema),
  categories: z.array(categoryDtoSchema),
});
export const adminCategoryListSchema = z.object({ categories: z.array(categoryDtoSchema) });
export const shippingRateSchema = z.object({ shippingFeeCents: z.number().int().nonnegative() });

export type ProductQueryInput = z.infer<typeof productQuerySchema>;
export type ProductSortOption = z.infer<typeof productSortSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
export type FulfillmentStatus = z.infer<typeof fulfillmentStatusSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type CategoryDto = z.infer<typeof categoryDtoSchema>;
export type ProductDto = z.infer<typeof productDtoSchema>;
export type OrderItemDto = z.infer<typeof orderItemDtoSchema>;
export type OrderDto = z.infer<typeof orderDtoSchema>;
export type CartItemDto = z.infer<typeof cartItemDtoSchema>;
export type CartDto = z.infer<typeof cartDtoSchema>;
export type CheckoutResponseDto = z.infer<typeof checkoutResponseSchema>;
export type AdminProductList = z.infer<typeof adminProductListSchema>;
export type AdminCategoryList = z.infer<typeof adminCategoryListSchema>;
