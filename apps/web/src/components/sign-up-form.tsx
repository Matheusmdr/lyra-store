"use client";

import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { UserPlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { useCart } from "@/lib/cart-store";

import Loader from "./loader";

const signUpSchema = z.object({
  name: z.string().trim().min(2, "O nome deve ter pelo menos 2 caracteres").max(120),
  email: z.email("E-mail inválido").trim(),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
});

export default function SignUpForm({ onSwitchToSignIn }: { onSwitchToSignIn: () => void }) {
  const router = useRouter();
  const { isPending } = authClient.useSession();
  const { refreshCart } = useCart();

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
      name: "",
    },
    onSubmit: async ({ value }) => {
      await authClient.signUp.email(
        {
          email: value.email,
          password: value.password,
          name: value.name,
        },
        {
          onSuccess: async () => {
            await refreshCart();
            toast.success("Cadastro realizado com sucesso");
            router.push("/");
          },
          onError: (error) => {
            toast.error(error.error.message || error.error.statusText || "Falha ao cadastrar");
          },
        },
      );
    },
    validators: {
      onSubmit: signUpSchema,
    },
  });

  if (isPending) {
    return <Loader />;
  }

  return (
    <div className="mx-auto mt-6 w-full max-w-md">
      <div className="glass-strong rounded-3xl p-7 sm:p-8">
        <div className="mb-6 space-y-2 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UserPlusIcon className="size-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Criar Conta</h1>
          <p className="text-xs text-slate-600">
            Cadastre-se para acompanhar pedidos e salvar seu carrinho na nuvem.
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
          <form.Field name="name">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor={field.name} className="text-xs font-medium text-slate-700">
                  Nome completo
                </Label>
                <Input
                  id={field.name}
                  name={field.name}
                  placeholder="Mariana Costa"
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
                  placeholder="Mínimo 8 caracteres"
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
                {isSubmitting ? "Cadastrando..." : "Criar Conta"}
              </Button>
            )}
          </form.Subscribe>
        </form>

        <div className="mt-5 text-center">
          <Button type="button" variant="link" onClick={onSwitchToSignIn} className="text-xs">
            Já possui uma conta? Entrar
          </Button>
        </div>
      </div>
    </div>
  );
}
