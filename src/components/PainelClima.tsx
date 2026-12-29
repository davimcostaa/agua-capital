import { ClimaReservatorio, MedicaoComparada } from "@/interfaces/interface";
import { BarraChuva, Chuvas, Painel, TentarDeNovo } from "@/styles/styles";

interface Props {
  clima?: ClimaReservatorio;
  medicao: MedicaoComparada;
  /** "subiu 0,13 ponto": vem do mesmo período da chuva somada */
  variacao: string | null;
  erro: boolean;
  tentar: () => void;
}

const mm = (valor: number) => valor.toLocaleString("pt-BR", { maximumFractionDigits: valor < 10 ? 1 : 0 });

const diaDaSemana = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" }).format(new Date(iso)).replace(".", "");

/** Chuva entre a medição da semana passada e a atual, a mesma janela da variação do nível */
function chuvaDoPeriodo({ dias }: ClimaReservatorio, { data, semanaPassada }: MedicaoComparada): number | null {
  if (!semanaPassada) return null;
  const fim = data.split("/").reverse().join("-");
  const inicio = new Date(Date.parse(fim) - semanaPassada.diasAtras * 86400000).toISOString().slice(0, 10);
  const periodo = dias.filter((d) => d.data > inicio && d.data <= fim);
  if (periodo.length !== semanaPassada.diasAtras || periodo.some((d) => d.chuvaMm === null)) return null;
  return periodo.reduce((soma, d) => soma + (d.chuvaMm ?? 0), 0);
}

export default function PainelClima({ clima, medicao, variacao, erro, tentar }: Props) {
  if (!clima) {
    return (
      <Painel role="status">
        {erro ? (
          <>
            <p>Não foi possível obter o clima.</p>
            <TentarDeNovo type="button" onClick={tentar}>Tentar de novo</TentarDeNovo>
          </>
        ) : <p>Buscando o clima no reservatório…</p>}
      </Painel>
    );
  }

  const previsao = clima.dias.filter((d) => d.data >= clima.hoje);
  const total = previsao.reduce((soma, d) => soma + (d.chuvaMm ?? 0), 0);
  // Escala mínima de 10 mm: uma garoa não pode parecer temporal
  const maximo = Math.max(10, ...previsao.map((d) => d.chuvaMm ?? 0));
  const passada = chuvaDoPeriodo(clima, medicao);

  return (
    <Painel aria-label="Clima no reservatório">
      <h2>{clima.agora.temperatura} °C, {clima.agora.descricao.toLowerCase()}</h2>
      <p>{total < 0.5 ? "Sem chuva prevista" : `${mm(total)} mm de chuva previstos`} em {previsao.length} dias</p>
      <Chuvas>
        {previsao.map((d) => {
          const chuva = d.chuvaMm ?? 0;
          const dia = d.data === clima.hoje ? "hoje" : diaDaSemana(d.data);
          const chance = d.probabilidade === null ? "" : `, ${Math.round(d.probabilidade)}% de chance`;
          return (
            <li key={d.data} title={`${dia}: ${mm(chuva)} mm${chance}`}>
              <span>{mm(chuva)}<span className="so-leitor"> mm{chance}, </span></span>
              <BarraChuva aria-hidden="true"><i style={{ height: `${(chuva / maximo) * 100}%` }} /></BarraChuva>
              <span>{dia}</span>
            </li>
          );
        })}
      </Chuvas>
      {passada !== null && variacao && medicao.semanaPassada && (
        <p>Últimos {medicao.semanaPassada.diasAtras} dias: choveu {mm(passada)} mm, o nível {variacao}</p>
      )}
    </Painel>
  );
}
