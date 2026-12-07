import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductGrid } from "@/components/ProductGrid";
import { Benefits } from "@/components/Benefits";
import { PRODUCTS } from "@/lib/catalog";

const title = "Presentes originais para quem tem banheiro — Obras Menores";
const description =
  "O presente que ninguém espera: quadros de arte clássica com humor para casa nova, amigo secreto ou banheiros sem personalidade.";

export const Route = createFileRoute("/presentes")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: PresentesPage,
});

function PresentesPage() {
  return (
    <>
      <section className="section">
        <div className="container-x">
          <p className="eyebrow">Presentes</p>
          <h1 className="mt-3 max-w-2xl text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.02]">
            O presente que ninguém espera.
          </h1>
          <p className="mt-4 max-w-lg text-muted-foreground">
            Casa nova, amigo secreto ou simplesmente alguém com um banheiro sem personalidade.
          </p>
          <div className="mt-12">
            <ProductGrid products={PRODUCTS.slice(0, 3)} />
          </div>
          <div className="mt-12 border-t border-border pt-10">
            <h2 className="font-display text-2xl">Quer algo ainda mais pessoal?</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Transforme a pessoa presenteada — ou o pet dela — em uma obra clássica.
            </p>
            <Link
              to="/personalizados"
              className="mt-6 inline-flex h-12 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.16em] text-primary-foreground"
            >
              Criar meu quadro
            </Link>
          </div>
        </div>
      </section>
      <Benefits />
    </>
  );
}
