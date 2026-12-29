import { Pagina, PrevisaoDeChuva, TabelaNiveis } from "@/components/Conteudo";
import { obterClima, obterMedicoes } from "@/lib/dados";
import { RESERVATORIOS } from "@/lib/reservatorios";
import { metadados } from "@/lib/seo";
import { descreverVariacao, numero } from "@/lib/texto";
import type { Metadata } from "next";
import Link from "next/link";

const TITULO = "Reservatório de Santa Maria (DF): nível hoje e chuva";
const { santaMaria } = RESERVATORIOS;

export async function generateMetadata(): Promise<Metadata> {
  const m = (await obterMedicoes())?.santaMaria;
  return metadados(
    TITULO,
    `${m ? `O reservatório de Santa Maria está com ${numero(m.volumePorc)}% em ${m.data}. ` : ""}Veja o nível há um ano, a previsão de chuva e quais regiões ele abastece.`,
    santaMaria.rota,
  );
}

export default async function SantaMaria() {
  const [medicoes, clima] = await Promise.all([obterMedicoes(), obterClima()]);
  const variacao = medicoes && descreverVariacao(medicoes.santaMaria);

  return (
    <Pagina titulo={TITULO} rota={santaMaria.rota} reservatorios={[santaMaria]} medicoes={medicoes}>
      <h2>Qual é o nível do reservatório de Santa Maria hoje?</h2>
      {medicoes && (
        <>
          <p>
            O reservatório de Santa Maria está com <strong>{numero(medicoes.santaMaria.volumePorc)}%</strong> do volume
            útil, na medição de {medicoes.santaMaria.data}. {variacao && `${variacao}.`}
          </p>
          <TabelaNiveis reservatorios={[santaMaria]} medicoes={medicoes} />
        </>
      )}

      <PrevisaoDeChuva reservatorios={[santaMaria]} clima={clima} />

      <h2>Perguntas sobre a barragem de Santa Maria</h2>

      <h3>Onde fica o reservatório de Santa Maria?</h3>
      <p>
        Dentro do Parque Nacional de Brasília, a área da Água Mineral. Apesar do nome, ele não fica na cidade de Santa Maria,
        que recebe água do <Link href="/descoberto">Descoberto</Link>.
      </p>

      <h3>A barragem de Santa Maria abastece quais regiões?</h3>
      <p>
        Junto com as captações do Torto e do Bananal, abastece Plano Piloto, Cruzeiro, Sudoeste, Octogonal, Noroeste, SIA,
        SCIA, Guará I e II e Lago Sul, segundo
        o <a href="https://jornaldebrasilia.com.br/brasilia/reforma-na-barragem-de-santa-maria-conta-com-r-89-milhoes/">Jornal de Brasília</a>,
        e complementa outras áreas.
      </p>

      <h3>Quando a barragem de Santa Maria transbordou pela última vez?</h3>
      <p>
        O transbordamento mais recente que encontramos foi em <a href="https://www.correiodamanha.com.br/nacional/distrito-federal/2026/04/280866-barragem-de-santa-maria-volta-a-transbordar.html">abril de 2026</a>,
        depois de quatro anos sem acontecer.
      </p>

      <p><Link href="/">Ver os dois reservatórios do DF</Link></p>
    </Pagina>
  );
}
