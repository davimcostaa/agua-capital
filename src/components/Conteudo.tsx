import { Clima, Dados } from "@/interfaces/interface";
import { Reservatorio } from "@/lib/reservatorios";
import { dadosEstruturados } from "@/lib/seo";
import { CLIMA_URL } from "@/lib/site";
import { descreverPrevisao, numero } from "@/lib/texto";
import { Artigo, Tabela } from "@/styles/conteudo";
import Link from "next/link";
import { ReactNode } from "react";

interface PropsPagina {
  titulo: string;
  rota: string;
  reservatorios: Reservatorio[];
  medicoes: Dados | null;
  children: ReactNode;
}

/** Texto abaixo da cena, gerado no servidor */
export function Pagina({ titulo, rota, reservatorios, medicoes, children }: PropsPagina) {
  const json = JSON.stringify(dadosEstruturados(titulo, rota, reservatorios, medicoes)).replace(/</g, "\\u003c");
  return (
    <Artigo>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      {children}
    </Artigo>
  );
}

export function TabelaNiveis({ reservatorios, medicoes }: { reservatorios: Reservatorio[]; medicoes: Dados }) {
  const porcento = (valor?: number) => (valor === undefined ? "sem dado" : `${numero(valor)}%`);
  return (
    <Tabela>
      <thead>
        <tr>
          <th scope="col">Reservatório</th>
          <th scope="col">Hoje</th>
          <th scope="col">Há 7 dias</th>
          <th scope="col">Há 1 ano</th>
          <th scope="col">Volume</th>
        </tr>
      </thead>
      <tbody>
        {reservatorios.map((r) => {
          const m = medicoes[r.id];
          return (
            <tr key={r.id}>
              <th scope="row"><Link href={r.rota}>{r.nome}</Link></th>
              <td>{porcento(m.volumePorc)}</td>
              <td>{porcento(m.semanaPassada?.volumePorc)}</td>
              <td>{porcento(m.anoPassado?.volumePorc)}</td>
              <td>{m.volumeHm === null ? "sem dado" : `${numero(m.volumeHm)} hm³`}</td>
            </tr>
          );
        })}
      </tbody>
    </Tabela>
  );
}

export function PrevisaoDeChuva({ reservatorios, clima }: { reservatorios: Reservatorio[]; clima: Clima | null }) {
  if (!clima) return null;
  return (
    <>
      <h2>{reservatorios.length > 1 ? "Vai chover nos reservatórios?" : "Vai chover no reservatório?"}</h2>
      {reservatorios.map((r) => (
        <p key={r.id}>
          <strong>{r.nome}:</strong> {descreverPrevisao(clima[r.id]).toLowerCase()}.
        </p>
      ))}
      <p>
        A previsão é feita para a região de cada lago e dos rios que chegam a ele, e não para o centro de Brasília.
        Para ver o céu de agora e a chuva dia a dia, ligue “Clima agora” no alto desta página.
        Dados da <a href={CLIMA_URL}>Open-Meteo</a>.
      </p>
    </>
  );
}
