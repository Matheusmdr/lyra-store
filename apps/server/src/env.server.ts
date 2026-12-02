import "varlock/auto-load";
export { ENV } from "./env";

const shippingFeeCents = Number(process.env.SHIPPING_FEE_CENTS ?? "1990");
if (!Number.isSafeInteger(shippingFeeCents) || shippingFeeCents < 0) {
  throw new Error("SHIPPING_FEE_CENTS precisa ser um inteiro em centavos maior ou igual a zero.");
}
export const SHIPPING_FEE_CENTS = shippingFeeCents;
