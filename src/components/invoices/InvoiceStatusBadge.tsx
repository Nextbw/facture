import { Badge } from '@/components/ui/badge';
import { INVOICE_STATUS_CONFIG, type InvoiceStatus } from '@/types/invoice';
import { cn } from '@/lib/utils';

interface Props {
  status: InvoiceStatus;
  className?: string;
}

export function InvoiceStatusBadge({ status, className }: Props) {
  const config = INVOICE_STATUS_CONFIG[status];
  return (
    <Badge variant="outline" className={cn('font-medium border-0', config.bgClass, className)}>
      {config.label}
    </Badge>
  );
}
