import { useState } from "react";
import { Framed } from "@/components/Framed";
import heroLavabo from "@/assets/hero-lavabo.jpg";

type GalleryProps = {
  image: string;
  name: string;
};

export function ProductGallery({ image, name }: GalleryProps) {
  const views = [
    { id: "arte", label: "Arte", render: <PlainArt src={image} alt={name} /> },
    {
      id: "moldura",
      label: "Com moldura",
      render: <Framed src={image} alt={`${name} com moldura`} ratio={3 / 4} />,
    },
    { id: "ambiente", label: "No banheiro", render: <RoomShot /> },
    { id: "detalhe", label: "Detalhe", render: <DetailShot src={image} alt={name} /> },
  ];
  const [active, setActive] = useState(0);

  return (
    <div className="min-w-0">
      <div className="bg-canvas p-[6%]">{views[active]?.render}</div>
      <div className="mt-3 grid grid-cols-4 gap-3">
        {views.map((view, i) => (
          <button
            key={view.id}
            type="button"
            onClick={() => setActive(i)}
            aria-label={view.label}
            className={`min-w-0 border p-1 transition-colors ${
              i === active ? "border-foreground" : "border-border hover:border-foreground"
            }`}
          >
            <img
              src={view.id === "ambiente" ? heroLavabo : image}
              alt={view.label}
              loading="lazy"
              decoding="async"
              className="aspect-square w-full bg-canvas object-cover"
            />
            <span className="mt-1 block truncate text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              {view.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function PlainArt({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      width={900}
      height={1200}
      decoding="async"
      className="aspect-3/4 w-full bg-card object-cover"
    />
  );
}

function DetailShot({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="aspect-3/4 w-full overflow-hidden bg-card">
      <img
        src={src}
        alt={`Detalhe de ${alt}`}
        loading="lazy"
        decoding="async"
        className="h-full w-full scale-[2] object-cover"
      />
    </div>
  );
}

function RoomShot() {
  return (
    <img
      src={heroLavabo}
      alt="Quadros em um lavabo"
      loading="lazy"
      decoding="async"
      className="aspect-3/4 w-full bg-card object-cover"
    />
  );
}
