import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Send, CheckCircle, XCircle, CreditCard, RotateCcw } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTransitionInvoice } from '@/hooks/useInvoiceMutations';
import type { Invoice, InvoiceStatus, ValidationAction } from '@/types/invoice';
import { useToast } from '@/hooks/use-toast';

interface Props {
  invoice: Invoice;
}

interface Action {
  label: string;
  action: ValidationAction;
  toStatus: InvoiceStatus;
  icon: typeof Send;
  variant: 'default' | 'destructive' | 'outline';
  requiresComment?: boolean;
  requiresPaymentRef?: boolean;
}

export function InvoiceValidationPanel({ invoice }: Props) {
  const { profile, canValidateInvoice, canApprovePayment } = useAuth();
  const transition = useTransitionInvoice();
  const { toast } = useToast();
  const [comment, setComment] = useState('');
  const [paymentRef, setPaymentRef] = useState('');

  const isOwner = profile?.id === invoice.uploaded_by;

  const availableActions: Action[] = [];

  if (invoice.status === 'brouillon' && isOwner) {
    availableActions.push({ label: 'Soumettre', action: 'soumis', toStatus: 'soumis', icon: Send, variant: 'default' });
  }
  if (invoice.status === 'soumis' && canValidateInvoice) {
    availableActions.push({ label: 'Valider (Manager)', action: 'valide_manager', toStatus: 'valide_manager', icon: CheckCircle, variant: 'default' });
    availableActions.push({ label: 'Rejeter', action: 'rejete', toStatus: 'rejete', icon: XCircle, variant: 'destructive', requiresComment: true });
  }
  if (invoice.status === 'valide_manager' && canApprovePayment) {
    availableActions.push({ label: 'Approuver (Compta)', action: 'valide_compta', toStatus: 'valide_compta', icon: CheckCircle, variant: 'default' });
    availableActions.push({ label: 'Rejeter', action: 'rejete', toStatus: 'rejete', icon: XCircle, variant: 'destructive', requiresComment: true });
  }
  if (invoice.status === 'valide_compta' && canApprovePayment) {
    availableActions.push({ label: 'Marquer payé', action: 'paye', toStatus: 'paye', icon: CreditCard, variant: 'default', requiresPaymentRef: true });
  }
  if (invoice.status === 'rejete' && isOwner) {
    availableActions.push({ label: 'Reprendre', action: 'retour_brouillon', toStatus: 'brouillon', icon: RotateCcw, variant: 'outline' });
  }

  if (availableActions.length === 0) return null;

  async function handleAction(action: Action) {
    if (action.requiresComment && !comment.trim()) {
      toast({ title: 'Commentaire requis', description: 'Veuillez indiquer un motif de rejet', variant: 'destructive' });
      return;
    }
    try {
      await transition.mutateAsync({
        invoiceId: invoice.id,
        action: action.action,
        fromStatus: invoice.status,
        toStatus: action.toStatus,
        comment: comment || undefined,
        paymentReference: paymentRef || undefined,
      });
      toast({ title: 'Action effectuée', description: `Statut mis à jour : ${action.label}` });
      setComment('');
      setPaymentRef('');
    } catch (err) {
      toast({ title: 'Erreur', description: (err as Error).message, variant: 'destructive' });
    }
  }

  const showPaymentRef = availableActions.some(a => a.requiresPaymentRef);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          placeholder="Commentaire (obligatoire pour un rejet)..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
        />
        {showPaymentRef && (
          <Input
            placeholder="Référence de paiement (virement, chèque...)"
            value={paymentRef}
            onChange={(e) => setPaymentRef(e.target.value)}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {availableActions.map((action) => (
            <Button
              key={action.action}
              variant={action.variant}
              onClick={() => handleAction(action)}
              disabled={transition.isPending}
            >
              <action.icon className="h-4 w-4 mr-2" />
              {action.label}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
