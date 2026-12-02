import { Badge } from "@app/ui/components/badge";
import { CheckCircle2Icon, ClockIcon, XCircleIcon } from "lucide-react";

import type { OrderStatus, PaymentStatus } from "@/lib/types";

type StatusConfig = {
  label: string;
  variant: "warning" | "success" | "destructive" | "outline";
  icon: typeof ClockIcon;
};

const STATUS_MAP: Record<OrderStatus | PaymentStatus, StatusConfig> = {
  PENDING: {
    label: "Aguardando pagamento",
    variant: "warning",
    icon: ClockIcon,
  },
  PAID: {
    label: "Pago",
    variant: "success",
    icon: CheckCircle2Icon,
  },
  FAILED: {
    label: "Pagamento falhou",
    variant: "destructive",
    icon: XCircleIcon,
  },
  CANCELED: {
    label: "Cancelado",
    variant: "outline",
    icon: XCircleIcon,
  },
  REFUNDED: {
    label: "Estornado",
    variant: "outline",
    icon: XCircleIcon,
  },
  REFUND_PENDING: {
    label: "Estorno em processamento",
    variant: "warning",
    icon: ClockIcon,
  },
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus | PaymentStatus;
  className?: string;
}) {
  const config = STATUS_MAP[status];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={className}>
      <Icon className="size-3.5" />
      <span>{config.label}</span>
    </Badge>
  );
}
