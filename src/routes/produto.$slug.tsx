import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ProductGallery } from "@/components/ProductGallery";
import { RoomVisualizer } from "@/components/RoomVisualizer";
import { Framed } from "@/components/Framed";
import { Benefits } from "@/components/Benefits";
import { useCart } from "@/lib/cart";
import {
  FRAMES,
  SIZES,
  formatBRL,
  getProduct,
  installments,
  priceFor,
  type FrameId,
  type SizeId,
} from "@/lib/catalog";

export const Route = createFileRoute("/produto/$slug")({
  loader: ({ params }) => {
    const product = getProduct(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Quadro não encontrado — Obras Menores" }, { name: "robots", content: "noindex" }],
      };
    }
    const { product } = loaderData;
    const title = `${product.name} — Obras Menores`;
    return {
      meta: [
        { title },
        { name: "description", content: product.description },
        { property: "og:title", content: title },
        { property: "og:description", content: product.description },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product } = Route.useLoaderData();
  const { add } = useCart();
  const [size, setSize] = useState<SizeId>("30x40");
  const [frame, setFrame] = useState<FrameId>("preta");
  const [quantity, setQuantity] = useState(1);
  const [visualizerOpen, setVisualizerOpen] = useState(false);

  const price = priceFor(product.price, size);
  const sizeLabel = SIZES.find((s) => s.id === size)?.label ?? "";
  const frameLabel = FRAMES.find((f) => f.id === frame)?.label ?? "";
  const upsell = product.pairsWith.map(getProduct).filter(Boolean).slice(0, 2);

  return (
    <>
      <section className="container-x py-10 lg:py-16">
        <nav className="mb-8 text-xs text-muted-foreground">
          <Link to="/quadros" className="hover:text-foreground">
            Quadros
          </Link>
          <span className="mx-2">/</span>
          <span>{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
          <ProductGallery image={product.image} name={product.name} />

          <div className="min-w-0">
            <p className="eyebrow">{product.tagline}</p>
            <h1 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.02]">{product.name}</h1>
            <p className="mt-5 text-xl">{formatBRL(price)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{installments(price)}</p>
            <p className="mt-6 text-sm text-muted-foreground">{product.description}</p>

            <div className="mt-8">
              <p className="eyebrow">Tamanho</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSize(s.id)}
                    className={`h-11 border px-4 text-xs transition-colors ${
                      size === s.id
                        ? "border-foreground bg-primary text-primary-foreground"
                        : "border-border hover:border-foreground"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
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

            <div className="mt-6">
              <p className="eyebrow">Quantidade</p>
              <div className="mt-3 inline-flex items-center border border-border">
                <button
                  type="button"
                  aria-label="Diminuir"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-11 w-11"
                >
                  −
                </button>
                <span className="w-8 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  aria-label="Aumentar"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="h-11 w-11"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-3">
              <button
                type="button"
                onClick={() =>
                  add(
                    {
                      id: `${product.slug}:${size}:${frame}`,
                      name: product.name,
                      image: product.image,
                      size: sizeLabel,
                      frame: frameLabel,
                      price,
                    },
                    quantity,
                  )
                }
                className="h-12 w-full bg-primary text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
              >
                Adicionar ao carrinho
              </button>
              <button
                type="button"
                onClick={() => setVisualizerOpen(true)}
                className="h-12 w-full border border-foreground text-xs uppercase tracking-[0.16em] transition-colors hover:bg-accent"
              >
                Ver no meu banheiro
              </button>
            </div>
          </div>
        </div>

        {upsell.length > 0 && (
          <div className="mt-20 border-t border-border pt-12">
            <h2 className="text-[clamp(1.5rem,4vw,2.25rem)] leading-tight">
              Ele não precisa ficar sozinho.
            </h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              {upsell.map((item) => (
                <article key={item!.slug} className="grid grid-cols-[96px_minmax(0,1fr)] gap-5">
                  <Link to="/produto/$slug" params={{ slug: item!.slug }} className="bg-canvas p-2">
                    <Framed src={item!.image} alt={item!.name} ratio={3 / 4} />
                  </Link>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl">{item!.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{formatBRL(item!.price)}</p>
                    <button
                      type="button"
                      onClick={() =>
                        add({
                          id: `${item!.slug}:30x40:preta`,
                          name: item!.name,
                          image: item!.image,
                          size: "30×40 cm",
                          frame: "Moldura preta",
                          price: priceFor(item!.price, "30x40"),
                        })
                      }
                      className="mt-4 inline-flex h-10 items-center border border-foreground px-5 text-xs uppercase tracking-[0.14em] transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      Levar o conjunto
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      <Benefits />

      <RoomVisualizer
        open={visualizerOpen}
        onClose={() => setVisualizerOpen(false)}
        artImage={product.image}
        artName={product.name}
        size={size}
        onSizeChange={setSize}
      />
    </>
  );
}
