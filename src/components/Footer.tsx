import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center border border-foreground text-[10px] leading-none">
              O
            </span>
            <span className="font-display text-lg leading-none">Obras Menores</span>
          </div>
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Uma galeria séria vendendo coisas nada sérias. Feito no Brasil.
          </p>
        </div>
        <div>
          <p className="eyebrow">Loja</p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/quadros" className="hover:text-foreground">
                Quadros
              </Link>
            </li>
            <li>
              <Link to="/kits" className="hover:text-foreground">
                Kits
              </Link>
            </li>
            <li>
              <Link to="/pets" className="hover:text-foreground">
                Retratos de Pet
              </Link>
            </li>
            <li>
              <Link to="/personalizados" className="hover:text-foreground">
                Personalizados
              </Link>
            </li>
            <li>
              <Link to="/presentes" className="hover:text-foreground">
                Presentes
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Ajuda</p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Entrega em todo o Brasil</li>
            <li>Trocas em até 7 dias</li>
            <li>Pagamento seguro</li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Contato</p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>ola@obrasmenores.com.br</li>
            <li>São Paulo · SP</li>
          </ul>
        </div>
      </div>
      <div className="container-x flex flex-col gap-2 border-t border-border py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} Obras Menores</span>
        <span>Arte clássica. Humor questionável.</span>
      </div>
    </footer>
  );
}
