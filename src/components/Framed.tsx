import { cn } from "@/lib/utils";

type FramedProps = {
  src: string;
  alt: string;
  className?: string | undefined;
  ratio?: number | undefined;
  eager?: boolean | undefined;
  frame?: "preta" | "natural";
};

/** Arte dentro de uma moldura fina, com passe-partout. */
export function Framed({ src, alt, className, ratio, eager, frame = "preta" }: FramedProps) {
  return (
    <div
      className={cn(
        "w-full p-[2.5%]",
        frame === "preta" ? "bg-frame" : "bg-accent-foreground/20",
        className,
      )}
      style={ratio ? { aspectRatio: String(ratio) } : undefined}
    >
      <div className="h-full w-full bg-card p-[6%]">
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}
