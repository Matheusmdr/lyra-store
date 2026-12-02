import type { Request, Response } from "express";

import { HttpError } from "../app";
import type { StorageGateway } from "../lib/s3";
import {
  cartItemInputSchema,
  cartMergeSchema,
  cartUpdateSchema,
  checkoutSchema,
  createCategorySchema,
  createProductSchema,
  productQuerySchema,
  updateCategorySchema,
  updateOrderFulfillmentSchema,
  updateProductSchema,
} from "../schemas/store.schema";
import type { createCartService } from "../services/cart.service";
import type { createCategoryService } from "../services/category.service";
import type { createCheckoutService } from "../services/checkout.service";
import type { createProductService } from "../services/product.service";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "image/avif",
  "image/gif",
]);

function getRequiredParam(req: Request, key: string): string {
  const value = req.params[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new HttpError(400, `Parâmetro "${key}" inválido.`);
  }
  return value;
}

function readCookie(req: Request, name: string): string | undefined {
  const cookies = req.headers.cookie?.split(";") ?? [];
  const match = cookies.find((cookie) => cookie.trim().startsWith(`${name}=`));
  if (!match) return undefined;
  try {
    return decodeURIComponent(match.trim().slice(name.length + 1));
  } catch {
    return undefined;
  }
}

export function createStoreController(deps: {
  productService: ReturnType<typeof createProductService>;
  categoryService: ReturnType<typeof createCategoryService>;
  cartService: ReturnType<typeof createCartService>;
  checkoutService: ReturnType<typeof createCheckoutService>;
  storage?: StorageGateway;
  digitalAssets?: StorageGateway;
}) {
  const { productService, categoryService, cartService, checkoutService, storage, digitalAssets } = deps;

  return {
    async listProducts(req: Request, res: Response) {
      const query = productQuerySchema.parse(req.query);
      const data = await productService.listStoreCatalog(query);
      res.status(200).json(data);
    },

    async getProductBySlug(req: Request, res: Response) {
      const slug = getRequiredParam(req, "slug");
      const product = await productService.getStoreProductBySlug(slug);
      res.status(200).json({ product });
    },

    async getShippingRate(_req: Request, res: Response) {
      res.status(200).json(checkoutService.getShippingRate());
    },

    async getCart(_req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const cart = await cartService.getCart(user.id);
      res.status(200).json(cart);
    },

    async addCartItem(req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const input = cartItemInputSchema.parse(req.body);
      const cart = await cartService.addItem(user.id, input);
      res.status(200).json(cart);
    },

    async updateCartItem(req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const productId = getRequiredParam(req, "productId");
      const input = cartUpdateSchema.parse(req.body);
      const cart = await cartService.updateItemQuantity(user.id, productId, input.quantity);
      res.status(200).json(cart);
    },

    async removeCartItem(req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const productId = getRequiredParam(req, "productId");
      const cart = await cartService.removeItem(user.id, productId);
      res.status(200).json(cart);
    },

    async clearCart(_req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const cart = await cartService.clearCart(user.id);
      res.status(200).json(cart);
    },

    async mergeCart(req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const input = cartMergeSchema.parse(req.body);
      const cart = await cartService.mergeCart(user.id, input);
      res.status(200).json(cart);
    },

    async createCheckout(req: Request, res: Response) {
      const input = checkoutSchema.parse(req.body);
      const result = await checkoutService.createCheckout(input, res.locals.session?.user ?? null);
      const { guestAccessToken, ...response } = result;
      if (guestAccessToken) {
        res.cookie(`lyra_order_access_${response.orderId}`, guestAccessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: `/api/payments/${response.orderId}`,
          maxAge: 30 * 24 * 60 * 60 * 1000,
        });
      }
      res.status(201).json(response);
    },

    async getPaymentStatus(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      const order = await checkoutService.getPaymentOrOrder(id, {
        sessionUser: res.locals.session?.user ?? null,
        guestAccessToken: readCookie(req, `lyra_order_access_${id}`),
        requireOwnerIfAuthenticated: false,
      });
      res.status(200).json({ order });
    },

    async downloadDigitalAsset(req: Request, res: Response) {
      if (!digitalAssets) throw new HttpError(503, "Armazenamento privado indisponível.");
      const id = getRequiredParam(req, "id");
      const productId = getRequiredParam(req, "productId");
      const order = await checkoutService.getPaymentOrOrder(id, {
        sessionUser: res.locals.session?.user ?? null,
        guestAccessToken: readCookie(req, `lyra_order_access_${id}`),
        requireOwnerIfAuthenticated: false,
      });
      if (order.status !== "PAID" || order.paymentStatus !== "PAID") {
        throw new HttpError(409, "O download será liberado após a confirmação do pagamento.");
      }
      if (!order.items.some((item) => item.productId === productId && !item.requiresShipping)) {
        throw new HttpError(404, "Arquivo não pertence a este pedido.");
      }
      const key = await productService.findDigitalAssetKey(productId);
      if (!key) throw new HttpError(404, "Arquivo digital ainda não foi disponibilizado.");
      const file = await digitalAssets.downloadDigitalAsset(key);
      res.setHeader("Content-Type", key.endsWith(".pdf") ? "application/pdf" : "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.status(200).send(file.body);
    },

    async listOrders(_req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) {
        throw new HttpError(401, "Autenticação necessária.");
      }
      const orders = await checkoutService.listUserOrders(user.id);
      res.status(200).json({ orders });
    },

    async cancelOrder(req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) throw new HttpError(401, "Autenticação necessária.");
      const order = await checkoutService.cancelUserOrder(getRequiredParam(req, "id"), user.id);
      res.status(200).json({ order });
    },

    async refundOrder(req: Request, res: Response) {
      const user = res.locals.session?.user;
      if (!user) throw new HttpError(401, "Autenticação necessária.");
      const order = await checkoutService.refundUserOrder(getRequiredParam(req, "id"), user.id);
      res.status(200).json({ order });
    },

    async getOrderById(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      const order = await checkoutService.getPaymentOrOrder(id, {
        sessionUser: res.locals.session?.user ?? null,
        requireOwnerIfAuthenticated: true,
      });
      res.status(200).json({ order });
    },

    async stripeWebhook(req: Request, res: Response) {
      if (!Buffer.isBuffer(req.rawBody)) {
        throw new HttpError(400, "Corpo original da requisição indisponível.");
      }
      const signature = req.headers["stripe-signature"];
      const normalizedSignature = Array.isArray(signature) ? signature[0] : signature;
      const result = await checkoutService.handleStripeWebhook(
        req.rawBody,
        normalizedSignature,
      );
      res.status(200).json(result);
    },

    async listAdminProducts(req: Request, res: Response) {
      const query = productQuerySchema.parse(req.query);
      const data = await productService.listAdminProducts(query);
      res.status(200).json(data);
    },

    async createAdminProduct(req: Request, res: Response) {
      const input = createProductSchema.parse(req.body);
      const product = await productService.createProduct(input);
      res.status(201).json({ product });
    },

    async updateAdminProduct(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      const input = updateProductSchema.parse(req.body);
      const product = await productService.updateProduct(id, input);
      res.status(200).json({ product });
    },

    async deleteAdminProduct(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      await productService.deleteProduct(id);
      res.status(200).json({ deleted: true });
    },

    async listAdminOrders(_req: Request, res: Response) {
      const orders = await checkoutService.listAdminOrders();
      res.status(200).json({ orders });
    },

    async updateAdminOrderFulfillment(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      const input = updateOrderFulfillmentSchema.parse(req.body);
      const order = await checkoutService.updateAdminOrderFulfillment(id, input);
      res.status(200).json({ order });
    },

    async listPublicCategories(_req: Request, res: Response) {
      const categories = await categoryService.listPublicCategories();
      res.status(200).json({ categories });
    },

    async listAdminCategories(_req: Request, res: Response) {
      const categories = await categoryService.listAdminCategories();
      res.status(200).json({ categories });
    },

    async createAdminCategory(req: Request, res: Response) {
      const input = createCategorySchema.parse(req.body);
      const category = await categoryService.createCategory(input);
      res.status(201).json({ category });
    },

    async updateAdminCategory(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      const input = updateCategorySchema.parse(req.body);
      const category = await categoryService.updateCategory(id, input);
      res.status(200).json({ category });
    },

    async deleteAdminCategory(req: Request, res: Response) {
      const id = getRequiredParam(req, "id");
      await categoryService.deleteCategory(id);
      res.status(200).json({ deleted: true });
    },

    async uploadAdminImage(req: Request, res: Response) {
      if (!storage) {
        throw new HttpError(503, "Serviço de armazenamento S3 não configurado.");
      }

      const file = req.file;
      if (!file) {
        throw new HttpError(400, "Nenhum arquivo de imagem enviado.");
      }

      if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
        throw new HttpError(
          400,
          "Formato de imagem não suportado. Use PNG, JPG, WebP, AVIF ou SVG.",
        );
      }

      const result = await storage.uploadProductImage({
        body: file.buffer,
        contentType: file.mimetype,
        originalName: file.originalname,
      });

      res.status(201).json(result);
    },

  };
}
