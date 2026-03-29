import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2 } from 'lucide-react';

interface Props {
  items: Array<Record<string, unknown>>;
  onChange: (items: Array<Record<string, unknown>>) => void;
  readOnly?: boolean;
}

export function InvoiceLineItems({ items, onChange, readOnly = false }: Props) {
  function addItem() {
    onChange([...items, { description: '', quantity: 1, unit_price: 0, total_ht: 0, product_code: '', tva_rate: 20, sort_order: items.length }]);
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: string, value: unknown) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    // Auto-calculate total_ht
    if (field === 'quantity' || field === 'unit_price') {
      const qty = Number(field === 'quantity' ? value : updated[index].quantity) || 0;
      const price = Number(field === 'unit_price' ? value : updated[index].unit_price) || 0;
      updated[index].total_ht = Math.round(qty * price * 100) / 100;
    }
    onChange(updated);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Lignes de facture</CardTitle>
        {!readOnly && (
          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus className="h-4 w-4 mr-1" /> Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Aucune ligne de facture</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="w-[80px]">Réf.</TableHead>
                <TableHead className="w-[80px]">Qté</TableHead>
                <TableHead className="w-[100px]">P.U. HT</TableHead>
                <TableHead className="w-[100px]">Total HT</TableHead>
                {!readOnly && <TableHead className="w-[50px]" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>
                    {readOnly ? (
                      <span>{String(item.description)}</span>
                    ) : (
                      <Input
                        value={String(item.description || '')}
                        onChange={(e) => updateItem(i, 'description', e.target.value)}
                        className="h-8"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {readOnly ? (
                      <span className="text-muted-foreground">{String(item.product_code || '')}</span>
                    ) : (
                      <Input
                        value={String(item.product_code || '')}
                        onChange={(e) => updateItem(i, 'product_code', e.target.value)}
                        className="h-8"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {readOnly ? (
                      <span>{String(item.quantity)}</span>
                    ) : (
                      <Input
                        type="number"
                        step="0.001"
                        value={String(item.quantity || '')}
                        onChange={(e) => updateItem(i, 'quantity', parseFloat(e.target.value) || 0)}
                        className="h-8"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {readOnly ? (
                      <span>{Number(item.unit_price || 0).toFixed(2)} €</span>
                    ) : (
                      <Input
                        type="number"
                        step="0.01"
                        value={String(item.unit_price || '')}
                        onChange={(e) => updateItem(i, 'unit_price', parseFloat(e.target.value) || 0)}
                        className="h-8"
                      />
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    {Number(item.total_ht || 0).toFixed(2)} €
                  </TableCell>
                  {!readOnly && (
                    <TableCell>
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeItem(i)}>
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
