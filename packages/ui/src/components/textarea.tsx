import { cn } from "@app/ui/lib/utils";
import * as React from "react";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full resize-none rounded-xl border border-white/80 bg-white/75 px-3 py-2.5 text-sm text-slate-900 backdrop-blur-md ring-1 ring-black/[0.05] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] transition-all outline-none placeholder:text-slate-400 focus-visible:border-primary/60 focus-visible:bg-white/95 focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100/60 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
