import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExternalLink, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  filePath: string | null;
  fileName: string | null;
}

export function InvoicePdfViewer({ filePath, fileName }: Props) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!filePath) return;
    supabase.storage
      .from('invoices')
      .createSignedUrl(filePath, 3600)
      .then(({ data }) => {
        if (data?.signedUrl) setUrl(data.signedUrl);
      });
  }, [filePath]);

  if (!filePath) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground/50 mb-2" />
          <p className="text-sm text-muted-foreground">Aucun fichier PDF</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">{fileName || 'Facture PDF'}</CardTitle>
        {url && (
          <Button variant="ghost" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-1" /> Ouvrir
            </a>
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {url ? (
          <iframe
            src={url}
            className="w-full h-[600px] rounded-b-lg"
            title="Aperçu facture"
          />
        ) : (
          <div className="flex items-center justify-center h-[600px] text-muted-foreground">
            Chargement...
          </div>
        )}
      </CardContent>
    </Card>
  );
}
