"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-emerald-600" />,
        info: <InfoIcon className="size-4 text-slate-700" />,
        warning: <TriangleAlertIcon className="size-4 text-amber-600" />,
        error: <OctagonXIcon className="size-4 text-red-600" />,
        loading: <Loader2Icon className="size-4 animate-spin text-slate-700" />,
      }}
      style={
        {
          "--normal-bg": "rgba(255, 255, 255, 0.88)",
          "--normal-text": "#0f172a",
          "--normal-border": "rgba(255, 255, 255, 0.9)",
          "--border-radius": "1rem",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.05]",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
