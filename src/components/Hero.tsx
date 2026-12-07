import { Link } from "@tanstack/react-router";
import heroLavabo from "@/assets/hero-lavabo.jpg";

export function Hero() {
  return (
    <section className="border-b border-border">
      <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-24">
        <div className="min-w-0">
          <p className="eyebrow">Galeria de banheiro · desde já</p>
          <h1 className="mt-5 text-[clamp(2.5rem,7vw,4.5rem)] leading-[0.95]">
            Seu banheiro está muito sério.
          </h1>
          <p className="mt-5 max-w-md text-base text-muted-foreground">
            Arte clássica. Humor questionável. Banheiros melhores.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/quadros"
              className="inline-flex h-12 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
            >
              Ver os quadros
            </Link>
            <Link
              to="/personalizados"
              className="inline-flex h-12 items-center justify-center border border-foreground px-8 text-xs uppercase tracking-[0.16em] transition-colors hover:bg-accent"
            >
              Criar o meu
            </Link>
          </div>
        </div>

        <div className="min-w-0">
          <img
            src={heroLavabo}
            alt="Lavabo minimalista com três quadros de moldura preta"
            width={1200}
            height={1400}
            fetchPriority="high"
            decoding="async"
            className="aspect-4/5 w-full bg-canvas object-cover"
          />
        </div>
      </div>
    </section>
  );
}
