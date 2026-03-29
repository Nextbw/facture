import { useCallback, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  step: string;
  progress: number;
  error: string | null;
  onUpload: (file: File) => void;
  onReset: () => void;
}

export function InvoiceUploadZone({ step, progress, error, onUpload, onReset }: Props) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onUpload(file);
  }, [onUpload]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
  }, [onUpload]);

  if (step === 'error') {
    return (
      <Card className="border-destructive">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <p className="text-lg font-medium text-destructive">Erreur</p>
          <p className="text-sm text-muted-foreground mt-1">{error}</p>
          <Button variant="outline" className="mt-4" onClick={onReset}>Réessayer</Button>
        </CardContent>
      </Card>
    );
  }

  if (step === 'uploading' || step === 'extracting') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Loader2 className="h-12 w-12 text-primary mb-4 animate-spin" />
          <p className="text-lg font-medium">
            {step === 'uploading' ? 'Upload en cours...' : 'Extraction des données...'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {step === 'extracting' && "L'IA analyse votre facture"}
          </p>
          <Progress value={progress} className="w-64 mt-4" />
        </CardContent>
      </Card>
    );
  }

  if (step === 'done') {
    return (
      <Card className="border-green-500">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
          <p className="text-lg font-medium text-green-700">Facture enregistrée</p>
          <Button variant="outline" className="mt-4" onClick={onReset}>Ajouter une autre facture</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        'border-2 border-dashed transition-colors cursor-pointer',
        isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
      )}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <CardContent className="flex flex-col items-center justify-center py-16">
        <div className="p-4 rounded-full bg-primary/10 mb-4">
          {isDragging ? (
            <FileText className="h-8 w-8 text-primary" />
          ) : (
            <Upload className="h-8 w-8 text-primary" />
          )}
        </div>
        <p className="text-lg font-medium">
          {isDragging ? 'Déposez le fichier ici' : 'Glissez-déposez votre facture PDF'}
        </p>
        <p className="text-sm text-muted-foreground mt-1">ou cliquez pour sélectionner un fichier (PDF, max 10 Mo)</p>
        <label className="mt-4">
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button variant="outline" asChild>
            <span>Sélectionner un fichier</span>
          </Button>
        </label>
      </CardContent>
    </Card>
  );
}
