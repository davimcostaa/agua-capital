import { Pagina, PrevisaoDeChuva, TabelaNiveis } from "@/components/Conteudo";
import { obterClima, obterMedicoes } from "@/lib/dados";
import { metadados, TODOS } from "@/lib/seo";
import { FONTE_URL } from "@/lib/site";
import { numero } from "@/lib/texto";
import type { Metadata } from "next";

const TITULO = "Nível dos reservatórios do DF hoje: Descoberto e Santa Maria";

export async function generateMetadata(): Promise<Metadata> {
  const m = await obterMedicoes();
  const niveis = m
    ? `Descoberto com ${numero(m.descoberto.volumePorc)}% e Santa Maria com ${numero(m.santaMaria.volumePorc)}% em ${m.descoberto.data}. `
    : "";
  return metadados(TITULO, `${niveis}Veja o nível da água das barragens de Brasília, há um ano e a previsão de chuva.`, "/");
}

export default async function Home() {
  const [medicoes, clima] = await Promise.all([obterMedicoes(), obterClima()]);

  return (
    <Pagina titulo={TITULO} rota="/" reservatorios={TODOS} medicoes={medicoes}>
      <h2>Qual é o nível dos reservatórios do DF hoje?</h2>
      {medicoes && (
        <>
          <p>
            Na medição de {medicoes.descoberto.data}, o reservatório do Descoberto
            está com <strong>{numero(medicoes.descoberto.volumePorc)}%</strong> do volume útil.
            O de Santa Maria está com <strong>{numero(medicoes.santaMaria.volumePorc)}%</strong>
            {medicoes.santaMaria.data !== medicoes.descoberto.data && `, na medição de ${medicoes.santaMaria.data}`}.
          </p>
          <TabelaNiveis reservatorios={TODOS} medicoes={medicoes} />
        </>
      )}
      <p>
        Os números vêm do <a href={FONTE_URL}>Sistema de Acompanhamento de Reservatórios da ANA</a>, a Agência
        Nacional de Águas e Saneamento Básico, e mudam quando sai uma nova medição, em geral uma vez por dia.
      </p>

      <PrevisaoDeChuva reservatorios={TODOS} clima={clima} />

      <h2>Perguntas sobre a água de Brasília</h2>

      <h3>De onde vem a água de Brasília?</h3>
      <p>
        A maior parte vem do lago do Descoberto. As estimativas variam com o ano e a fonte: a Caesb falava
        em <a href="https://agenciabrasil.ebc.com.br/geral/noticia/2020-01/barragem-do-descoberto-atinge-nivel-maximo-de-agua">60% da população do DF</a> em 2020.
        O segundo maior é o de Santa Maria, dentro do Parque Nacional de Brasília, que abastece o Plano Piloto e regiões próximas.
      </p>

      <h3>O que é volume útil?</h3>
      <p>
        É a parte da água que pode ser captada em operação normal, entre o nível mínimo e o máximo do reservatório.
        Por isso 0% não quer dizer lago seco: abaixo do mínimo ainda há água, o chamado volume morto.
      </p>

      <h3>Por que o nível pode passar de 100%?</h3>
      <p>
        Quando o lago enche até a altura do vertedouro, a água que sobra passa por cima dele. Enquanto a barragem
        transborda, a medição pode ficar um pouco acima de 100%.
      </p>

      <h3>Quando foi o racionamento de água no DF?</h3>
      <p>
        De janeiro de 2017 a <a href="https://agenciabrasil.ebc.com.br/geral/noticia/2018-06/apos-um-ano-e-cinco-meses-df-encerra-nesta-sexta-racionamento-de-agua">15 de junho de 2018</a>.
        No pior momento, em 7 de novembro de 2017, o Descoberto chegou
        a <a href="https://agenciabrasil.ebc.com.br/geral/noticia/2018-01/distrito-federal-convive-com-racionamento-de-agua-ha-um-ano">5,3% do volume útil</a>, o menor índice registrado até então.
      </p>

      <h3>Vai ter racionamento de novo?</h3>
      <p>
        Este site mostra o nível e a previsão de chuva, mas não prevê racionamento. Essa decisão cabe à Adasa, a agência
        reguladora do DF, e à Caesb. Avisos oficiais saem nos canais delas.
      </p>
    </Pagina>
  );
}
