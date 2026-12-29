import { ClimaReservatorio, MedicaoComparada } from "@/interfaces/interface";

export const numero = (valor: number, casas = 2) => valor.toLocaleString("pt-BR", { maximumFractionDigits: casas });

export const milimetros = (valor: number) => numero(valor, valor < 10 ? 1 : 0);

export function descreverDiferenca(atual: number, anterior: number): string {
  const diferenca = Math.round((atual - anterior) * 100) / 100;
  if (diferenca === 0) return "Ficou estável";

  const pontos = Math.abs(diferenca);
  return `${diferenca > 0 ? "Subiu" : "Desceu"} ${numero(pontos)} ${pontos < 2 ? "ponto" : "pontos"}`;
}

export function descreverVariacao({ volumePorc, semanaPassada }: MedicaoComparada): string | null {
  if (!semanaPassada) return null;
  const { diasAtras } = semanaPassada;
  return `${descreverDiferenca(volumePorc, semanaPassada.volumePorc)} em ${diasAtras === 1 ? "1 dia" : `${diasAtras} dias`}`;
}

/** Dias de hoje em diante e o total de chuva neles, em mm */
export function preverChuva({ dias, hoje }: ClimaReservatorio) {
  const previsao = dias.filter((d) => d.data >= hoje);
  return { previsao, total: previsao.reduce((soma, d) => soma + (d.chuvaMm ?? 0), 0) };
}

export function descreverPrevisao(clima: ClimaReservatorio): string {
  const { previsao, total } = preverChuva(clima);
  return `${total < 0.5 ? "Sem chuva prevista" : `${milimetros(total)} mm de chuva previstos`} em ${previsao.length} dias`;
}
