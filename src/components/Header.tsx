import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/lib/cart";

const NAV = [
  { to: "/quadros", label: "Quadros" },
  { to: "/pets", label: "Pets" },
  { to: "/personalizados", label: "Personalizados" },
  { to: "/kits", label: "Kits" },
] as const;

export function Header() {
  const { count, setOpen } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [term, setTerm] = useState("");
  const navigate = useNavigate();

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearchOpen(false);
    setMenuOpen(false);
    navigate({ to: "/quadros", search: term ? { q: term } : {} });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="container-x grid h-14 grid-cols-[auto_1fr_auto] items-center gap-4 md:h-16">
        <Link to="/" className="flex min-w-0 items-center gap-2" onClick={() => setMenuOpen(false)}>
          <span className="grid h-6 w-6 shrink-0 place-items-center border border-foreground text-[10px] leading-none">
            O
          </span>
          <span className="truncate font-display text-lg leading-none tracking-tight">
            Obras Menores
          </span>
        </Link>

        <nav className="hidden justify-center gap-8 text-sm md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            aria-label="Buscar"
            onClick={() => setSearchOpen((v) => !v)}
            className="hidden h-10 w-10 items-center justify-center text-foreground/80 transition-colors hover:text-foreground md:flex"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Abrir carrinho"
            onClick={() => setOpen(true)}
            className="relative flex h-10 w-10 items-center justify-center text-foreground/80 transition-colors hover:text-foreground"
          >
            <ShoppingBag className="h-4 w-4" />
            {count > 0 && (
              <span className="absolute right-1 top-1 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">
                {count}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label="Abrir menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="hidden border-t border-border md:block">
          <form onSubmit={submitSearch} className="container-x flex h-14 items-center gap-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscar quadros…"
              className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </form>
        </div>
      )}

      {menuOpen && (
        <div className="border-t border-border md:hidden">
          <nav className="container-x flex flex-col py-2">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="border-b border-border py-4 text-sm last:border-0"
              >
                {item.label}
              </Link>
            ))}
            <form onSubmit={submitSearch} className="flex items-center gap-3 py-4">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Buscar quadros…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </form>
          </nav>
        </div>
      )}
    </header>
  );
}
