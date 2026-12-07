import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PhotoUploader } from "@/components/PhotoUploader";
import { StyleSelector } from "@/components/StyleSelector";
import { RoomVisualizer } from "@/components/RoomVisualizer";
import { Framed } from "@/components/Framed";
import { Benefits } from "@/components/Benefits";
import { useCart } from "@/lib/cart";
import {
  CUSTOM_BASE_PRICE,
  FRAMES,
  SIZES,
  STYLES,
  formatBRL,
  installments,
  priceFor,
  type FrameId,
  type SizeId,
} from "@/lib/catalog";
import stylePet from "@/assets/style-pet.jpg";

const title = "Quadros personalizados a partir da sua foto — Obras Menores";
const description =
  "Envie uma foto e transforme você, alguém especial ou seu pet em uma obra clássica digna do banheiro. Escolha estilo, tamanho e moldura.";

export const Route = createFileRoute("/personalizados")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: PersonalizadosPage,
});

function PersonalizadosPage() {
  const { add } = useCart();
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [styleId, setStyleId] = useState<string | null>(null);
  const [size, setSize] = useState<SizeId>("30x40");
  const [frame, setFrame] = useState<FrameId>("preta");
  const [visualizerOpen, setVisualizerOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const style = STYLES.find((s) => s.id === styleId);
  const price = priceFor(CUSTOM_BASE_PRICE, size);
  const ready = Boolean(preview && style);
  const artPreview = preview ?? style?.image ?? stylePet;

  return (
    <>
      <section className="section">
        <div className="container-x">
          <p className="eyebrow">Personalizados</p>
          <h1 className="mt-3 max-w-2xl text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.02]">
            E se a obra de arte fosse você?
          </h1>
          <p className="mt-4 max-w-lg text-muted-foreground">
            Envie uma foto, escolha o estilo e nós pintamos o resto. A arte final é produzida pelo
            nosso estúdio e enviada para aprovação.
          </p>

          <div className="mt-14 grid gap-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
            <div className="min-w-0 space-y-14">
              <Step number="01" title="Quem vai virar uma obra de arte?">
                <PhotoUploader
                  preview={preview}
                  fileName={fileName}
                  onFile={(file) => {
                    setPreview(URL.createObjectURL(file));
                    setFileName(file.name);
                  }}
                  onRemove={() => {
                    setPreview(null);
                    setFileName(null);
                  }}
                />
              </Step>

              <Step number="02" title="Escolha o estilo">
                <StyleSelector value={styleId} onChange={setStyleId} />
                <div className="mt-8 grid gap-5 border-t border-border pt-8 sm:grid-cols-[120px_minmax(0,1fr)] sm:items-center">
                  <Framed src={stylePet} alt="Pet em retrato clássico" ratio={3 / 4} />
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl leading-tight">
                      Seu pet também merece o trono.
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Escolha o estilo “Pet no Banheiro” e envie a melhor foto do seu cão ou gato.
                    </p>
                  </div>
                </div>
              </Step>

              <Step number="03" title="Tamanho">
                <div className="grid grid-cols-3 gap-4">
                  {SIZES.map((s) => {
                    const active = size === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSize(s.id)}
                        className={`flex min-w-0 flex-col items-center gap-3 border p-4 transition-colors ${
                          active ? "border-foreground bg-accent" : "border-border hover:border-foreground"
                        }`}
                      >
                        <span
                          className="w-full max-w-20 bg-frame"
                          style={{
                            aspectRatio: String(s.ratio),
                            transform: `scale(${0.62 + SIZES.indexOf(s) * 0.19})`,
                          }}
                        />
                        <span className="mt-2 block text-center text-xs">{s.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatBRL(priceFor(CUSTOM_BASE_PRICE, s.id))}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-8">
                  <p className="eyebrow">Moldura</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {FRAMES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFrame(f.id)}
                        className={`h-11 border px-4 text-xs transition-colors ${
                          frame === f.id
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-border hover:border-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </Step>

              <Step number="04" title="Veja na sua parede">
                <p className="text-sm text-muted-foreground">
                  Envie uma foto do seu banheiro e posicione o quadro sobre ela.
                </p>
                <button
                  type="button"
                  onClick={() => setVisualizerOpen(true)}
                  className="mt-4 inline-flex h-12 items-center justify-center border border-foreground px-8 text-xs uppercase tracking-[0.16em] transition-colors hover:bg-accent"
                >
                  Ver no meu banheiro
                </button>
              </Step>
            </div>

            <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <div className="border border-border p-5">
                <p className="eyebrow">Seu quadro</p>
                <div className="mt-4">
                  <Framed src={artPreview} alt="Prévia do quadro personalizado" ratio={3 / 4} />
                </div>
                <dl className="mt-5 space-y-2 text-sm">
                  <Row label="Estilo" value={style?.name ?? "—"} />
                  <Row label="Foto" value={fileName ?? "—"} />
                  <Row label="Tamanho" value={SIZES.find((s) => s.id === size)?.label ?? ""} />
                  <Row label="Moldura" value={FRAMES.find((f) => f.id === frame)?.label ?? ""} />
                </dl>
                <p className="mt-5 text-xl">{formatBRL(price)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{installments(price)}</p>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() =>
                    add({
                      id: `custom:${styleId}:${size}:${frame}:${fileName ?? ""}`,
                      name: `Quadro personalizado · ${style?.name}`,
                      image: artPreview,
                      size: SIZES.find((s) => s.id === size)?.label ?? "",
                      frame: FRAMES.find((f) => f.id === frame)?.label ?? "",
                      price,
                      custom: {
                        styleName: style?.name ?? "",
                        photoName: fileName ?? undefined,
                      },
                    })
                  }
                  className="mt-5 h-12 w-full bg-primary text-xs uppercase tracking-[0.16em] text-primary-foreground disabled:opacity-40"
                >
                  Adicionar ao carrinho
                </button>
                {!ready && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Envie uma foto e escolha um estilo para continuar.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Benefits />

      <RoomVisualizer
        open={visualizerOpen}
        onClose={() => setVisualizerOpen(false)}
        artImage={artPreview}
        artName={style ? `Personalizado · ${style.name}` : "Quadro personalizado"}
        size={size}
        onSizeChange={setSize}
      />
    </>
  );
}

function Step({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-baseline gap-3">
        <span className="eyebrow">{number}</span>
        <h2 className="text-[clamp(1.4rem,3.5vw,2rem)] leading-tight">{title}</h2>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-3">
      <dt className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{label}</dt>
      <dd className="truncate text-right">{value}</dd>
    </div>
  );
}
