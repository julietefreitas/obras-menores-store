import { createFileRoute } from "@tanstack/react-router";
import { KitCard } from "@/components/KitCard";
import { Benefits } from "@/components/Benefits";
import { KITS } from "@/lib/catalog";

const title = "Kits de quadros para lavabo — Obras Menores";
const description =
  "Kits de 2 ou 3 quadros para montar uma pequena galeria particular no seu banheiro. Combinações prontas, moldura preta.";

export const Route = createFileRoute("/kits")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: KitsPage,
});

function KitsPage() {
  return (
    <>
      <section className="section">
        <div className="container-x">
          <p className="eyebrow">Kits</p>
          <h1 className="mt-3 text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.02]">Melhores juntos.</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Monte sua própria galeria particular.
          </p>
          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
            {KITS.map((kit) => (
              <KitCard key={kit.slug} kit={kit} />
            ))}
          </div>
        </div>
      </section>
      <Benefits />
    </>
  );
}
