"use client"
import Cena, { Fotografar } from "@/components/Cena";
import Compartilhar from "@/components/Compartilhar";
import PainelClima from "@/components/PainelClima";
import { Clima, Dados, MedicaoComparada, ReservatorioId } from "@/interfaces/interface";
import { CLIMA_URL, FONTE_URL, SITE_URL } from "@/lib/site";
import { criarStory, ENQUADRAMENTO } from "@/lib/story";
import { Aba, Abas, Acoes, Cabecalho, Chave, Chaves, Fonte, Main, Medicao, Subtitulo, TentarDeNovo, Titulo, Variacao } from "@/styles/styles";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const reservatorios: { id: ReservatorioId; rota: string; nome: string; titulo: string }[] = [
  { id: "santaMaria", rota: "/", nome: "Santa Maria", titulo: "Barragem de Santa Maria" },
  { id: "descoberto", rota: "/descoberto", nome: "Descoberto", titulo: "Barragem do Descoberto" },
];

const CHAVE_COMPARAR = "agua-capital:comparar-ano";

/** O "agora" da Open-Meteo muda a cada 15 minutos */
const ATUALIZAR_CLIMA_MS = 15 * 60 * 1000;

const numero = (valor: number) => valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

function descreverVariacao({ volumePorc, semanaPassada }: MedicaoComparada): string | null {
  if (!semanaPassada) return null;
  const { diasAtras } = semanaPassada;
  return `${descreverDiferenca(volumePorc, semanaPassada.volumePorc)} em ${diasAtras === 1 ? "1 dia" : `${diasAtras} dias`}`;
}

function descreverDiferenca(atual: number, anterior: number): string {
  const diferenca = Math.round((atual - anterior) * 100) / 100;
  if (diferenca === 0) return "Ficou estável";

  const pontos = Math.abs(diferenca);
  return `${diferenca > 0 ? "Subiu" : "Desceu"} ${numero(pontos)} ${pontos < 2 ? "ponto" : "pontos"}`;
}

/**
 * Fica no layout, e não em cada página: assim, ao trocar de reservatório, a mesma
 * água sobe ou desce até o outro nível em vez de a cena recomeçar.
 */
export default function Reservatorio() {
  const [dados, setDados] = useState<Dados>();
  const [erro, setErro] = useState(false);
  const [comparar, setComparar] = useState(false);
  const cabecalho = useRef<HTMLElement>(null);
  const [verClima, setVerClima] = useState(false);
  const [clima, setClima] = useState<Clima>();
  const [erroClima, setErroClima] = useState(false);
  const rodape = useRef<HTMLDivElement>(null);
  const foto = useRef<Fotografar | null>(null);
  const rota = usePathname();

  const buscar = useCallback(async (signal?: AbortSignal) => {
    setErro(false);
    try {
      const resposta = await fetch("/api/statistics", { cache: "no-store", signal });
      if (!resposta.ok) throw new Error(`Erro ${resposta.status}`);
      setDados(await resposta.json());
    } catch (e) {
      if (signal?.aborted) return;
      console.error("Erro ao buscar dados:", e);
      setErro(true);
    }
  }, []);

  useEffect(() => {
    const controle = new AbortController();
    buscar(controle.signal);
    return () => controle.abort();
  }, [buscar]);

  // A escolha vale para as próximas visitas. O navegador pode bloquear o armazenamento.
  useEffect(() => {
    try {
      setComparar(localStorage.getItem(CHAVE_COMPARAR) === "1");
    } catch {}
  }, []);

  const alternarComparacao = () => {
    setComparar(!comparar);
    try {
      localStorage.setItem(CHAVE_COMPARAR, comparar ? "0" : "1");
    } catch {}
  };

  const atual = reservatorios.find((r) => r.rota === rota) ?? reservatorios[0];
  const medicao = dados?.[atual.id];
  const variacao = medicao && descreverVariacao(medicao);

  const buscarClima = useCallback(async (signal?: AbortSignal) => {
    setErroClima(false);
    try {
      const resposta = await fetch("/api/clima", { cache: "no-store", signal });
      if (!resposta.ok) throw new Error(`Erro ${resposta.status}`);
      setClima(await resposta.json());
    } catch (e) {
      if (signal?.aborted) return;
      console.error("Erro ao buscar o clima:", e);
      setErroClima(true);
    }
  }, []);

  useEffect(() => {
    if (!verClima) return;
    const controle = new AbortController();
    buscarClima(controle.signal);
    const intervalo = setInterval(() => buscarClima(controle.signal), ATUALIZAR_CLIMA_MS);
    return () => {
      controle.abort();
      clearInterval(intervalo);
    };
  }, [verClima, buscarClima]);

  const link = SITE_URL + (atual.rota === "/" ? "" : atual.rota);

  return (
    <Main>
      <Cena porcentagem={medicao?.volumePorc} anoPassado={comparar ? medicao?.anoPassado?.volumePorc : undefined} ceu={verClima ? clima?.[atual.id].agora : undefined} topo={cabecalho} rodape={rodape} foto={foto}>
        {variacao && <Variacao aria-hidden="true">{variacao}</Variacao>}
      </Cena>
      <Cabecalho ref={cabecalho}>
        <div>
          <Titulo key={atual.id}>{atual.titulo}</Titulo>
          <Subtitulo>Acompanhe os níveis dos reservatórios do DF</Subtitulo>
        </div>
        <Acoes>
          <Abas aria-label="Reservatórios">
            {reservatorios.map((r) => (
              <Aba key={r.id} href={r.rota} as={Link} aria-current={r === atual ? "page" : undefined}>
                {r.nome}
              </Aba>
            ))}
          </Abas>
          {medicao && (
            <Compartilhar
              titulo={atual.titulo}
              link={link}
              gerar={() => criarStory({
                prefixo: atual.titulo.slice(0, -atual.nome.length).trim(),
              nome: atual.nome,
                porcentagem: medicao.volumePorc,
                variacao: variacao ?? null,
                data: medicao.data,
              fonte: "Fonte: ANA, Agência Nacional de Águas" + (verClima && clima ? ". Clima: Open-Meteo" : ""),
                link,
                pintarCena: (ctx) => {
                  foto.current?.(ctx, medicao.volumePorc, ENQUADRAMENTO);
                  return foto.current !== null;
                },
              })}
            />
          )}
        </Acoes>
      </Cabecalho>
      <Medicao ref={rodape}>
        {medicao && verClima && (
          <PainelClima
            clima={clima?.[atual.id]}
            medicao={medicao}
            variacao={medicao.semanaPassada
              && descreverDiferenca(medicao.volumePorc, medicao.semanaPassada.volumePorc).toLowerCase()}
            erro={erroClima}
            tentar={() => buscarClima()}
          />
        )}
        {medicao && (
          <Chaves>
            <Chave type="button" role="switch" aria-checked={verClima} onClick={() => setVerClima(!verClima)}>
              Clima agora
            </Chave>
            {medicao.anoPassado && (
              <Chave type="button" role="switch" aria-checked={comparar} onClick={alternarComparacao}>
                {comparar ? `Há 1 ano: ${numero(medicao.anoPassado.volumePorc)}%` : "Comparar com há 1 ano"}
              </Chave>
            )}
          </Chaves>
        )}
        <div role="status">
          {erro ? (
            <>
              <p>Não foi possível obter os dados da ANA.</p>
              <TentarDeNovo type="button" onClick={() => buscar()}>Tentar de novo</TentarDeNovo>
            </>
          ) : medicao ? (
            <>
              <p className="so-leitor">
                Volume útil: {numero(medicao.volumePorc)}%.
                {variacao && ` ${variacao}.`}
                {medicao.anoPassado && ` Há 1 ano: ${numero(medicao.anoPassado.volumePorc)}%.`}
              </p>
              {medicao.volumeHm !== null && (
                <p>{numero(medicao.volumeHm)} hm³ armazenados</p>
              )}
              <p>Medido em {medicao.data}</p>
            </>
          ) : (
            <p>Buscando a medição da ANA…</p>
          )}
        </div>
        <Fonte href={FONTE_URL} target="_blank" rel="noopener">
          Fonte: ANA, Agência Nacional de Águas e Saneamento Básico
        </Fonte>
        {verClima && (
          <Fonte href={CLIMA_URL} target="_blank" rel="noopener">Clima: Open-Meteo</Fonte>
        )}
      </Medicao>
    </Main>
  );
}
