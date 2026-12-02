"use client";

import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { KeyRoundIcon, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { useCart } from "@/lib/cart-store";

import Loader from "./loader";

const signInSchema = z.object({
  email: z.email("E-mail inválido").trim(),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
});

export default function SignInForm({ onSwitchToSignUp }: { onSwitchToSignUp: () => void }) {
  const router = useRouter();
  const { isPending } = authClient.useSession();
  const { refreshCart } = useCart();

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      await authClient.signIn.email(
        {
          email: value.email,
          password: value.password,
        },
        {
          onSuccess: async () => {
            await refreshCart();
            toast.success("Login realizado com sucesso");
            router.push("/");
          },
          onError: (error) => {
            toast.error(error.error.message || error.error.statusText || "Falha ao entrar");
          },
        },
      );
    },
    validators: {
      onSubmit: signInSchema,
    },
  });

  if (isPending) {
    return <Loader />;
  }

  return (
    <div className="mx-auto mt-6 w-full max-w-md space-y-4">
      <div className="glass-strong rounded-3xl p-7 sm:p-8">
        <div className="mb-6 space-y-2 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <SparklesIcon className="size-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Entrar na Lyra Store
          </h1>
          <p className="text-xs text-slate-600">
            Acesse seus pedidos, sincronize seu carrinho e gerencie sua conta.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="email">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">
                  E-mail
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
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-xs text-red-600">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="password">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">
                  Senha
                </Label>
                <Input
                  id={field.name}
                  name={field.name}
                  type="password"
                  placeholder="••••••••"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-xs text-red-600">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Subscribe
            selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
          >
            {({ canSubmit, isSubmitting }) => (
              <Button
                type="submit"
                size="lg"
                className="w-full rounded-xl font-semibold"
                disabled={!canSubmit || isSubmitting}
              >
                {isSubmitting ? "Entrando..." : "Entrar"}
              </Button>
            )}
          </form.Subscribe>
        </form>

        <div className="mt-5 text-center">
          <Button type="button" variant="link" onClick={onSwitchToSignUp} className="text-xs">
            Não tem uma conta? Cadastre-se
          </Button>
        </div>
      </div>

      {process.env.NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS === "true" && (
        <div className="glass-subtle rounded-2xl p-4 text-xs text-slate-600">
          <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-800">
            <KeyRoundIcon className="size-3.5 text-primary" />
            <span>Contas de demonstração (Seed)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                form.setFieldValue("email", "cliente@lyra.store");
                form.setFieldValue("password", "Cliente@12345");
              }}
              className="rounded-xl border border-white/80 bg-white/75 px-3 py-2 text-left transition-colors hover:bg-white cursor-pointer"
            >
              <p className="font-semibold text-slate-900">Cliente</p>
              <p className="truncate text-[11px] text-slate-500">cliente@lyra.store</p>
            </button>
            <button
              type="button"
              onClick={() => {
                form.setFieldValue("email", "admin@lyra.store");
                form.setFieldValue("password", "Admin@12345");
              }}
              className="rounded-xl border border-white/80 bg-white/75 px-3 py-2 text-left transition-colors hover:bg-white cursor-pointer"
            >
              <p className="font-semibold text-slate-900">Admin</p>
              <p className="truncate text-[11px] text-slate-500">admin@lyra.store</p>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
