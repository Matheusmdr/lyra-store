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
  DialogTrigger,
} from "@app/ui/components/dialog";
import { Input } from "@app/ui/components/input";
import { Label } from "@app/ui/components/label";
import { Select } from "@app/ui/components/select";
import { Skeleton } from "@app/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@app/ui/components/table";
import { Textarea } from "@app/ui/components/textarea";
import { cn } from "@app/ui/lib/utils";
import { useForm } from "@tanstack/react-form";
import {
  CheckIcon,
  EyeOffIcon,
  ImageIcon,
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
  UploadCloudIcon,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { apiFetch, ApiError } from "@/lib/api-client";
import {
  adminProductListSchema,
  adminUploadSchema,
  unknownResponseSchema,
  type AdminProductList,
} from "@app/contracts";
import { imageUploadSchema, productFormSchema } from "@/lib/admin-form-schemas";
import { getErrorMessage } from "@/lib/errors";
import { formatCents } from "@/lib/format";
import type { CategoryDto, ProductDto } from "@/lib/types";

function ProductFormDialog({
  mode,
  product,
  categories,
  open,
  onOpenChange,
  onSaved,
}: {
  mode: "create" | "edit";
  product?: ProductDto;
  categories: CategoryDto[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm({
    defaultValues: {
      name: product?.name ?? "",
      subtitle: product?.subtitle ?? "",
      description: product?.description ?? "",
      priceCents: product?.priceCents ?? 10000,
      categoryId: product?.categoryId ?? categories[0]?.id ?? "",
      imageUrl: product?.imageUrl ?? "",
      badge: product?.badge ?? "",
      stock: product?.stock ?? 10,
      active: product?.active ?? true,
    },
    onSubmit: async ({ value }) => {
      try {
        const body = {
          ...value,
          badge: value.badge || null,
        };

        if (mode === "create") {
          await apiFetch("/api/admin/products", unknownResponseSchema, {
            method: "POST",
            body: JSON.stringify(body),
          });
          toast.success("Produto criado com sucesso.");
        } else {
          await apiFetch(`/api/admin/products/${product!.id}`, unknownResponseSchema, {
            method: "PATCH",
            body: JSON.stringify(body),
          });
          toast.success("Produto atualizado com sucesso.");
        }

        onOpenChange(false);
        onSaved();
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : "Erro ao salvar produto.";
        toast.error(message);
      }
    },
    validators: {
      onSubmit: productFormSchema,
    },
  });

  const handleImageUpload = async (
    file: File,
    onSuccess: (url: string) => void,
  ) => {
    const validation = imageUploadSchema.safeParse(file);
    if (!validation.success) {
      toast.error(validation.error.issues[0]?.message ?? "Selecione uma imagem válida.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const data = await apiFetch("/api/admin/upload", adminUploadSchema, {
        method: "POST",
        body: formData,
      });
      onSuccess(data.url);
      toast.success("Imagem enviada com sucesso!");
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao enviar imagem.";
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Novo Produto" : `Editar ${product?.name ?? ""}`}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Preencha os campos para adicionar um produto ao catálogo."
              : "Atualize os campos desejados."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="max-h-[60vh] space-y-4 overflow-y-auto px-0.5"
        >
          <form.Field name="name">
            {(field) => (
              <div className="space-y-1">
                <Label className="text-xs font-medium">Nome *</Label>
                <Input
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  maxLength={120}
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <div className="flex justify-between"><FieldHint>Mínimo 2 caracteres.</FieldHint><FieldHint>{field.state.value.length}/120</FieldHint></div>
                <FieldErrors errors={field.state.meta.errors} />
              </div>
            )}
          </form.Field>

          <form.Field name="subtitle">
            {(field) => (
              <div className="space-y-1">
                <Label className="text-xs font-medium">Subtítulo *</Label>
                <Input
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  maxLength={180}
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <div className="flex justify-between"><FieldHint>Mínimo 3 caracteres.</FieldHint><FieldHint>{field.state.value.length}/180</FieldHint></div>
                <FieldErrors errors={field.state.meta.errors} />
              </div>
            )}
          </form.Field>

          <form.Field name="description">
            {(field) => (
              <div className="space-y-1">
                <Label className="text-xs font-medium">Descrição *</Label>
                <Textarea
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <div className="flex justify-between"><FieldHint>Mínimo 10 caracteres.</FieldHint><FieldHint>{field.state.value.length}/2000</FieldHint></div>
                <FieldErrors errors={field.state.meta.errors} />
              </div>
            )}
          </form.Field>

          <div className="grid grid-cols-2 gap-3">
            <form.Field name="priceCents">
              {(field) => (
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Preço (R$) *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={1_000_000}
                    step="0.01"
                    value={(field.state.value / 100).toFixed(2)}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(Math.round(Number(e.target.value) * 100))}
                    aria-invalid={field.state.meta.errors.length > 0}
                  />
                  <FieldHint>Entre R$ 1,00 e R$ 1.000.000,00.</FieldHint>
                  <FieldErrors errors={field.state.meta.errors} />
                </div>
              )}
            </form.Field>

            <form.Field name="stock">
              {(field) => (
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Estoque *</Label>
                  <Input
                    type="number"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                    min={0}
                    max={100_000}
                    aria-invalid={field.state.meta.errors.length > 0}
                  />
                  <FieldHint>De 0 a 100.000 unidades.</FieldHint>
                  <FieldErrors errors={field.state.meta.errors} />
                </div>
              )}
            </form.Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <form.Field name="categoryId">
              {(field) => (
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Categoria *</Label>
                  <Select
                    value={field.state.value}
                    disabled={categories.length === 0}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={field.state.meta.errors.length > 0}
                  >
                    <option value="" disabled>
                      Selecione...
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                  {categories.length === 0 && <FieldHint>Cadastre uma categoria antes de criar produtos.</FieldHint>}
                  <FieldErrors errors={field.state.meta.errors} />
                </div>
              )}
            </form.Field>

            <form.Field name="badge">
              {(field) => (
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Badge</Label>
                  <Input
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="Ex: Lançamento"
                    maxLength={40}
                    aria-invalid={field.state.meta.errors.length > 0}
                  />
                  <div className="flex justify-between"><FieldHint>Opcional.</FieldHint><FieldHint>{field.state.value.length}/40</FieldHint></div>
                  <FieldErrors errors={field.state.meta.errors} />
                </div>
              )}
            </form.Field>
          </div>

          <form.Field name="imageUrl">
            {(field) => (
              <div className="space-y-2">
                <Label className="text-xs font-medium">Imagem do produto *</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) {
                      void handleImageUpload(selected, (url) => {
                        field.handleChange(url);
                      });
                    }
                    e.target.value = "";
                  }}
                />
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
                  <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
                    {field.state.value ? (
                      <img
                        src={field.state.value}
                        alt="Preview"
                        className="size-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="size-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 min-w-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-fit gap-1.5 rounded-xl"
                    >
                      {isUploading ? (
                        <Loader2Icon className="size-3.5 animate-spin" />
                      ) : (
                        <UploadCloudIcon className="size-3.5" />
                      )}
                      {isUploading
                        ? "Enviando imagem…"
                        : field.state.value
                          ? "Trocar imagem"
                          : "Selecionar imagem"}
                    </Button>
                    <p className="truncate text-[11px] text-slate-500">
                      {field.state.value
                        ? field.state.value
                        : "PNG, JPG, WebP, AVIF ou SVG (máx. 5MB)"}
                    </p>
                  </div>
                </div>
                {field.state.meta.errors.map((error, i) => (
                  <p key={i} className="text-xs text-red-600">
                    {getErrorMessage(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="active">
            {(field) => (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={field.state.value}
                  disabled={Boolean(product && !product.requiresShipping)}
                  onClick={() => field.handleChange(!field.state.value)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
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
                  {product && !product.requiresShipping
                    ? "Produto legado arquivado"
                    : field.state.value
                      ? "Ativo no catálogo"
                      : "Desativado"}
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
                  disabled={isSubmitting || isUploading || categories.length === 0}
                  className="rounded-xl"
                >
                  {isSubmitting ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <CheckIcon className="size-4" />
                  )}
                  {mode === "create" ? "Criar Produto" : "Salvar Alterações"}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminProductsPage({
  initialData,
  initialError,
}: {
  initialData: AdminProductList;
  initialError: string | null;
}) {
  const [products, setProducts] = useState(initialData.products);
  const [categories, setCategories] = useState(initialData.categories);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await apiFetch("/api/admin/products", adminProductListSchema);
      setProducts(data.products);
      setCategories(data.categories);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao carregar produtos.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleToggleActive = async (product: ProductDto) => {
    try {
      await apiFetch(`/api/admin/products/${product.id}`, unknownResponseSchema, {
        method: "PATCH",
        body: JSON.stringify({ active: !product.active }),
      });
      toast.success(
        product.active
          ? `"${product.name}" desativado`
          : `"${product.name}" ativado`,
      );
      void loadProducts();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao atualizar produto.";
      toast.error(message);
    }
  };

  const handleDelete = async (product: ProductDto) => {
    if (!window.confirm(`Excluir permanentemente "${product.name}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    try {
      await apiFetch(`/api/admin/products/${product.id}`, unknownResponseSchema, { method: "DELETE" });
      toast.success(`"${product.name}" excluído.`);
      void loadProducts();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao excluir produto.";
      toast.error(message);
    }
  };

  if (errorMessage) {
    return (
      <div className="glass flex flex-col items-center gap-4 rounded-3xl p-10 text-center">
        <p className="text-sm font-medium text-slate-900">{errorMessage}</p>
        <Button variant="outline" onClick={() => void loadProducts()}>
          <RefreshCwIcon className="size-4" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600">
            {isLoading ? "Carregando…" : `${products.length} produtos no catálogo`}
          </p>
          {!isLoading && categories.length === 0 && (
            <FieldHint>Cadastre uma categoria antes de adicionar produtos.</FieldHint>
          )}
        </div>
        <Button
          size="sm"
          onClick={() => setCreateDialogOpen(true)}
          disabled={isLoading || categories.length === 0}
          className="gap-1.5 rounded-xl"
        >
          <PlusIcon className="size-3.5" />
          Novo Produto
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        {isLoading ? (
          <div className="space-y-4 p-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-xl bg-white/75" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/80 bg-white/75 p-1">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="size-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {product.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          /{product.slug}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[11px]">
                      {product.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatCents(product.priceCents)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {product.requiresShipping ? <span
                      className={cn(
                        "font-semibold",
                        product.stock < 5
                          ? "text-red-600"
                          : product.stock < 15
                            ? "text-amber-600"
                            : "text-slate-900",
                      )}
                    >
                      {product.stock}
                    </span> : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-center">
                    {!product.requiresShipping ? (
                      <Badge variant="warning" className="text-[11px]">
                        Arquivado
                      </Badge>
                    ) : product.active ? (
                      <Badge variant="success" className="text-[11px]">
                        Ativo
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[11px]">
                        Inativo
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setEditingProduct(product)}
                        aria-label={`Editar ${product.name}`}
                      >
                        <PencilIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void handleToggleActive(product)}
                        aria-label={
                          product.active
                            ? `Desativar ${product.name}`
                            : `Ativar ${product.name}`
                        }
                      >
                        <EyeOffIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void handleDelete(product)}
                        aria-label={`Excluir ${product.name}`}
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

      {createDialogOpen && <ProductFormDialog
        mode="create"
        categories={categories}
        open={true}
        onOpenChange={setCreateDialogOpen}
        onSaved={loadProducts}
      />}

      {editingProduct && (
        <ProductFormDialog
          mode="edit"
          product={editingProduct}
          categories={categories}
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              setEditingProduct(null);
            }
          }}
          onSaved={loadProducts}
        />
      )}
    </>
  );
}
