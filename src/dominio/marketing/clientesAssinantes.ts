export interface ClienteAssinante {
  readonly id: string;
  readonly nome: string;
  readonly segmento?: string;
  readonly cidade?: string;
  readonly logoSrc: string;
}

export const CLIENTES_ASSINANTES: readonly ClienteAssinante[] = [
  {
    id: "cardim-castro",
    nome: "Cardim & Castro",
    segmento: "Advocacia",
    cidade: "Cabo Frio · RJ",
    logoSrc: "/midias-demonstracao/logo-cardim-castro.avif",
  },
  {
    id: "casa-da-luta",
    nome: "Casa da Luta",
    segmento: "Academia & Artes Marciais",
    cidade: "Cabo Frio · RJ",
    logoSrc: "/midias-demonstracao/logo-casa-da-luta.jpg",
  },
  {
    id: "pousada-velas-do-forte",
    nome: "Pousada Velas do Forte",
    segmento: "Hotelaria",
    cidade: "Cabo Frio · RJ",
    logoSrc: "/midias-demonstracao/logo-pousada-velas-do-forte.jpg",
  },
  {
    id: "garagem-88",
    nome: "Garagem 88",
    segmento: "Automotivo",
    cidade: "Cabo Frio · RJ",
    logoSrc: "/midias-demonstracao/logo-garage88.png",
  },
  {
    id: "petstop",
    nome: "PETSTOP",
    segmento: "Pet Shop",
    cidade: "Cabo Frio · RJ",
    logoSrc: "/midias-demonstracao/logo-petstop.jpg",
  },
  {
    id: "cozi-mais",
    nome: "Cozi+",
    segmento: "Café & Cozinha",
    cidade: "Cabo Frio · RJ",
    logoSrc: "/midias-demonstracao/logo-cozi-mais.jpg",
  },
];

