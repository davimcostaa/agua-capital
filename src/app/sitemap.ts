import { obterMedicoes } from "@/lib/dados";
import { dataIso, TODOS } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

export const revalidate = 1800;

/** A data de cada página é a da medição que ela mostra */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const medicoes = await obterMedicoes();
  const paginas = TODOS.map((r) => ({
    url: SITE_URL + r.rota,
    lastModified: medicoes ? dataIso(medicoes[r.id].data) : undefined,
  }));
  const datas = paginas.flatMap((p) => p.lastModified ?? []).sort();
  return [{ url: SITE_URL, lastModified: datas[datas.length - 1] }, ...paginas];
}
