import artMona from "@/assets/art-mona.jpg";
import artImperador from "@/assets/art-imperador.jpg";
import artAnjo from "@/assets/art-anjo.jpg";
import artPerola from "@/assets/art-perola.jpg";
import artMajestade from "@/assets/art-majestade.jpg";
import artPensador from "@/assets/art-pensador.jpg";
import artPet from "@/assets/style-pet.jpg";
import kit2 from "@/assets/kit-2.jpg";
import kit3 from "@/assets/kit-3.jpg";
import heroLavabo from "@/assets/hero-lavabo.jpg";
import customBefore from "@/assets/custom-before.jpg";
import customAfter from "@/assets/custom-after.jpg";

export const images = {
  heroLavabo,
  kit2,
  kit3,
  customBefore,
  customAfter,
  artPet,
};

export type SizeId = "a4" | "30x40" | "40x60";

export type Size = {
  id: SizeId;
  label: string;
  /** width / height */
  ratio: number;
  /** acréscimo em centavos sobre o preço base */
  extra: number;
};

export const SIZES: Size[] = [
  { id: "a4", label: "A4 · 21×29,7 cm", ratio: 21 / 29.7, extra: 0 },
  { id: "30x40", label: "30×40 cm", ratio: 30 / 40, extra: 4000 },
  { id: "40x60", label: "40×60 cm", ratio: 40 / 60, extra: 9000 },
];

export const FRAMES = [
  { id: "preta", label: "Moldura preta" },
  { id: "natural", label: "Moldura madeira natural" },
] as const;

export type FrameId = (typeof FRAMES)[number]["id"];

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  /** preço base em centavos (tamanho A4) */
  price: number;
  image: string;
  pairsWith: string[];
};

export const PRODUCTS: Product[] = [
  {
    slug: "mona-respira-pela-boca",
    name: "Mona, respira pela boca",
    tagline: "Óleo sobre tela, paciência sobre limite",
    description:
      "A obra mais famosa do mundo finalmente reage ao que todos fingem não sentir. Impressão fine art em papel de algodão, com moldura discreta.",
    price: 12900,
    image: artMona,
    pairsWith: ["perola-do-banheiro", "anjo-do-mau-cheiro"],
  },
  {
    slug: "o-imperador-no-trono",
    name: "O Imperador no Trono",
    tagline: "Poder absoluto, privacidade nenhuma",
    description:
      "Um retrato solene de quem governa sentado. Perfeito para lavabos que precisam de autoridade.",
    price: 14900,
    image: artImperador,
    pairsWith: ["majestade-aconteceu-de-novo", "o-pensador"],
  },
  {
    slug: "anjo-do-mau-cheiro",
    name: "Anjo do Mau Cheiro",
    tagline: "Querubim em serviço de risco",
    description:
      "Um anjo barroco que já viu coisas demais. Humor discreto, execução clássica.",
    price: 12900,
    image: artAnjo,
    pairsWith: ["mona-respira-pela-boca", "perola-do-banheiro"],
  },
  {
    slug: "perola-do-banheiro",
    name: "Pérola do Banheiro",
    tagline: "Luz holandesa, ar irrespirável",
    description:
      "A moça do brinco de pérola em seu momento mais humano. Contraste profundo, moldura preta.",
    price: 12900,
    image: artPerola,
    pairsWith: ["mona-respira-pela-boca", "majestade-aconteceu-de-novo"],
  },
  {
    slug: "majestade-aconteceu-de-novo",
    name: "Majestade, aconteceu de novo",
    tagline: "Nobreza com um pequeno contratempo",
    description:
      "Um retrato aristocrático sobre a arte de disfarçar. Leque a postos.",
    price: 13900,
    image: artMajestade,
    pairsWith: ["o-imperador-no-trono", "perola-do-banheiro"],
  },
  {
    slug: "o-pensador",
    name: "O Pensador",
    tagline: "Ele não está filosofando",
    description:
      "A escultura mais reflexiva da história, finalmente no ambiente certo.",
    price: 13900,
    image: artPensador,
    pairsWith: ["o-imperador-no-trono", "anjo-do-mau-cheiro"],
  },
];

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export type Kit = {
  slug: string;
  name: string;
  description: string;
  price: number;
  image: string;
  count: number;
};

export const KITS: Kit[] = [
  {
    slug: "kit-2-quadros",
    name: "Kit 2 quadros",
    description: "Duas obras que se entendem bem na mesma parede.",
    price: 23900,
    image: kit2,
    count: 2,
  },
  {
    slug: "kit-3-quadros",
    name: "Kit 3 quadros",
    description: "Uma pequena galeria particular acima da pia.",
    price: 33900,
    image: kit3,
    count: 3,
  },
];

export const STYLES = [
  {
    id: "segura-o-nariz",
    name: "Segura o Nariz",
    description: "Retrato clássico tapando o nariz.",
    image: artMona,
  },
  {
    id: "realeza",
    name: "Realeza do Banheiro",
    description: "Você transformado em rei ou rainha.",
    image: customAfter,
  },
  {
    id: "o-trono",
    name: "O Trono",
    description: "Retrato majestoso e absurdamente importante.",
    image: artImperador,
  },
  {
    id: "renascentista",
    name: "Retrato Renascentista",
    description: "Estética clássica com humor mais discreto.",
    image: artPerola,
  },
  {
    id: "pet",
    name: "Pet no Banheiro",
    description: "Especial para cães e gatos.",
    image: artPet,
  },
] as const;

export const CUSTOM_BASE_PRICE = 18900;

export function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function installments(cents: number) {
  return `ou 3x de ${formatBRL(Math.round(cents / 3))} sem juros`;
}

export function priceFor(base: number, size: SizeId) {
  const s = SIZES.find((x) => x.id === size);
  return base + (s?.extra ?? 0);
}
