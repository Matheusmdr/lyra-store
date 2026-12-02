import { Router } from "express";
import multer from "multer";

import { createStoreController } from "../controllers/store.controller";
import type { StorageGateway } from "../lib/s3";
import type { StripeGateway } from "../lib/stripe";
import { createAuthMiddlewares, type SessionResolver } from "../middlewares/auth.middleware";
import type { StoreRepository } from "../repositories/store.repository";
import { createCartService } from "../services/cart.service";
import { createCategoryService } from "../services/category.service";
import { createCheckoutService } from "../services/checkout.service";
import { createProductService } from "../services/product.service";

export type StoreRouterDependencies = {
  repo: StoreRepository;
  stripe: StripeGateway;
  storage?: StorageGateway;
  digitalAssets?: StorageGateway;
  resolveSession: SessionResolver;
  webAppUrl: string;
  shippingFeeCents?: number;
};

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

export function createStoreRouter(deps: StoreRouterDependencies) {
  const router = Router();
  const { attachOptionalSession, requireAuth, requireAdmin } = createAuthMiddlewares(
    deps.resolveSession,
  );

  const productService = createProductService(deps.repo);
  const categoryService = createCategoryService(deps.repo);
  const cartService = createCartService(deps.repo);
  const checkoutService = createCheckoutService({
    repo: deps.repo,
    stripe: deps.stripe,
    webAppUrl: deps.webAppUrl,
    shippingFeeCents: deps.shippingFeeCents ?? 0,
  });

  const controller = createStoreController({
    productService,
    categoryService,
    cartService,
    checkoutService,
    storage: deps.storage,
    digitalAssets: deps.digitalAssets,
  });

  router.get("/products", controller.listProducts);
  router.get("/products/:slug", controller.getProductBySlug);
  router.get("/categories", controller.listPublicCategories);
  router.get("/shipping", controller.getShippingRate);

  router.get("/cart", requireAuth, controller.getCart);
  router.post("/cart/items", requireAuth, controller.addCartItem);
  router.patch("/cart/items/:productId", requireAuth, controller.updateCartItem);
  router.delete("/cart/items/:productId", requireAuth, controller.removeCartItem);
  router.delete("/cart", requireAuth, controller.clearCart);
  router.post("/cart/merge", requireAuth, controller.mergeCart);

  router.post("/checkout", attachOptionalSession, controller.createCheckout);
  router.get("/payments/:id", attachOptionalSession, controller.getPaymentStatus);
  router.get("/payments/:id/download/:productId", attachOptionalSession, controller.downloadDigitalAsset);
  router.get("/orders", requireAuth, controller.listOrders);
  router.get("/orders/:id", requireAuth, controller.getOrderById);
  router.post("/orders/:id/cancel", requireAuth, controller.cancelOrder);
  router.post("/orders/:id/refund", requireAuth, controller.refundOrder);

  router.post("/webhooks/stripe", controller.stripeWebhook);

  router.get("/admin/products", requireAdmin, controller.listAdminProducts);
  router.post("/admin/products", requireAdmin, controller.createAdminProduct);
  router.patch("/admin/products/:id", requireAdmin, controller.updateAdminProduct);
  router.delete("/admin/products/:id", requireAdmin, controller.deleteAdminProduct);
  router.get("/admin/categories", requireAdmin, controller.listAdminCategories);
  router.post("/admin/categories", requireAdmin, controller.createAdminCategory);
  router.patch("/admin/categories/:id", requireAdmin, controller.updateAdminCategory);
  router.delete("/admin/categories/:id", requireAdmin, controller.deleteAdminCategory);
  router.post(
    "/admin/upload",
    requireAdmin,
    uploadMiddleware.single("file"),
    controller.uploadAdminImage,
  );
  router.get("/admin/orders", requireAdmin, controller.listAdminOrders);
  router.patch("/admin/orders/:id/fulfillment", requireAdmin, controller.updateAdminOrderFulfillment);

  return router;
}
