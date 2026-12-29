import styled, { css, keyframes } from "styled-components"

const SUAVE = "cubic-bezier(0.16, 1, 0.3, 1)";
const SOMBRA_TEXTO = "0 1px 3px rgba(0, 16, 36, 0.75)";

/* O título surge por trás da borda da crista */
const revelar = keyframes`
    from {
        clip-path: inset(0 0 100% 0);
        transform: translateY(45%);
    }
    to {
        clip-path: inset(-10% 0 -20% 0);
        transform: none;
    }
`

export const Main = styled.main`
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr;
    width: 100%;
    /* Deixa à vista o começo do texto abaixo da cena */
    height: calc(100vh - 52px);
    height: calc(100dvh - 52px);
    overflow: hidden;
    color: white;

    --regua: 104px;

    @media (max-width: 640px) {
        --regua: 76px;
    }

    > canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
    }
`

export const Cabecalho = styled.header`
    position: relative;
    grid-row: 1;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 32px;
    padding: 16px 28px 18px;

    @media (max-width: 640px) {
        padding: 12px 16px 14px;
    }
`

export const Titulo = styled.h1`
    margin: 0;
    font-size: clamp(1.375rem, 0.9rem + 1.9vw, 2.25rem);
    font-weight: 400;
    line-height: 1.1;
    letter-spacing: -0.01em;
    text-shadow: ${SOMBRA_TEXTO};
    animation: ${revelar} 700ms ${SUAVE} backwards;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`

export const Subtitulo = styled.p`
    margin: 4px 0 0;
    font-weight: 400;
    line-height: 1.4;
    font-size: clamp(0.8125rem, 0.75rem + 0.25vw, 0.9375rem);
    color: #c3dcee;
    text-shadow: ${SOMBRA_TEXTO};
`

export const Abas = styled.nav`
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 10px;
    background-color: rgba(0, 14, 34, 0.55);

    @media (max-width: 640px) {
        flex: 1;
    }
`

export const Acoes = styled.div`
    display: flex;
    gap: 10px;

    @media (max-width: 640px) {
        width: 100%;
    }
`

export const BotaoCompartilhar = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 48px;
    padding: 0 16px;
    border: 0;
    border-radius: 10px;
    font: inherit;
    color: white;
    background-color: rgba(0, 14, 34, 0.55);
    cursor: pointer;
    transition: background-color 180ms ease-out;

    &:hover {
        background-color: rgba(0, 14, 34, 0.85);
    }

    @media (max-width: 860px) {
        padding: 0 14px;

        > span {
            display: none;
        }
    }
`

export const Dialogo = styled.dialog`
    max-width: min(680px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    padding: 0;
    border: 0;
    border-radius: 16px;
    color: white;
    background-color: #0b2c50;

    &::backdrop {
        background-color: rgba(0, 10, 26, 0.72);
    }

    > div {
        position: relative;
        display: flex;
        gap: 28px;
        padding: 24px;
    }

    section {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 10px;
        min-width: 0;
    }

    h2 {
        margin: 0 44px 0 0;
        font-size: 1.375rem;
        font-weight: 400;
        line-height: 1.2;
    }

    section > p {
        margin: 0 0 8px;
        line-height: 1.45;
        color: #c3dcee;
    }

    @media (max-width: 560px) {
        > div {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
            padding: 16px;
        }
    }
`

export const Previa = styled.div`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    height: min(520px, 100dvh - 90px);
    aspect-ratio: 9 / 16;
    border-radius: 10px;
    overflow: hidden;
    text-align: center;
    background-color: #011f4b;

    > img {
        display: block;
        width: 100%;
        height: 100%;
    }

    @media (max-width: 560px) {
        align-self: center;
        height: min(420px, 48dvh);
    }
`

export const Acao = styled.button<{ $principal?: boolean }>`
    padding: 13px 18px;
    border: 0;
    border-radius: 10px;
    font: inherit;
    text-align: center;
    text-decoration: none;
    color: ${({ $principal }) => ($principal ? "#011f4b" : "white")};
    background-color: ${({ $principal }) => ($principal ? "#f86f03" : "#1d4a78")};
    cursor: pointer;
    transition: background-color 150ms ease-out;

    &:hover {
        background-color: ${({ $principal }) => ($principal ? "#ff8a2b" : "#285d92")};
    }
`

export const Fechar = styled.button`
    position: absolute;
    top: 12px;
    right: 12px;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 10px;
    color: white;
    background-color: transparent;
    cursor: pointer;

    &:hover {
        background-color: rgba(255, 255, 255, 0.1);
    }
`

export const Aba = styled.a`
    flex: 1;
    padding: 10px 18px;
    border-radius: 7px;
    color: #c3dcee;
    text-align: center;
    text-decoration: none;
    white-space: nowrap;
    transition: background-color 180ms ease-out, color 180ms ease-out;

    &:hover {
        color: white;
        background-color: rgba(120, 190, 225, 0.16);
    }

    &[aria-current="page"] {
        color: #011f4b;
        background-color: #f86f03;
    }
`

/* Área entre a crista e o fundo, onde ficam a régua e o nível */
export const Palco = styled.div`
    position: relative;
    grid-row: 2;
    min-height: 0;
    pointer-events: none;
`

/* A placa é desenhada pelo shader; aqui ficam só os números */
export const Regua = styled.div<{ $simples: boolean }>`
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--regua);

    ${({ $simples }) => $simples && css`
        background-color: #f86f03;
    `}
`

export const Graduacao = styled.span`
    position: absolute;
    right: 42px;
    transform: translateY(50%);
    font-size: 1.25rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: #011f4b;
    transition: color 300ms ease-out;

    &[data-submersa="true"] {
        color: #e2f7fb;
        text-shadow: ${SOMBRA_TEXTO};
    }

    @media (max-width: 640px) {
        right: 37px;
        font-size: 1rem;
    }
`

/* A posição vertical é atualizada pela Cena, junto com a linha d'água */
export const Indicador = styled.div<{ $visivel: boolean }>`
    position: absolute;
    left: calc(var(--regua) + 20px);
    bottom: 0;
    padding-bottom: 16px;
    font-size: clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem);
    line-height: 1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 2px 10px rgba(0, 16, 36, 0.7);
    opacity: ${({ $visivel }) => ($visivel ? 1 : 0)};
    transition: opacity 400ms ease-out;
`

export const Variacao = styled.p`
    margin: 6px 0 0;
    font-size: clamp(0.9375rem, 0.85rem + 0.35vw, 1.1875rem);
    line-height: 1.2;
    letter-spacing: 0;

    /* Deixa livre o lado direito, onde fica a marca de um ano atrás */
    @media (max-width: 640px) {
        max-width: 145px;
    }
`

/* A linha é traçada da régua até a outra ponta */
const tracar = keyframes`
    from {
        clip-path: inset(-40px 100% -40px 0);
    }
    to {
        clip-path: inset(-40px 0 -40px 0);
    }
`

/* Como as marcas de cheia pintadas em muros: uma linha na altura que a água já teve */
export const MarcaAno = styled.div<{ $abaixo: boolean }>`
    position: absolute;
    left: var(--regua);
    right: 0;
    height: 0;
    border-top: 2px dashed #ffb066;
    filter: drop-shadow(0 1px 2px rgba(0, 16, 36, 0.8));
    transition: bottom 1200ms ${SUAVE};
    animation: ${tracar} 800ms ${SUAVE} backwards;

    > span {
        position: absolute;
        right: 24px;
        ${({ $abaixo }) => ($abaixo ? "top: 6px;" : "bottom: 8px;")}
        color: #ffd9b3;
        white-space: nowrap;
        text-shadow: ${SOMBRA_TEXTO};
    }

    @media (max-width: 640px) {
        font-size: 0.8125rem;

        > span {
            right: 16px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
        animation: none;
    }
`

/* Usada só quando o navegador não tem WebGL2 */
export const AguaSimples = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(#1f8fb0, #0b6e96 35%, #03304f);
    transition: height 3s ease-out;
`

export const Medicao = styled.div`
    position: absolute;
    right: 24px;
    bottom: 20px;
    max-width: calc(100% - var(--regua) - 40px);
    text-align: right;
    text-shadow: 0 1px 4px rgba(0, 16, 36, 0.95);

    p {
        margin: 4px 0 0;
    }

    @media (max-width: 640px) {
        right: 16px;
        bottom: 16px;
        font-size: 0.875rem;
    }
`

export const Fonte = styled.a`
    display: block;
    width: fit-content;
    margin-left: auto;
    margin-top: 4px;
    color: white;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;

    &:hover {
        text-decoration-thickness: 2px;
    }
`

export const Chaves = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    margin-bottom: 10px;
`

export const Painel = styled.section`
    width: 360px;
    max-width: 100%;
    margin: 0 0 10px auto;
    padding: 16px 18px;
    border-radius: 14px;
    text-align: left;
    text-shadow: none;
    background-color: rgba(0, 18, 42, 0.8);

    > h2 {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 400;
        line-height: 1.25;
    }

    > p {
        font-size: 0.9375rem;
        line-height: 1.4;
        color: #d3e6f3;
    }

    @media (max-width: 640px) {
        padding: 12px 14px;

        > h2 {
            font-size: 1.0625rem;
        }

        > p {
            font-size: 0.8125rem;
        }
    }
`

/* Chuva por dia: valor em cima, barra e dia da semana */
export const Chuvas = styled.ol`
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    margin: 14px 0 10px;
    padding: 0;
    list-style: none;
    font-size: 0.8125rem;
    text-align: center;
    font-variant-numeric: tabular-nums;

    > li {
        position: relative;
        min-width: 0;
    }

    > li > span:last-child {
        color: #d3e6f3;
    }
`

export const BarraChuva = styled.div`
    display: flex;
    align-items: flex-end;
    justify-content: center;
    height: 52px;
    margin: 4px 0;
    border-bottom: 1px solid #56748f;

    > i {
        width: 16px;
        min-height: 2px;
        border-radius: 4px 4px 0 0;
        background-color: #4fb8dd;
        transition: height 500ms ${SUAVE};
    }

    @media (max-width: 640px) {
        height: 38px;
    }
`

/* Interruptor: a chave é desenhada com ::before (trilho) e ::after (botão) */
export const Chave = styled.button`
    position: relative;
    padding: 11px 14px 11px 58px;
    border: 0;
    border-radius: 10px;
    font: inherit;
    color: white;
    background-color: rgba(0, 14, 34, 0.62);
    cursor: pointer;
    transition: background-color 150ms ease-out;

    &:hover {
        background-color: rgba(0, 14, 34, 0.8);
    }

    &::before,
    &::after {
        content: "";
        position: absolute;
        top: 50%;
        border-radius: 999px;
    }

    &::before {
        left: 12px;
        width: 36px;
        height: 20px;
        margin-top: -10px;
        background-color: #5b7f9c;
        transition: background-color 180ms ease-out;
    }

    &::after {
        left: 15px;
        width: 14px;
        height: 14px;
        margin-top: -7px;
        background-color: white;
        transition: transform 180ms ${SUAVE};
    }

    &[aria-checked="true"]::before {
        background-color: #f86f03;
    }

    &[aria-checked="true"]::after {
        transform: translateX(16px);
    }
`

export const TentarDeNovo = styled.button`
    margin-top: 10px;
    padding: 10px 18px;
    border: 0;
    border-radius: 7px;
    font: inherit;
    color: #011f4b;
    background-color: #f86f03;
    cursor: pointer;
    transition: background-color 150ms ease-out;

    &:hover {
        background-color: #ff8a2b;
    }
`
