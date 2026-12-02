"use client";

import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { Separator } from "@app/ui/components/separator";
import { cn } from "@app/ui/lib/utils";
import { useForm } from "@tanstack/react-form";
import {
  ArrowLeftIcon,
  CreditCardIcon,
  Loader2Icon,
  LockIcon,
  ShoppingBagIcon,
  XCircleIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { apiFetch, ApiError } from "@/lib/api-client";
import { checkoutResponseSchema } from "@app/contracts";
import { useCart } from "@/lib/cart-store";
import { getErrorMessage } from "@/lib/errors";
import { formatCents } from "@/lib/format";

const checkoutFormSchema = z.object({
  customerName: z.string().trim().min(2, "Nome completo obrigatório").max(120),
  customerEmail: z.string().email("E-mail inválido").max(180),
  customerDocument: z.string().trim().max(32),
  postalCode: z.string().trim().regex(/^\d{5}-?\d{3}$/, "Informe um CEP válido com 8 dígitos."),
  street: z.string().trim().min(2, "Informe a rua").max(120),
  addressNumber: z.string().trim().min(1, "Informe o número").max(20),
  complement: z.string().trim().max(80),
  neighborhood: z.string().trim().min(2, "Informe o bairro").max(80),
  city: z.string().trim().min(2, "Informe a cidade").max(80),
  state: z.string().trim().min(2, "Informe o estado").max(40),
});

const viaCepResponseSchema = z.object({
  cep: z.string(),
  logradouro: z.string(),
  bairro: z.string(),
  localidade: z.string(),
  uf: z.string(),
  erro: z.boolean().optional(),
});

export default function CheckoutPage({
  initialShippingFeeCents,
  initialError,
}: {
  initialShippingFeeCents: number | null;
  initialError: string | null;
}) {
  const router = useRouter();
  const { cart, clearCart } = useCart();
  const { data: session } = authClient.useSession();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(initialError);
  const shippingFeeCents = initialShippingFeeCents;
  const [postalCodeLookup, setPostalCodeLookup] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [isLookingUpPostalCode, setIsLookingUpPostalCode] = useState(false);
  const postalCodeRequest = useRef<AbortController | null>(null);
  const hasPhysicalItems = cart.items.length > 0;
  const chargedShippingCents = hasPhysicalItems ? (shippingFeeCents ?? 0) : 0;

  useEffect(() => () => postalCodeRequest.current?.abort(), []);

  async function lookupPostalCode(value: string) {
    const digits = value.replace(/\D/g, "");
    if (digits.length !== 8) {
      setPostalCodeLookup({ kind: "error", message: "Digite um CEP com 8 números para buscar o endereço." });
      return;
    }

    postalCodeRequest.current?.abort();
    const controller = new AbortController();
    postalCodeRequest.current = controller;
    setIsLookingUpPostalCode(true);
    setPostalCodeLookup(null);

    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal });
      if (!response.ok) throw new Error("Falha ao consultar o CEP.");
      const parsed = viaCepResponseSchema.safeParse(await response.json());
      if (!parsed.success || parsed.data.erro) {
        setPostalCodeLookup({ kind: "error", message: "CEP não encontrado. Você pode preencher o endereço manualmente." });
        return;
      }

      form.setFieldValue("street", parsed.data.logradouro);
      form.setFieldValue("neighborhood", parsed.data.bairro);
      form.setFieldValue("city", parsed.data.localidade);
      form.setFieldValue("state", parsed.data.uf);
      setPostalCodeLookup({ kind: "success", message: "Endereço localizado. Confira os dados e informe o número." });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setPostalCodeLookup({ kind: "error", message: "Não foi possível consultar o CEP. Preencha o endereço manualmente." });
    } finally {
      if (!controller.signal.aborted) setIsLookingUpPostalCode(false);
    }
  }

  const form = useForm({
    defaultValues: {
      customerName: session?.user?.name ?? "",
      customerEmail: session?.user?.email ?? "",
      customerDocument: "",
      postalCode: "",
      street: "",
      addressNumber: "",
      complement: "",
      neighborhood: "",
      city: "",
      state: "",
    },
    onSubmit: async ({ value }) => {
      if (cart.items.length === 0) {
        toast.error("Seu carrinho está vazio.");
        return;
      }
      if (hasPhysicalItems && [value.postalCode, value.street, value.addressNumber, value.neighborhood, value.city, value.state].some((part) => !part.trim())) {
        setCheckoutError("Preencha o endereço completo para entrega.");
        return;
      }
      if (hasPhysicalItems && shippingFeeCents === null) {
        setCheckoutError("Ainda não foi possível carregar o frete. Tente novamente em instantes.");
        return;
      }

      setIsRedirecting(true);
      setCheckoutError(null);

      try {
        const response = await apiFetch("/api/checkout", checkoutResponseSchema, {
          method: "POST",
          body: JSON.stringify({
            customerName: value.customerName,
            customerEmail: value.customerEmail,
            customerDocument: value.customerDocument || undefined,
            shippingAddress: [
              `${value.street}, ${value.addressNumber}`,
              value.complement,
              value.neighborhood,
              `${value.city} - ${value.state}`,
              `CEP ${value.postalCode}`,
            ].filter(Boolean).join(", ").slice(0, 300),
            items: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          }),
        });

        await clearCart();
        window.location.href = response.checkoutUrl;
      } catch (error) {
        setIsRedirecting(false);
        const message =
          error instanceof ApiError
            ? error.message
            : "Erro ao criar sessão de checkout. Tente novamente.";
        setCheckoutError(message);
        toast.error(message);
      }
    },
    validators: {
      onSubmit: checkoutFormSchema,
    },
  });

  if (cart.items.length === 0 && !isRedirecting) {
    return (
      <div className="mx-auto max-w-lg pt-12 text-center">
        <div className="glass-strong flex flex-col items-center gap-4 rounded-3xl p-10">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-white/85 text-slate-400">
            <ShoppingBagIcon className="size-6" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Carrinho vazio</h1>
          <p className="text-sm text-slate-600">
            Adicione produtos ao carrinho antes de prosseguir para o checkout.
          </p>
          <Link href="/">
            <Button variant="outline" className="rounded-xl">
              <ArrowLeftIcon className="size-4" />
              Voltar à vitrine
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl pt-6">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeftIcon className="size-3.5" />
          Voltar à vitrine
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Finalizar Compra
        </h1>
      </div>

      {checkoutError && (
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200/80 bg-red-500/10 p-4 text-red-950 ring-1 ring-red-500/10">
          <XCircleIcon className="mt-0.5 size-5 shrink-0 text-red-600" />
          <div>
            <p className="text-sm font-semibold">Não foi possível iniciar o pagamento</p>
            <p className="mt-1 text-xs leading-5 text-red-800">{checkoutError}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">

        <div className="glass-strong rounded-3xl p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CreditCardIcon className="size-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Dados do comprador</h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void form.handleSubmit();
            }}
            className="space-y-4"
          >
            <form.Field name="customerName">
              {(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">
                    Nome completo *
                  </Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    placeholder="Mariana Costa"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {field.state.meta.errors.map((error, i) => (
                    <p key={i} className="text-xs text-red-600">
                      {getErrorMessage(error)}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>

            <form.Field name="customerEmail">
              {(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">
                    E-mail *
                  </Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="email"
                    placeholder="voce@exemplo.com"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {field.state.meta.errors.map((error, i) => (
                    <p key={i} className="text-xs text-red-600">
                      {getErrorMessage(error)}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <form.Field name="customerDocument">
                {(field) => (
                  <div className="space-y-1.5">
                    <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">
                      CPF / Documento
                    </Label>
                    <Input
                      id={field.name}
                      name={field.name}
                      placeholder="Opcional"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </div>
                )}
              </form.Field>

            </div>

            {hasPhysicalItems && (
              <section className="space-y-4 rounded-2xl border border-slate-200 bg-white/50 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Endereço de entrega</h3>
                  <p className="mt-1 text-xs text-slate-500">Frete ilustrativo fixo; o valor não muda conforme o CEP.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {([
                    ["postalCode", "CEP *", "00000-000"],
                    ["street", "Rua / Avenida *", "Rua das Flores"],
                    ["addressNumber", "Número *", "123"],
                    ["complement", "Complemento", "Apto, bloco (opcional)"],
                    ["neighborhood", "Bairro *", "Centro"],
                    ["city", "Cidade *", "São Paulo"],
                    ["state", "Estado *", "SP"],
                  ] as const).map(([name, label, placeholder]) => (
                    <form.Field key={name} name={name}>
                      {(field) => (
                        <div className="space-y-1.5">
                          <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">{label}</Label>
                          <Input
                            id={field.name}
                            name={field.name}
                            placeholder={placeholder}
                            value={field.state.value}
                            inputMode={name === "postalCode" ? "numeric" : undefined}
                            maxLength={name === "postalCode" ? 9 : undefined}
                            aria-invalid={field.state.meta.errors.length > 0}
                            onBlur={(event) => {
                              field.handleBlur();
                              if (name === "postalCode") void lookupPostalCode(event.currentTarget.value);
                            }}
                            onChange={(event) => {
                              const value = name === "postalCode"
                                ? event.target.value.replace(/\D/g, "").slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2")
                                : event.target.value;
                              field.handleChange(value);
                              if (name === "postalCode") setPostalCodeLookup(null);
                            }}
                          />
                          {field.state.meta.errors.map((error, index) => (
                            <p key={index} className="text-xs text-red-600" role="alert">
                              {getErrorMessage(error)}
                            </p>
                          ))}
                          {name === "postalCode" && (postalCodeLookup || isLookingUpPostalCode) && (
                            <p className={`text-xs ${postalCodeLookup?.kind === "error" ? "text-amber-700" : "text-emerald-700"}`} role="status">
                              {isLookingUpPostalCode ? "Consultando CEP…" : postalCodeLookup?.message}
                            </p>
                          )}
                        </div>
                      )}
                    </form.Field>
                  ))}
                </div>
              </section>
            )}

            <form.Subscribe
              selector={(state) => ({
                canSubmit: state.canSubmit,
                isSubmitting: state.isSubmitting,
              })}
            >
              {({ canSubmit, isSubmitting }) => (
                <Button
                  type="submit"
                  size="lg"
                  className="mt-2 w-full justify-center gap-2 rounded-xl font-semibold"
                  disabled={!canSubmit || isSubmitting || isRedirecting || cart.items.length === 0 || (hasPhysicalItems && shippingFeeCents === null)}
                >
                  {isSubmitting || isRedirecting ? (
                    <>
                      <Loader2Icon className="size-4 animate-spin" />
                      Redirecionando para o Stripe…
                    </>
                  ) : (
                    <>
                      <LockIcon className="size-4" />
                      Pagar via Stripe Checkout
                    </>
                  )}
                </Button>
              )}
            </form.Subscribe>
          </form>
        </div>


        <div className="glass rounded-3xl p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Resumo do pedido</h2>

          <ul className="space-y-3">
            {cart.items.map((item) => (
              <li key={item.productId} className="flex gap-3">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/75 p-1.5">
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="size-full object-contain"
                  />
                </div>
                <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {item.quantity}× {formatCents(item.product.priceCents)}
                    </p>
                  </div>
                  <p className="shrink-0 text-xs font-semibold text-slate-900 tabular-nums">
                    {formatCents(item.lineTotalCents)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <Separator className="my-4" />

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Subtotal ({cart.totalQuantity} {cart.totalQuantity === 1 ? "item" : "itens"})
              </span>
              <span className="tabular-nums">{formatCents(cart.subtotalCents)}</span>
            </div>
            {hasPhysicalItems && (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Frete ilustrativo</span>
                <span className="tabular-nums">{shippingFeeCents === null ? "Carregando…" : formatCents(chargedShippingCents)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-base font-semibold text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">{formatCents(cart.subtotalCents + chargedShippingCents)}</span>
            </div>
          </div>

          <div
            className={cn(
              "mt-4 flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-medium",
              "border border-blue-200/80 bg-blue-500/8 text-blue-800",
            )}
          >
            <LockIcon className="size-3.5 shrink-0" />
            <span>Pagamento seguro processado pelo Stripe. Cartão de teste: 4242 4242 4242 4242</span>
          </div>
        </div>
      </div>
    </div>
  );
}
