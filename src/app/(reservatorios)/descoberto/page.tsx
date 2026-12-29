import { Pagina, PrevisaoDeChuva, TabelaNiveis } from "@/components/Conteudo";
import { obterClima, obterMedicoes } from "@/lib/dados";
import { RESERVATORIOS } from "@/lib/reservatorios";
import { metadados } from "@/lib/seo";
import { descreverVariacao, numero } from "@/lib/texto";
import type { Metadata } from "next";
import Link from "next/link";

const TITULO = "Barragem do Descoberto: nível hoje e previsão de chuva";
const { descoberto } = RESERVATORIOS;

export async function generateMetadata(): Promise<Metadata> {
  const m = (await obterMedicoes())?.descoberto;
  return metadados(
    TITULO,
    `${m ? `O reservatório do Descoberto está com ${numero(m.volumePorc)}% em ${m.data}. ` : ""}Veja o nível há um ano, a previsão de chuva e quais cidades do DF ele abastece.`,
    descoberto.rota,
  );
}

export default async function Descoberto() {
  const [medicoes, clima] = await Promise.all([obterMedicoes(), obterClima()]);
  const variacao = medicoes && descreverVariacao(medicoes.descoberto);

  return (
    <Pagina titulo={TITULO} rota={descoberto.rota} reservatorios={[descoberto]} medicoes={medicoes}>
      <h2>Qual é o nível da barragem do Descoberto hoje?</h2>
      {medicoes && (
        <>
          <p>
            O reservatório do Descoberto está com <strong>{numero(medicoes.descoberto.volumePorc)}%</strong> do volume
            útil, na medição de {medicoes.descoberto.data}. {variacao && `${variacao}.`}
          </p>
          <TabelaNiveis reservatorios={[descoberto]} medicoes={medicoes} />
        </>
      )}

      <PrevisaoDeChuva reservatorios={[descoberto]} clima={clima} />

      <h2>Perguntas sobre o lago do Descoberto</h2>

      <h3>A barragem do Descoberto abastece quais cidades?</h3>
      <p>
        Ceilândia, Taguatinga, Samambaia, Riacho Fundo I e II, Recanto das Emas, Gama, Santa Maria, Núcleo Bandeirante,
        Candangolândia, Park Way, Águas Claras, Vicente Pires, Pôr do Sol, Sol Nascente e Arniqueira, segundo
        o <a href="https://jornaldebrasilia.com.br/brasilia/lago-do-descoberto-atinge-capacidade-maxima-e-verte/">Jornal de Brasília</a>.
        O sistema é integrado, então a Caesb pode mudar essa distribuição.
      </p>

      <h3>Onde fica a barragem do Descoberto?</h3>
      <p>
        Às margens da BR-070, na divisa entre o Distrito Federal e Águas Lindas de Goiás, perto de Brazlândia. Foi inaugurada
        em 1974 e guarda até <a href="https://www.correiobraziliense.com.br/cidades-df/2026/01/7326760-barragem-do-descoberto-transborda-nesta-segunda-feira-5-1.html">86 milhões de metros cúbicos</a> de água.
      </p>

      <h3>Quando a barragem do Descoberto transborda?</h3>
      <p>
        Quando o lago chega à cota de 1.030 metros, a máxima de operação.
        {medicoes?.descoberto.cota && ` Agora ele está em ${numero(medicoes.descoberto.cota)} metros.`} Isso costuma acontecer
        na época das chuvas: a barragem transbordou em 5 de janeiro de 2026, por exemplo.
      </p>

      <h3>Qual foi o menor nível do Descoberto?</h3>
      <p>
        Foi de <a href="https://agenciabrasil.ebc.com.br/geral/noticia/2018-01/distrito-federal-convive-com-racionamento-de-agua-ha-um-ano">5,3% do volume útil</a>, em
        7 de novembro de 2017, durante o racionamento.
      </p>

      <p><Link href="/">Ver os dois reservatórios do DF</Link></p>
    </Pagina>
  );
}
