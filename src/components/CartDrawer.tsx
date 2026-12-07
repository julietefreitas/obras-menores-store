import { X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatBRL } from "@/lib/catalog";

export function CartDrawer() {
  const { open, setOpen, items, remove, setQuantity, subtotal, count } = useCart();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Fechar carrinho"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-foreground/25"
      />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-xl">Carrinho ({count})</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar"
            className="flex h-10 w-10 items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {items.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Seu carrinho está vazio. Seu banheiro também.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.id} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 py-5">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="aspect-3/4 w-16 bg-canvas object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm">{item.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.size} · {item.frame}
                    </p>
                    {item.custom && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Produto personalizado · estilo {item.custom.styleName}
                        {item.custom.photoName ? ` · foto ${item.custom.photoName}` : ""}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex items-center border border-border">
                        <button
                          type="button"
                          aria-label="Diminuir"
                          onClick={() => setQuantity(item.id, item.quantity - 1)}
                          className="h-9 w-9 text-sm"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Aumentar"
                          onClick={() => setQuantity(item.id, item.quantity + 1)}
                          className="h-9 w-9 text-sm"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm">{formatBRL(item.price * item.quantity)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      className="mt-2 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-border px-5 py-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatBRL(subtotal)}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Frete calculado na finalização.</p>
          <button
            type="button"
            disabled={items.length === 0}
            className="mt-4 h-12 w-full bg-primary text-xs uppercase tracking-[0.16em] text-primary-foreground disabled:opacity-40"
          >
            Finalizar compra
          </button>
        </div>
      </aside>
    </div>
  );
}
