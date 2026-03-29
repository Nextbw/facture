import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowRight, MessageSquare, User } from 'lucide-react';
import type { InvoiceValidation, InvoiceStatus } from '@/types/invoice';

interface Props {
  validations: InvoiceValidation[];
}

export function InvoiceValidationHistory({ validations }: Props) {
  if (validations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Historique de validation</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">Aucune action enregistrée</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Historique de validation</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {validations.map((v) => (
            <div key={v.id} className="flex gap-3 items-start border-l-2 border-muted pl-4 pb-4 last:pb-0">
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <InvoiceStatusBadge status={v.from_status as InvoiceStatus} className="text-xs" />
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <InvoiceStatusBadge status={v.to_status as InvoiceStatus} className="text-xs" />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="h-3 w-3" />
                  <span>{v.validator_profile?.full_name || 'Utilisateur'}</span>
                  <span>-</span>
                  <span>{format(new Date(v.created_at), 'dd MMM yyyy HH:mm', { locale: fr })}</span>
                </div>
                {v.comment && (
                  <div className="flex items-start gap-2 mt-1 text-sm">
                    <MessageSquare className="h-3 w-3 mt-0.5 text-muted-foreground" />
                    <span className="italic">{v.comment}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
