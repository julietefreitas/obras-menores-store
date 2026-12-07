import { ImageUp } from "lucide-react";

type PhotoUploaderProps = {
  preview: string | null;
  fileName?: string | null;
  onFile: (file: File) => void;
  onRemove: () => void;
};

const ACCEPT = "image/jpeg,image/jpg,image/png,image/webp";

export function PhotoUploader({ preview, fileName, onFile, onRemove }: PhotoUploaderProps) {
  return (
    <div className="grid gap-4">
      {!preview ? (
        <label className="flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-border bg-canvas p-10 text-center transition-colors hover:border-foreground">
          <ImageUp className="h-6 w-6 text-muted-foreground" />
          <span className="text-sm">Enviar foto</span>
          <span className="text-xs text-muted-foreground">JPG, JPEG, PNG ou WEBP</span>
          <input
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFile(file);
            }}
          />
        </label>
      ) : (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:items-start">
          <img
            src={preview}
            alt="Pré-visualização da foto enviada"
            className="aspect-3/4 w-full bg-canvas object-cover"
          />
          <div className="min-w-0">
            {fileName && <p className="truncate text-sm">{fileName}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="inline-flex h-10 cursor-pointer items-center border border-border px-4 text-xs uppercase tracking-[0.12em] hover:border-foreground">
                Trocar foto
                <input
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onFile(file);
                  }}
                />
              </label>
              <button
                type="button"
                onClick={onRemove}
                className="inline-flex h-10 items-center border border-border px-4 text-xs uppercase tracking-[0.12em] hover:border-foreground"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Prefira fotos nítidas, bem iluminadas e com o rosto visível.
      </p>
    </div>
  );
}
