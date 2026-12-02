import { cn } from "@app/ui/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap backdrop-blur-md transition-colors tabular-nums",
  {
    variants: {
      variant: {
        default:
          "border-slate-300/70 bg-slate-900/[0.06] text-slate-800 ring-1 ring-slate-900/[0.06]",
        secondary:
          "border-white/80 bg-white/75 text-slate-700 ring-1 ring-black/[0.05]",
        success:
          "border-emerald-200/80 bg-emerald-500/12 text-emerald-800 ring-1 ring-emerald-500/10",
        warning:
          "border-amber-200/80 bg-amber-500/12 text-amber-800 ring-1 ring-amber-500/10",
        destructive:
          "border-red-200/80 bg-red-500/12 text-red-800 ring-1 ring-red-500/10",
        outline:
          "border-slate-200/80 bg-white/50 text-slate-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
