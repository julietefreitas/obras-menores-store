import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Camera, X, Crown, Palette, Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { optimizeImageForGeneration } from "@/lib/optimize-image";
import { Benefits } from "@/components/Benefits";

// Assets
import beforeImg from "@/assets/before-after-original.jpeg";
import afterImg from "@/assets/before-after-art.png";
import petRenaissance1 from "@/assets/pet-renaissance-1.jpg";
import petEgypt1 from "@/assets/pet-egypt-1.jpg";
import petPopart1 from "@/assets/pet-popart-1.jpg";
import petPrince1 from "@/assets/pet-prince-1.jpg";
import petMemorial1 from "@/assets/pet-memorial-1.jpg";
import petRetratoClean1 from "@/assets/pet-retrato-clean-1.jpg";
import roomBg from "@/assets/room-bg.jpg";
import testimonialMarcelo from "@/assets/testimonial-marcelo.jpeg";
import testimonialSara from "@/assets/testimonial-sara.jpeg";

export type ArtStyle = "renaissance" | "egyptian" | "pop_art" | "baroque" | "prince" | "rock_star" | "memorial" | "retrato_clean";
export type PetGender = "macho" | "femea";
type AppState = "landing" | "loading" | "result";

const styles = [
  { id: "renaissance" as ArtStyle, label: "Quadro Renascentista", emoji: "👑", buttonClass: "bg-primary text-primary-foreground" },
  { id: "retrato_clean" as ArtStyle, label: "Retrato Clean", emoji: "✨", buttonClass: "bg-gradient-to-r from-[#e8e8e8] to-[#b8b8b8] text-neutral-900" },
  { id: "prince" as ArtStyle, label: "Príncipe / Princesa", emoji: "👸", buttonClass: "bg-gradient-to-r from-[#7b2d8e] to-[#c0392b] text-white" },
  { id: "memorial" as ArtStyle, label: "Memorial 🕊️", emoji: "🕊️", buttonClass: "bg-gradient-to-r from-[#6b7b8d] to-[#3a5a7c] text-white" },
  { id: "egyptian" as ArtStyle, label: "Egípcio", emoji: "🏛️", buttonClass: "bg-gradient-to-r from-[#c5a028] to-[#8b6914] text-white" },
  { id: "pop_art" as ArtStyle, label: "Pop Art", emoji: "🎨", buttonClass: "bg-gradient-to-r from-[#e91e63] to-[#ff9800] text-white" },
];

const galleryItems = [
  { src: petRenaissance1, label: "O Nobre", style: "Renascentista" },
  { src: petRetratoClean1, label: "Retrato Clean", style: "Clean" },
  { src: petPrince1, label: "A Realeza", style: "Príncipe" },
  { src: petMemorial1, label: "Eterno Anjo", style: "Memorial" },
  { src: petEgypt1, label: "O Faraó", style: "Egípcio" },
  { src: petPopart1, label: "O Pop Star", style: "Pop Art" },
];

const testimonials = [
  { name: "Ana Clara", pet: "Luna (Golden)", text: "Ficou INCRÍVEL! Minha cachorra parece uma rainha de verdade. Já encomendei outro pro meu gato.", stars: 5 },
  { name: "Rafael S.", pet: "Thor (Bulldog)", text: "Presente perfeito pra minha mãe. Ela amou o quadro do Thor vestido de general! Qualidade surreal.", stars: 5 },
  { name: "Mariana L.", pet: "Mimi (Gata)", text: "Qualidade absurda, parece pintura de verdade. Super rápido o processo todo. Amei!", stars: 5 },
  { name: "Carlos M.", pet: "Bob (Labrador)", text: "Fiz o memorial do meu Bob e chorei de emoção. Um quadro que guardo pra sempre. 🕊️", stars: 5 },
];

const sizes = [
  { label: "15×20cm", price: 89.9, priceLabel: "R$ 89,90", ref: "📘 Tamanho de um livro", scale: 0.4 },
  { label: "30×40cm", price: 169.9, priceLabel: "R$ 169,90", ref: "🖼️ Ideal para destaque", scale: 0.55, badge: "⭐ Mais escolhido" },
  { label: "40×60cm", price: 269.9, priceLabel: "R$ 269,90", ref: "🪟 Tamanho de pôster", scale: 0.75 },
  { label: "60×90cm", price: 499, priceLabel: "R$ 499,00", ref: "🏛️ Impacto de galeria", scale: 1 },
];

const frameColors = [
  { label: "Tabaco", color: "hsl(25 35% 28%)" },
  { label: "Branco", color: "hsl(0 0% 95%)" },
  { label: "Preto", color: "hsl(0 0% 10%)" },
];

const YAMPI_CHECKOUT_LINKS: Record<string, Record<string, string>> = {
  "15×20cm": { Tabaco: "https://pets-reais.pay.yampi.com.br/r/MMBHDCGFAL", Branco: "https://pets-reais.pay.yampi.com.br/r/6O1T35GYMP", Preto: "https://pets-reais.pay.yampi.com.br/r/99LD4KEOQS" },
  "30×40cm": { Tabaco: "https://pets-reais.pay.yampi.com.br/r/B6X1CJYJAG", Branco: "https://pets-reais.pay.yampi.com.br/r/7DC0MQSL9E", Preto: "https://pets-reais.pay.yampi.com.br/r/BP5ODJW0Q3" },
  "40×60cm": { Tabaco: "https://pets-reais.pay.yampi.com.br/r/LDS4TPD7XW", Branco: "https://pets-reais.pay.yampi.com.br/r/DLSXE4QWE9", Preto: "https://pets-reais.pay.yampi.com.br/r/2RQ268HKLG" },
  "60×90cm": { Tabaco: "https://pets-reais.pay.yampi.com.br/r/33LU82D91G", Branco: "https://pets-reais.pay.yampi.com.br/r/2LTNLZ97AJ", Preto: "https://pets-reais.pay.yampi.com.br/r/IFGK3ENS58" },
};

const title = "Retratos de Pet — Obras Menores";
const description = "Transforme seu pet em uma obra de arte renascentista. Envie uma foto, veja a prévia grátis e receba seu quadro em casa.";

export const Route = createFileRoute("/pets")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: PetsPage,
});

function PetsPage() {
  const [appState, setAppState] = useState<AppState>("landing");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | undefined>();
  const [petName, setPetName] = useState("");
  const [petGender, setPetGender] = useState<PetGender>("macho");
  const [selectedSize, setSelectedSize] = useState(1);
  const [selectedFrame, setSelectedFrame] = useState(2);
  const inputRef = useRef<HTMLInputElement>(null);
  const postUploadRef = useRef<HTMLDivElement>(null);

  useEffect(() => { trackEvent("page_view_pets"); }, []);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setPreview(URL.createObjectURL(file));
    setSelectedFile(file);
    setTimeout(() => postUploadRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }, []);

  const handleGenerate = async (style: ArtStyle) => {
    if (!selectedFile) return;
    setAppState("loading");
    trackEvent("generation_started", { style, petName, petGender });

    try {
      const optimizedFile = await optimizeImageForGeneration(selectedFile);
      const formData = new FormData();
      formData.append("image", optimizedFile);
      formData.append("style", style);
      formData.append("mode", "pet");
      if (petName) formData.append("pet_name", petName);
      formData.append("pet_gender", petGender);

      const { data, error } = await supabase.functions.invoke("generate-portrait", { body: formData });
      if (error) throw error;
      if (data?.image_url) {
        setGeneratedImageUrl(data.image_url);
        setAppState("result");
      } else {
        throw new Error("Nenhuma imagem retornada");
      }
    } catch (err) {
      console.error("Error generating portrait:", err);
      setAppState("landing");
    }
  };

  const clearPreview = () => {
    setPreview(null);
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleBuy = () => {
    const size = sizes[selectedSize];
    const frame = frameColors[selectedFrame];
    if (!size || !frame) return;
    const link = YAMPI_CHECKOUT_LINKS[size.label]?.[frame.label];
    if (link) window.open(link, "_blank");
  };

  // Loading state
  if (appState === "loading") {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center gap-6 px-4">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }} className="h-12 w-12 rounded-full border-2 border-primary border-t-transparent" />
        <p className="font-display text-xl">Transformando seu pet em arte...</p>
        <p className="text-sm text-muted-foreground">Isso pode levar até 30 segundos</p>
      </div>
    );
  }

  // Result state
  if (appState === "result" && generatedImageUrl) {
    return (
      <>
        <section className="section">
          <div className="container-x max-w-2xl">
            <p className="eyebrow text-center">Resultado</p>
            <h1 className="mt-3 text-center text-[clamp(2rem,5vw,3rem)] leading-[1.02]">
              {petName ? `${petName} virou arte!` : "Seu pet virou arte!"}
            </h1>

            <div className="mt-8 overflow-hidden border border-border">
              <img src={generatedImageUrl} alt="Retrato artístico do pet" className="w-full" />
            </div>

            {/* Size & frame selector */}
            <div className="mt-8 space-y-6">
              <div>
                <p className="eyebrow">Tamanho</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {sizes.map((s, i) => (
                    <button key={s.label} type="button" onClick={() => setSelectedSize(i)}
                      className={`flex flex-col items-center gap-1 border p-3 text-xs transition-colors ${selectedSize === i ? "border-foreground bg-accent" : "border-border hover:border-foreground"}`}>
                      <span className="font-medium">{s.label}</span>
                      <span className="text-muted-foreground">{s.priceLabel}</span>
                      {s.badge && <span className="mt-1 text-[10px] text-primary">{s.badge}</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="eyebrow">Moldura</p>
                <div className="mt-3 flex gap-3">
                  {frameColors.map((f, i) => (
                    <button key={f.label} type="button" onClick={() => setSelectedFrame(i)}
                      className={`flex items-center gap-2 border px-4 py-2 text-xs transition-colors ${selectedFrame === i ? "border-foreground bg-accent" : "border-border hover:border-foreground"}`}>
                      <span className="inline-block h-4 w-4 rounded-full border border-border" style={{ backgroundColor: f.color }} />
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-6">
                <p className="text-2xl">{sizes[selectedSize]?.priceLabel}</p>
                <p className="mt-1 text-xs text-muted-foreground">ou 3x de R$ {((sizes[selectedSize]?.price ?? 0) / 3).toFixed(2).replace(".", ",")} sem juros</p>
              </div>

              <div className="grid gap-3">
                <button type="button" onClick={handleBuy}
                  className="h-12 w-full bg-primary text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90">
                  Comprar meu quadro
                </button>
                <button type="button" onClick={() => { setAppState("landing"); setGeneratedImageUrl(undefined); clearPreview(); }}
                  className="h-12 w-full border border-foreground text-xs uppercase tracking-[0.16em] transition-colors hover:bg-accent">
                  Gerar outra arte
                </button>
              </div>
            </div>
          </div>
        </section>
        <Benefits />
      </>
    );
  }

  // Landing state
  return (
    <>
      {/* Hero */}
      <section className="section">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="eyebrow">Patas Reais · retratos de pet</p>
            <h1 className="mt-5 text-[clamp(2.5rem,7vw,4.5rem)] leading-[0.95]">
              Veja seu pet virar arte.
            </h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground">
              Envie uma foto, veja sua arte grátis e, se amar o resultado, receba seu quadro em casa.
            </p>
            <div className="mt-8">
              {!preview ? (
                <>
                  <label htmlFor="pet-file-input"
                    className="inline-flex h-12 cursor-pointer items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90">
                    📸 Enviar foto do meu pet
                  </label>
                  <input id="pet-file-input" ref={inputRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFile(file); }} />
                  <p className="mt-3 text-xs text-muted-foreground">⚡ Prévia grátis em segundos · Você decide depois se quer o quadro</p>
                </>
              ) : (
                <div ref={postUploadRef} className="space-y-4">
                  <div className="relative overflow-hidden border border-border bg-canvas">
                    <img src={preview} alt="Sua foto" className="w-full max-h-64 object-contain" />
                    <button onClick={clearPreview} className="absolute right-2 top-2 bg-background/80 p-1.5 transition-colors hover:bg-background" aria-label="Trocar foto">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div>
                    <label htmlFor="pet-name-input" className="text-sm text-muted-foreground">Nome do pet <span className="text-xs">(opcional)</span></label>
                    <input id="pet-name-input" type="text" value={petName} onChange={(e) => setPetName(e.target.value)} placeholder="Ex: Luna, Thor, Mel..."
                      className="mt-1 w-full border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground placeholder:text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Sexo do pet</p>
                    <div className="mt-1 flex gap-2">
                      {(["macho", "femea"] as const).map((g) => (
                        <button key={g} type="button" onClick={() => setPetGender(g)}
                          className={`flex-1 border py-2.5 text-sm transition-colors ${petGender === g ? "border-foreground bg-primary text-primary-foreground" : "border-border hover:border-foreground"}`}>
                          {g === "macho" ? "♂️ Macho" : "♀️ Fêmea"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="eyebrow mt-4">Escolha o estilo</p>
                  <div className="grid gap-2">
                    {styles.map((style) => (
                      <button key={style.id} type="button" onClick={() => handleGenerate(style.id)}
                        className={`w-full ${style.buttonClass} py-3.5 text-sm font-medium transition-opacity hover:opacity-90`}>
                        <span className="mr-2">{style.emoji}</span>{style.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Before/after */}
          <div className="min-w-0 grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Foto</span>
              <img src={beforeImg} alt="Foto original do pet" className="aspect-square w-full bg-canvas object-cover" />
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs uppercase tracking-[0.12em] font-medium">Arte</span>
              <img src={afterImg} alt="Retrato artístico do pet" className="aspect-square w-full bg-canvas object-cover border border-foreground" />
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="section border-t border-border">
        <div className="container-x">
          <p className="eyebrow">Galeria de estilos</p>
          <h2 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.02]">Escolha o estilo do seu pet</h2>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {galleryItems.map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="group relative overflow-hidden bg-canvas">
                <img src={item.src} alt={item.label} className="aspect-[3/4] w-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                  <p className="font-display text-sm text-white">{item.label}</p>
                  <p className="text-xs text-white/70">{item.style}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section border-t border-border">
        <div className="container-x max-w-2xl">
          <p className="eyebrow text-center">Como funciona</p>
          <h2 className="mt-3 text-center text-[clamp(2rem,5vw,3rem)] leading-[1.02]">Simples como um passeio no parque</h2>
          <div className="mt-12 grid gap-8">
            {[
              { step: "01", title: "Envie uma foto", desc: "Pode ser do celular mesmo. Quanto melhor a iluminação, mais incrível o resultado." },
              { step: "02", title: "Escolha o estilo", desc: "Renascentista, Pop Art, Memorial... seu pet, sua regra." },
              { step: "03", title: "Veja a prévia grátis", desc: "A IA gera sua arte em segundos. Não curtiu? Gere outra, sem custo." },
              { step: "04", title: "Receba em casa", desc: "Quadro com moldura premium, embalagem reforçada, pronto para a parede." },
            ].map((item) => (
              <div key={item.step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-5">
                <span className="font-display text-3xl text-muted-foreground">{item.step}</span>
                <div>
                  <h3 className="font-display text-xl">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Room mockup */}
      <section className="section border-t border-border">
        <div className="container-x max-w-2xl text-center">
          <p className="eyebrow">Na sua parede</p>
          <h2 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.02]">Veja como fica na sua casa</h2>
          <div className="relative mt-8 overflow-hidden">
            <img src={roomBg} alt="Ambiente decorado" className="aspect-[4/3] w-full bg-canvas object-cover" loading="lazy" />
            <div className="absolute left-1/2 top-[12%] w-[35%] -translate-x-1/2">
              <div className="bg-foreground/90 p-[6px]">
                <img src={petRenaissance1} alt="Retrato emoldurado" className="aspect-[3/4] w-full object-cover" loading="lazy" />
              </div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 text-center text-xs">
            <div><p className="font-medium">Moldura</p><p className="text-muted-foreground">Madeira Pinus</p></div>
            <div><p className="font-medium">Impressão</p><p className="text-muted-foreground">Fine Art Premium</p></div>
            <div><p className="font-medium">Acabamento</p><p className="text-muted-foreground">Vidro protetor</p></div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section border-t border-border">
        <div className="container-x max-w-2xl">
          <p className="eyebrow text-center">Depoimentos</p>
          <h2 className="mt-3 text-center text-[clamp(2rem,5vw,3rem)] leading-[1.02]">O que nossos clientes dizem</h2>
          <div className="mt-12 grid gap-6">
            {testimonials.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="border border-border p-5">
                <div className="flex gap-1 text-primary">{"★".repeat(t.stars)}</div>
                <p className="mt-3 text-sm">{t.text}</p>
                <p className="mt-3 text-xs text-muted-foreground">{t.name} · {t.pet}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="section border-t border-border">
        <div className="container-x max-w-2xl">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { title: "Garantia de satisfação", desc: "Não amou? Refazemos grátis." },
              { title: "Entrega Brasil todo", desc: "Rastreio e embalagem reforçada." },
              { title: "Prévias ilimitadas", desc: "Gere quantas quiser antes de comprar." },
              { title: "Pagamento seguro", desc: "PIX, cartão ou boleto." },
            ].map((item, i) => (
              <div key={i} className="border border-border p-4 text-center">
                <p className="text-xs font-medium">{item.title}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section border-t border-border">
        <div className="container-x max-w-2xl text-center">
          <h2 className="text-[clamp(2rem,5vw,3rem)] leading-[1.02]">Pronto pra eternizar seu pet?</h2>
          <p className="mt-4 text-muted-foreground">Prévia grátis. Sem compromisso. Se não amar, refazemos.</p>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="mt-8 inline-flex h-12 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90">
            Começar agora
          </button>
        </div>
      </section>

      <Benefits />

      {/* WhatsApp FAB */}
      <a href="https://wa.me/5521999055744?text=Ol%C3%A1!%20Tenho%20uma%20d%C3%BAvida%20sobre%20os%20retratos%20de%20pet."
        target="_blank" rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg transition-transform hover:scale-110"
        aria-label="WhatsApp">
        <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </>
  );
}
