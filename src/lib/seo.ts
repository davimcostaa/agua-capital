import { Dados } from "@/interfaces/interface";
import type { Metadata } from "next";
import { RESERVATORIOS, Reservatorio } from "./reservatorios";
import { FONTE_URL, SITE_URL } from "./site";

const NOME_SITE = "Água Capital";

/** Aparece ao mandar o link no WhatsApp e nas redes. Sem números, que ficariam velhos no cache deles. */
const IMAGEM = {
  url: "/compartilhar.jpg",
  width: 1200,
  height: 630,
  alt: "Régua de nível e a água de uma barragem, com o texto: Nível dos reservatórios do DF",
};

export function metadados(titulo: string, descricao: string, rota: string): Metadata {
  return {
    title: { absolute: titulo },
    description: descricao,
    alternates: { canonical: rota },
    openGraph: { type: "website", locale: "pt_BR", siteName: NOME_SITE, title: titulo, description: descricao, url: rota, images: [IMAGEM] },
    twitter: { card: "summary_large_image", title: titulo, description: descricao, images: [IMAGEM] },
  };
}

/** "28/12/2026" em aaaa-mm-dd */
export const dataIso = (data: string) => data.split("/").reverse().join("-");

/** Dados estruturados (schema.org): dizem ao buscador o que a página mede, onde e quando */
export function dadosEstruturados(
  titulo: string, rota: string, reservatorios: Reservatorio[], medicoes: Dados | null,
) {
  const url = SITE_URL + (rota === "/" ? "" : rota);
  const site = { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: NOME_SITE, url: SITE_URL, inLanguage: "pt-BR" };
  const lugares = reservatorios.map((r) => ({
    "@type": "Reservoir",
    "@id": `${SITE_URL}${r.rota}#reservatorio`,
    name: `Reservatório ${r.id === "descoberto" ? "do" : "de"} ${r.nome}`,
    alternateName: r.titulo,
    geo: { "@type": "GeoCoordinates", latitude: r.latitude, longitude: r.longitude },
    containedInPlace: { "@type": "AdministrativeArea", name: "Distrito Federal, Brasil" },
  }));
  const datas = medicoes ? reservatorios.map((r) => dataIso(medicoes[r.id].data)).sort() : [];
  const pagina = {
    "@type": "WebPage",
    "@id": `${url}#pagina`,
    url,
    name: titulo,
    inLanguage: "pt-BR",
    isPartOf: { "@id": site["@id"] },
    about: lugares.map((l) => ({ "@id": l["@id"] })),
    ...(datas.length && { dateModified: datas[datas.length - 1] }),
  };
  const medidas = medicoes && {
    "@type": "Dataset",
    "@id": `${url}#medicoes`,
    name: `${titulo}: medições`,
    description: "Volume útil, volume armazenado e cota dos reservatórios que abastecem o Distrito Federal, com a comparação de uma semana e de um ano antes.",
    url,
    isBasedOn: FONTE_URL,
    creator: { "@type": "Organization", name: "Agência Nacional de Águas e Saneamento Básico (ANA)", url: "https://www.gov.br/ana" },
    spatialCoverage: lugares.map((l) => ({ "@id": l["@id"] })),
    temporalCoverage: datas[datas.length - 1],
    variableMeasured: reservatorios.map((r) => ({
      "@type": "PropertyValue",
      name: `Volume útil: ${r.nome}`,
      value: medicoes[r.id].volumePorc,
      unitText: "%",
    })),
  };
  const trilha = rota !== "/" && {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Reservatórios do DF", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: reservatorios[0].titulo, item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [site, pagina, ...lugares, medidas, trilha].filter(Boolean) };
}

export const TODOS = [RESERVATORIOS.descoberto, RESERVATORIOS.santaMaria];
