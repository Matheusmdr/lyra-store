"use client";

import { Badge } from "@app/ui/components/badge";
import { Button } from "@app/ui/components/button";
import { FieldErrors, FieldHint } from "@app/ui/components/field-message";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@app/ui/components/dialog";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { Skeleton } from "@app/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@app/ui/components/table";
import { cn } from "@app/ui/lib/utils";
import { useForm } from "@tanstack/react-form";
import {
  CheckIcon,
  EyeOffIcon,
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { apiFetch, ApiError } from "@/lib/api-client";
import { adminCategoryListSchema, unknownResponseSchema } from "@app/contracts";
import { categoryFormSchema } from "@/lib/admin-form-schemas";
import type { CategoryDto } from "@/lib/types";

function CategoryFormDialog({
  mode,
  category,
  open,
  onOpenChange,
  onSaved,
}: {
  mode: "create" | "edit";
  category?: CategoryDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const form = useForm({
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      sortOrder: category?.sortOrder ?? 0,
      active: category?.active ?? true,
    },
    onSubmit: async ({ value }) => {
      try {
        const body = {
          name: value.name,
          ...(value.slug.trim() ? { slug: value.slug.trim() } : {}),
          sortOrder: value.sortOrder,
          active: value.active,
        };

        if (mode === "create") {
          await apiFetch("/api/admin/categories", unknownResponseSchema, {
            method: "POST",
            body: JSON.stringify(body),
          });
          toast.success("Categoria criada com sucesso.");
        } else {
          await apiFetch(`/api/admin/categories/${category!.id}`, unknownResponseSchema, {
            method: "PATCH",
            body: JSON.stringify(body),
          });
          toast.success("Categoria atualizada com sucesso.");
        }

        onOpenChange(false);
        onSaved();
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : "Erro ao salvar categoria.";
        toast.error(message);
      }
    },
    validators: {
      onSubmit: categoryFormSchema,
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nova Categoria" : `Editar ${category?.name ?? ""}`}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Crie uma categoria para organizar os produtos na vitrine."
              : "Atualize os dados da categoria."}
          </DialogDescription>
        </DialogHeader>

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
              <div className="space-y-1">
                <Label className="text-xs font-medium">Nome *</Label>
                <Input
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Ex: Áudio, Periféricos"
                  maxLength={60}
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <div className="flex justify-between gap-2">
                  <FieldHint>Nome exibido na loja; mínimo 2 caracteres.</FieldHint>
                  <FieldHint>{field.state.value.length}/60</FieldHint>
                </div>
                <FieldErrors errors={field.state.meta.errors} />
              </div>
            )}
          </form.Field>

          <div className="grid grid-cols-2 gap-3">
            <form.Field name="slug">
              {(field) => (
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Slug (opcional)</Label>
                  <Input
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="gerado automaticamente"
                    maxLength={60}
                    aria-invalid={field.state.meta.errors.length > 0}
                  />
                  <FieldHint>Opcional. Se vazio, será gerado pelo nome.</FieldHint>
                  <FieldErrors errors={field.state.meta.errors} />
                </div>
              )}
            </form.Field>

            <form.Field name="sortOrder">
              {(field) => (
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Ordem de exibição</Label>
                  <Input
                    type="number"
                    min={0}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                    max={1000}
                    aria-invalid={field.state.meta.errors.length > 0}
                  />
                  <FieldHint>De 0 a 1000.</FieldHint>
                  <FieldErrors errors={field.state.meta.errors} />
                </div>
              )}
            </form.Field>
          </div>

          <form.Field name="active">
            {(field) => (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={field.state.value}
                  onClick={() => field.handleChange(!field.state.value)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
                    field.state.value ? "bg-primary" : "bg-slate-300",
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm transition-transform",
                      field.state.value ? "translate-x-5" : "translate-x-0",
                    )}
                  />
                </button>
                <Label className="text-xs font-medium">
                  {field.state.value ? "Ativa na vitrine" : "Desativada"}
                </Label>
              </div>
            )}
          </form.Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <form.Subscribe
              selector={(state) => ({
                isSubmitting: state.isSubmitting,
              })}
            >
              {({ isSubmitting }) => (
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl"
                >
                  {isSubmitting ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <CheckIcon className="size-4" />
                  )}
                  {mode === "create" ? "Criar Categoria" : "Salvar Alterações"}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminCategoriesPage({
  initialCategories,
  initialError,
}: {
  initialCategories: CategoryDto[];
  initialError: string | null;
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDto | null>(null);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await apiFetch("/api/admin/categories", adminCategoryListSchema);
      setCategories(data.categories);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao carregar categorias.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleToggleActive = async (category: CategoryDto) => {
    try {
      await apiFetch(`/api/admin/categories/${category.id}`, unknownResponseSchema, {
        method: "PATCH",
        body: JSON.stringify({ active: !category.active }),
      });
      toast.success(
        category.active
          ? `Categoria "${category.name}" desativada`
          : `Categoria "${category.name}" ativada`,
      );
      void loadCategories();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao atualizar categoria.";
      toast.error(message);
    }
  };

  const handleDelete = async (category: CategoryDto) => {
    if (
      !window.confirm(
        `Excluir permanentemente a categoria "${category.name}"? Esta ação não pode ser desfeita.`,
      )
    ) {
      return;
    }

    try {
      await apiFetch(`/api/admin/categories/${category.id}`, unknownResponseSchema, { method: "DELETE" });
      toast.success(`Categoria "${category.name}" excluída.`);
      void loadCategories();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao excluir categoria.";
      toast.error(message);
    }
  };

  if (errorMessage) {
    return (
      <div className="glass flex flex-col items-center gap-4 rounded-3xl p-10 text-center">
        <p className="text-sm font-medium text-slate-900">{errorMessage}</p>
        <Button variant="outline" onClick={() => void loadCategories()}>
          <RefreshCwIcon className="size-4" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {isLoading ? "Carregando…" : `${categories.length} categorias cadastradas`}
        </p>
        <Button
          size="sm"
          onClick={() => setCreateDialogOpen(true)}
          className="gap-1.5 rounded-xl"
        >
          <PlusIcon className="size-3.5" />
          Nova Categoria
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        {isLoading ? (
          <div className="space-y-4 p-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-xl bg-white/75" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead className="text-right">Ordem</TableHead>
                <TableHead className="text-right">Produtos</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {category.name}
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    /{category.slug}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-slate-700">
                    {category.sortOrder}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium text-slate-900">
                    {category.productCount ?? 0}
                  </TableCell>
                  <TableCell className="text-center">
                    {category.active ? (
                      <Badge variant="success" className="text-[11px]">
                        Ativa
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[11px]">
                        Inativa
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setEditingCategory(category)}
                        aria-label={`Editar ${category.name}`}
                      >
                        <PencilIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void handleToggleActive(category)}
                        aria-label={
                          category.active
                            ? `Desativar ${category.name}`
                            : `Ativar ${category.name}`
                        }
                      >
                        <EyeOffIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void handleDelete(category)}
                        aria-label={`Excluir ${category.name}`}
                        className="hover:text-red-600"
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <CategoryFormDialog
        mode="create"
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSaved={loadCategories}
      />

      {editingCategory && (
        <CategoryFormDialog
          mode="edit"
          category={editingCategory}
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              setEditingCategory(null);
            }
          }}
          onSaved={loadCategories}
        />
      )}
    </>
  );
}
