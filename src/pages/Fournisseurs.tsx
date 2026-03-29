import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppHeader } from '@/components/AppHeader';
import { NewSupplierDialog } from '@/components/invoices/NewSupplierDialog';
import { useSuppliers } from '@/hooks/useSuppliers';
import { Plus, Search, Building2, Pencil, Mail, Phone } from 'lucide-react';
import type { Supplier } from '@/types/invoice';

export default function Fournisseurs() {
  const { data: suppliers = [], isLoading } = useSuppliers();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | undefined>();

  const filtered = suppliers.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.siret?.includes(search) ||
    s.city?.toLowerCase().includes(search.toLowerCase())
  );

  function handleEdit(supplier: Supplier) {
    setEditingSupplier(supplier);
    setDialogOpen(true);
  }

  function handleNew() {
    setEditingSupplier(undefined);
    setDialogOpen(true);
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="p-6 space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Fournisseurs</h1>
            <p className="text-muted-foreground text-sm">{suppliers.length} fournisseur{suppliers.length > 1 ? 's' : ''} enregistré{suppliers.length > 1 ? 's' : ''}</p>
          </div>
          <Button onClick={handleNew}>
            <Plus className="h-4 w-4 mr-2" /> Nouveau fournisseur
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un fournisseur..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Chargement...</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Building2 className="h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucun fournisseur</p>
            <p className="text-sm">Ajoutez votre premier fournisseur</p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>SIRET</TableHead>
                  <TableHead>Ville</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Délai (j)</TableHead>
                  <TableHead className="w-[50px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell className="font-medium">{supplier.name}</TableCell>
                    <TableCell className="font-mono text-muted-foreground">{supplier.siret || '-'}</TableCell>
                    <TableCell>{supplier.city || '-'}</TableCell>
                    <TableCell>
                      <div className="space-y-0.5">
                        {supplier.contact_name && <p className="text-sm">{supplier.contact_name}</p>}
                        {supplier.contact_email && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {supplier.contact_email}
                          </p>
                        )}
                        {supplier.contact_phone && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {supplier.contact_phone}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">{supplier.payment_terms_days ?? 30}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(supplier)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </main>

      <NewSupplierDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        supplier={editingSupplier}
      />
    </div>
  );
}
