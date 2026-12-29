import { ReservatorioId } from "@/interfaces/interface";

export interface Reservatorio {
  id: ReservatorioId;
  rota: string;
  nome: string;
  titulo: string;
  latitude: number;
  longitude: number;
}

export const RESERVATORIOS: Record<ReservatorioId, Reservatorio> = {
  santaMaria: {
    id: "santaMaria",
    rota: "/santa-maria",
    nome: "Santa Maria",
    titulo: "Barragem de Santa Maria",
    latitude: -15.6747,
    longitude: -47.9798,
  },
  descoberto: {
    id: "descoberto",
    rota: "/descoberto",
    nome: "Descoberto",
    titulo: "Barragem do Descoberto",
    latitude: -15.7426,
    longitude: -48.2084,
  },
};

/** A página inicial trata dos dois reservatórios, mas a cena abre neste */
export const PADRAO = RESERVATORIOS.santaMaria;
