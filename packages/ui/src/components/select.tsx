import { cn } from "@app/ui/lib/utils";
import { ChevronDownIcon } from "lucide-react";
import * as React from "react";

function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative inline-flex w-full items-center">
      <select
        data-slot="select"
        className={cn(
          "h-10 w-full appearance-none rounded-xl border border-white/80 bg-white/75 pr-9 pl-3 text-sm text-slate-900 backdrop-blur-md ring-1 ring-black/[0.05] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] transition-all outline-none focus-visible:border-primary/60 focus-visible:bg-white/95 focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-3 size-4 text-slate-500" />
    </div>
  );
}

export { Select };
