import { Clima, Dados } from "@/interfaces/interface";
import { cache } from "react";
import { buscarMedicoes } from "./ana";
import { buscarClima } from "./clima";

/**
 * Medições para o HTML das páginas. Se a ANA falhar numa atualização, o erro sobe e o
 * Next mantém no ar a última página boa. No build não há página anterior: ela sai sem
 * os números, e o navegador os busca.
 */
export const obterMedicoes = cache(async (): Promise<Dados | null> => {
  try {
    return await buscarMedicoes();
  } catch (e) {
    const atualizando = process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
    if (atualizando) throw e;
    console.error(e);
    return null;
  }
});

/** O clima é um complemento: sem ele, a página sai só com os níveis. */
export const obterClima = cache(async (): Promise<Clima | null> => {
  try {
    return await buscarClima();
  } catch (e) {
    console.error(e);
    return null;
  }
});
