import { useCallback, useEffect, useRef, useState } from "react";
import { ImageUp, RotateCcw, X } from "lucide-react";
import { SIZES, type SizeId } from "@/lib/catalog";

type RoomVisualizerProps = {
  open: boolean;
  onClose: () => void;
  artImage: string;
  artName: string;
  size: SizeId;
  onSizeChange?: (size: SizeId) => void;
};

const DEFAULT_POS = { x: 50, y: 40 };
const DEFAULT_SCALE = 26;

export function RoomVisualizer({
  open,
  onClose,
  artImage,
  artName,
  size,
  onSizeChange,
}: RoomVisualizerProps) {
  const [room, setRoom] = useState<string | null>(null);
  const [pos, setPos] = useState(DEFAULT_POS);
  const [scale, setScale] = useState(DEFAULT_SCALE);
  const [localSize, setLocalSize] = useState<SizeId>(size);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => setLocalSize(size), [size]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (room) URL.revokeObjectURL(room);
    };
  }, [room]);

  const reset = useCallback(() => {
    setPos(DEFAULT_POS);
    setScale(DEFAULT_SCALE);
  }, []);

  function handleFile(file?: File | null) {
    if (!file) return;
    setRoom(URL.createObjectURL(file));
    reset();
  }

  function move(clientX: number, clientY: number) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    setPos({ x: Math.min(98, Math.max(2, x)), y: Math.min(98, Math.max(2, y)) });
  }

  if (!open) return null;

  const ratio = SIZES.find((s) => s.id === localSize)?.ratio ?? 0.75;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="min-w-0">
          <p className="eyebrow">Ver no meu banheiro</p>
          <p className="truncate text-sm">{artName}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar visualizador"
          className="flex h-10 w-10 shrink-0 items-center justify-center"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-4">
          {!room ? (
            <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-border bg-canvas p-10 text-center">
              <ImageUp className="h-6 w-6 text-muted-foreground" />
              <span className="text-sm">Envie uma foto do seu banheiro ou lavabo</span>
              <span className="text-xs text-muted-foreground">JPG, PNG ou WEBP</span>
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
          ) : (
            <>
              <div
                ref={stageRef}
                className="relative w-full touch-none select-none overflow-hidden bg-canvas"
                onPointerMove={(e) => {
                  if (dragging.current) move(e.clientX, e.clientY);
                }}
                onPointerUp={() => (dragging.current = false)}
                onPointerLeave={() => (dragging.current = false)}
              >
                <img src={room} alt="Sua parede" className="block w-full" />
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Arraste para posicionar o quadro"
                  onPointerDown={(e) => {
                    dragging.current = true;
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    move(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (dragging.current) move(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => (dragging.current = false)}
                  className="absolute cursor-grab bg-frame p-[2.5%] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.5)] active:cursor-grabbing"
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    width: `${scale}%`,
                    aspectRatio: String(ratio),
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <div className="h-full w-full bg-card p-[5%]">
                    <img
                      src={artImage}
                      alt={artName}
                      draggable={false}
                      className="pointer-events-none h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-5">
                <div>
                  <label htmlFor="rv-scale" className="eyebrow">
                    Tamanho na parede
                  </label>
                  <input
                    id="rv-scale"
                    type="range"
                    min={10}
                    max={70}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="mt-2 w-full accent-foreground"
                  />
                </div>

                <div>
                  <p className="eyebrow">Formato do quadro</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SIZES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setLocalSize(s.id);
                          onSizeChange?.(s.id);
                        }}
                        className={`h-10 border px-4 text-xs transition-colors ${
                          localSize === s.id
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-border hover:border-foreground"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex h-10 items-center gap-2 border border-border px-4 text-xs uppercase tracking-[0.12em] hover:border-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Centralizar
                  </button>
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 border border-border px-4 text-xs uppercase tracking-[0.12em] hover:border-foreground">
                    <ImageUp className="h-3.5 w-3.5" /> Trocar foto
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                  </label>
                </div>

                <p className="text-xs text-muted-foreground">
                  Visualização aproximada. As dimensões podem variar de acordo com a perspectiva da
                  foto.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
