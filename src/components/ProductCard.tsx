import { Link } from "@tanstack/react-router";
import { Framed } from "@/components/Framed";
import { formatBRL, type Product } from "@/lib/catalog";

export function ProductCard({ product, eager }: { product: Product; eager?: boolean }) {
  return (
    <article className="group min-w-0">
      <Link
        to="/produto/$slug"
        params={{ slug: product.slug }}
        className="block bg-canvas p-[8%] transition-colors hover:bg-accent"
      >
        <Framed src={product.image} alt={product.name} ratio={3 / 4} eager={eager} />
      </Link>
      <div className="mt-4 min-w-0">
        <h3 className="truncate font-display text-lg leading-snug">
          <Link to="/produto/$slug" params={{ slug: product.slug }}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">A partir de A4 · moldura clássica</p>
        <p className="mt-2 text-sm">{formatBRL(product.price)}</p>
        <Link
          to="/produto/$slug"
          params={{ slug: product.slug }}
          className="mt-3 inline-flex h-10 w-full items-center justify-center border border-foreground px-4 text-xs uppercase tracking-[0.14em] transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Comprar
        </Link>
      </div>
    </article>
  );
}
