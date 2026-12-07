import { useCart } from "@/lib/cart";
import { formatBRL, type Kit } from "@/lib/catalog";

export function KitCard({ kit }: { kit: Kit }) {
  const { add } = useCart();

  return (
    <article className="min-w-0">
      <div className="overflow-hidden bg-canvas">
        <img
          src={kit.image}
          alt={`${kit.name} em um lavabo`}
          loading="lazy"
          decoding="async"
          width={1200}
          height={900}
          className="aspect-4/3 w-full object-cover"
        />
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <h3 className="font-display text-2xl leading-tight">{kit.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{kit.description}</p>
          <p className="mt-3 text-sm">{formatBRL(kit.price)}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            add({
              id: `kit:${kit.slug}`,
              name: kit.name,
              image: kit.image,
              size: `${kit.count} quadros · 30×40 cm`,
              frame: "Moldura preta",
              price: kit.price,
            })
          }
          className="inline-flex h-11 items-center justify-center border border-foreground px-6 text-xs uppercase tracking-[0.14em] transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Adicionar
        </button>
      </div>
    </article>
  );
}
