"use client"
import { Acao, BotaoCompartilhar, Dialogo, Fechar, Previa } from "@/styles/styles";
import { MouseEvent, useEffect, useRef, useState } from "react";

interface Props {
  titulo: string;
  link: string;
  /** Desenha a imagem no formato de stories */
  gerar: () => Promise<Blob>;
}

export default function Compartilhar({ titulo, link, gerar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [imagem, setImagem] = useState<{ arquivo: File; url: string } | null>(null);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState(false);

  // Libera a memória da imagem anterior
  useEffect(() => () => {
    if (imagem) URL.revokeObjectURL(imagem.url);
  }, [imagem]);

  const abrir = async () => {
    setImagem(null);
    setAviso("");
    setErro(false);
    dialogo.current?.showModal();
    try {
      const blob = await gerar();
      const arquivo = new File([blob], `${titulo.toLowerCase().replace(/\s+/g, "-")}.png`, { type: "image/png" });
      setImagem({ arquivo, url: URL.createObjectURL(blob) });
    } catch (e) {
      console.error("Erro ao gerar a imagem:", e);
      setErro(true);
    }
  };

  const compartilhar = async (arquivo: File) => {
    try {
      await navigator.share({ files: [arquivo] });
    } catch (e) {
      // Fechar o menu do sistema não é erro
      if ((e as Error).name !== "AbortError") setAviso("Não foi possível compartilhar. Baixe a imagem.");
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setAviso("Link copiado.");
    } catch {
      setAviso(`Copie o link: ${link}`);
    }
  };

  const podeCompartilhar = imagem && !!navigator.canShare?.({ files: [imagem.arquivo] });

  return (
    <>
      <BotaoCompartilhar type="button" onClick={abrir} aria-label="Compartilhar">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
        <span>Compartilhar</span>
      </BotaoCompartilhar>
      <Dialogo
        ref={dialogo}
        aria-labelledby="titulo-compartilhar"
        onClick={(e: MouseEvent<HTMLDialogElement>) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div>
          <Previa>
            {imagem
              ? <img src={imagem.url} alt={`Imagem para stories: ${titulo}`} />
              : <p role="status">{erro ? "Não foi possível gerar a imagem." : "Gerando a imagem…"}</p>}
          </Previa>
          <section>
            <h2 id="titulo-compartilhar">Compartilhar nos stories</h2>
            <p>No Instagram, cole o link na figurinha “Link” para ele ficar clicável.</p>
            {imagem && podeCompartilhar && (
              <Acao type="button" $principal onClick={() => compartilhar(imagem.arquivo)}>Compartilhar</Acao>
            )}
            {imagem && (
              <Acao as="a" href={imagem.url} download={imagem.arquivo.name} $principal={!podeCompartilhar}>
                Baixar imagem
              </Acao>
            )}
            {erro && <Acao type="button" $principal onClick={abrir}>Tentar de novo</Acao>}
            <Acao type="button" onClick={copiar}>Copiar link</Acao>
            <p role="status">{aviso}</p>
          </section>
          <Fechar type="button" aria-label="Fechar" onClick={() => dialogo.current?.close()}>
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </Fechar>
        </div>
      </Dialogo>
    </>
  );
}
