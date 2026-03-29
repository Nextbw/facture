import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Search, X, Filter } from 'lucide-react';
import { useSuppliers } from '@/hooks/useSuppliers';
import type { InvoiceFilters as IFilters } from '@/types/invoice';
import { INVOICE_STATUS_CONFIG } from '@/types/invoice';

interface Props {
  filters: IFilters;
  onChange: (filters: IFilters) => void;
}

export function InvoiceFilters({ filters, onChange }: Props) {
  const { data: suppliers } = useSuppliers();

  const hasFilters = filters.search || (filters.status && filters.status !== 'all') || filters.supplier_id || filters.overdue_only;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher par n° ou fournisseur..."
          value={filters.search || ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value || undefined })}
          className="pl-9"
        />
      </div>

      <Select
        value={filters.status || 'all'}
        onValueChange={(v) => onChange({ ...filters, status: v === 'all' ? undefined : v as IFilters['status'] })}
      >
        <SelectTrigger className="w-[180px]">
          <Filter className="h-4 w-4 mr-2" />
          <SelectValue placeholder="Statut" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les statuts</SelectItem>
          {Object.entries(INVOICE_STATUS_CONFIG).map(([key, cfg]) => (
            <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.supplier_id || 'all'}
        onValueChange={(v) => onChange({ ...filters, supplier_id: v === 'all' ? undefined : v })}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Fournisseur" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les fournisseurs</SelectItem>
          {suppliers?.map((s) => (
            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant={filters.overdue_only ? 'destructive' : 'outline'}
        size="sm"
        onClick={() => onChange({ ...filters, overdue_only: !filters.overdue_only })}
      >
        En retard
      </Button>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => onChange({})}>
          <X className="h-4 w-4 mr-1" />
          Réinitialiser
        </Button>
      )}
    </div>
  );
}
