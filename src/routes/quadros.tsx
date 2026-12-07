import { createFileRoute } from "@tanstack/react-router";
import { ProductGrid } from "@/components/ProductGrid";
import { Benefits } from "@/components/Benefits";
import { PRODUCTS } from "@/lib/catalog";

const title = "Quadros para banheiro — Obras Menores";
const description =
  "Catálogo completo de quadros com arte clássica e humor para banheiros e lavabos. Impressão fine art, moldura preta e pronto para pendurar.";

export const Route = createFileRoute("/quadros")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const raw = search["q"];
    return typeof raw === "string" && raw ? { q: raw } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: QuadrosPage,
});

function QuadrosPage() {
  const q = Route.useSearch().q;
  const term = (q ?? "").toLowerCase().trim();
  const products = term
    ? PRODUCTS.filter((p) => `${p.name} ${p.tagline}`.toLowerCase().includes(term))
    : PRODUCTS;

  return (
    <>
      <section className="section">
        <div className="container-x">
          <p className="eyebrow">Catálogo</p>
          <h1 className="mt-3 max-w-2xl text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.02]">
            Quadros para paredes que precisam de assunto.
          </h1>
          {term && (
            <p className="mt-4 text-sm text-muted-foreground">
              {products.length} resultado(s) para “{q}”.
            </p>
          )}
          <div className="mt-12">
            {products.length > 0 ? (
              <ProductGrid products={products} />
            ) : (
              <p className="text-sm text-muted-foreground">Nada encontrado por aqui.</p>
            )}
          </div>
        </div>
      </section>
      <Benefits />
    </>
  );
}
