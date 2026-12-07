import { STYLES } from "@/lib/catalog";

type StyleSelectorProps = {
  value: string | null;
  onChange: (id: string) => void;
};

export function StyleSelector({ value, onChange }: StyleSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {STYLES.map((style) => {
        const active = value === style.id;
        return (
          <button
            key={style.id}
            type="button"
            onClick={() => onChange(style.id)}
            aria-pressed={active}
            className={`min-w-0 border p-2 text-left transition-colors ${
              active ? "border-foreground bg-accent" : "border-border hover:border-foreground"
            }`}
          >
            <img
              src={style.image}
              alt={style.name}
              loading="lazy"
              decoding="async"
              className="aspect-3/4 w-full bg-canvas object-cover"
            />
            <span className="mt-2 block truncate text-sm">{style.name}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{style.description}</span>
          </button>
        );
      })}
    </div>
  );
}
