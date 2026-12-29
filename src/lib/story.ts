/** Tamanho dos stories do Instagram, em px */
const LARGURA = 1080;
const ALTURA = 1920;
/** A cena é pintada como numa tela de 432 × 768, ampliada */
const ESCALA = 2.5;
const REGUA = 220;
/** A marca de 100% fica abaixo do nome com folga: o reservatório pode passar de 100% */
const Y_CEM = 545;
const PASSO = (ALTURA - Y_CEM) / 100;
/** O Instagram cobre o topo e a base com a própria interface: textos ficam entre 250 e 1580 */
const COLUNA = REGUA + 50;
const MARGEM = 60;

export interface Enquadramento {
  largura: number;
  altura: number;
  escala: number;
  topo: number;
  regua: number;
  passo: number;
}

export const ENQUADRAMENTO: Enquadramento = {
  largura: LARGURA,
  altura: ALTURA,
  escala: ESCALA,
  topo: 0,
  regua: REGUA / ESCALA,
  passo: PASSO / ESCALA,
};

interface Story {
  /** "Barragem do" */
  prefixo: string;
  /** "Descoberto" */
  nome: string;
  porcentagem: number;
  variacao: string | null;
  data: string;
  fonte: string;
  link: string;
  /** Pinta a cena no contexto. Retorna false se não houver WebGL. */
  pintarCena: (ctx: CanvasRenderingContext2D) => boolean;
}

export async function criarStory({ prefixo, nome, porcentagem, variacao, data, fonte, link, pintarCena }: Story): Promise<Blob> {
  const fonte100 = `100px ${getComputedStyle(document.body).fontFamily}`;
  await document.fonts.load(fonte100);
  const canvas = document.createElement("canvas");
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  const nivelY = ALTURA - porcentagem * PASSO;
  if (!pintarCena(ctx)) pintarSimples(ctx, nivelY);

  /** Escreve reduzindo a fonte até caber na largura */
  const escrever = (texto: string, x: number, y: number, tamanho: number, max: number, cor = "white") => {
    ctx.font = fonte100.replace("100px", `${tamanho}px`);
    const final = Math.min(tamanho, (tamanho * max) / ctx.measureText(texto).width);
    ctx.font = fonte100.replace("100px", `${final}px`);
    ctx.fillStyle = cor;
    ctx.fillText(texto, x, y);
  };
  const sombra = (ligada: boolean) => {
    ctx.shadowColor = ligada ? "rgba(0, 16, 36, 0.85)" : "transparent";
    ctx.shadowBlur = ligada ? 14 : 0;
    ctx.shadowOffsetY = ligada ? 3 : 0;
  };

  // Números da régua
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let dezena = 10; dezena <= 100; dezena += 10) {
    const submersa = dezena < porcentagem;
    sombra(submersa);
    escrever(String(dezena), REGUA - 105, ALTURA - dezena * PASSO, 48, 100, submersa ? "#e2f7fb" : "#011f4b");
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  sombra(true);
  const larguraColuna = LARGURA - COLUNA - MARGEM;
  escrever(prefixo, COLUNA, 298, 46, larguraColuna);
  escrever(nome, COLUNA, 398, 112, larguraColuna);
  escrever(`Volume útil em ${data}`, COLUNA, 456, 38, larguraColuna, "#c3dcee");

  // O número fica sobre a água; se não couber abaixo do nome, vai para dentro dela
  const base = nivelY < 850 ? nivelY + 245 : Math.min(nivelY - 115, 1230);
  escrever(`${porcentagem.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`, COLUNA, base, 240, larguraColuna);
  if (variacao) escrever(variacao, COLUNA, base + 74, 48, larguraColuna);

  // Link e fonte
  escrever("Acompanhe em", COLUNA, 1396, 38, larguraColuna);
  sombra(false);
  ctx.fillStyle = "#f86f03";
  ctx.beginPath();
  ctx.roundRect(COLUNA, 1420, larguraColuna, 92, 20);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  escrever(link.replace(/^https?:\/\//, ""), COLUNA + larguraColuna / 2, 1468, 48, larguraColuna - 60, "#011f4b");
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  sombra(true);
  escrever(fonte, COLUNA, 1566, 34, larguraColuna);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Falha ao gerar a imagem"))), "image/png");
  });
}

function pintarSimples(ctx: CanvasRenderingContext2D, nivelY: number) {
  ctx.fillStyle = "#011f4b";
  ctx.fillRect(0, 0, LARGURA, ALTURA);
  const agua = ctx.createLinearGradient(0, nivelY, 0, ALTURA);
  agua.addColorStop(0, "#1f8fb0");
  agua.addColorStop(0.35, "#0b6e96");
  agua.addColorStop(1, "#03304f");
  ctx.fillStyle = agua;
  ctx.fillRect(0, nivelY, LARGURA, ALTURA - nivelY);
  ctx.fillStyle = "#b85a10";
  ctx.fillRect(0, nivelY, REGUA, ALTURA - nivelY);
  ctx.fillStyle = "#f86f03";
  ctx.fillRect(0, 0, REGUA, Math.max(nivelY, 0));
}
