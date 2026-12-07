const ITEMS = [
  { title: "Produzido no Brasil", text: "Impressão fine art e montagem nacional." },
  { title: "Pronto para pendurar", text: "Sai da caixa direto para a parede." },
  { title: "Embalagem protegida", text: "Cantoneiras e reforço em todo envio." },
  { title: "Pagamento seguro", text: "Pix, boleto e cartão em até 3x." },
];

export function Benefits() {
  return (
    <section className="border-y border-border bg-canvas">
      <div className="container-x grid grid-cols-2 gap-x-6 gap-y-8 py-12 lg:grid-cols-4">
        {ITEMS.map((item) => (
          <div key={item.title} className="min-w-0">
            <h3 className="text-sm font-medium tracking-tight">{item.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
