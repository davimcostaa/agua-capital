"use client"
import { AguaSimples, Graduacao, Indicador, MarcaAno, Palco, Regua } from "@/styles/styles";
import { CeuAgora } from "@/interfaces/interface";
import { Enquadramento } from "@/lib/story";
import { ReactNode, RefObject, useEffect, useRef, useState } from "react";
import { criarRuido, FRAGMENT, FRAGMENT_BOLHAS, RUIDO_TAMANHO, VERTEX, VERTEX_BOLHAS } from "./aguaShader";
import Ondas from "./ondas";

/** Pinta a cena parada, no nível pedido, em outro canvas */
export type Fotografar = (ctx: CanvasRenderingContext2D, porcentagem: number, quadro: Enquadramento) => void;

interface Props {
  /** Volume útil, em %. Indefinido enquanto a medição não chega. */
  porcentagem?: number;
  /** Volume útil de um ano atrás, em %: vira uma linha de ponta a ponta. Sem valor, não aparece */
  anoPassado?: number;
  /** Cabeçalho: a cena desenha a crista da barragem atrás dele */
  topo: RefObject<HTMLElement | null>;
  /** Clima de agora: troca a parede pelo céu do reservatório. Sem valor, fica a parede */
  ceu?: CeuAgora;
  /** Bloco do canto inferior direito, que o número não pode cobrir quando a água está baixa */
  rodape: RefObject<HTMLElement | null>;
  /** Recebe a função de fotografar; fica null sem WebGL */
  foto: RefObject<Fotografar | null>;
  /** Texto logo abaixo do número, que acompanha a linha d'água */
  children?: ReactNode;
}

interface Bolha {
  x: number;
  y: number;
  raio: number;
  fase: number;
  vida: number;
}

const DEZENAS = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10];
/** 100% fica um pouco abaixo da crista, para sobrar parede à vista */
const ESCALA_REGUA = 0.92;
const RESOLUCAO_MIN = 0.4;
const RESOLUCAO_MAX = 1.5;
/** Intervalo entre quadros (ms) a partir do qual a resolução é reduzida: ~28 fps */
const QUADRO_LENTO = 36;
const MAX_BOLHAS = 140;
const DURACAO_LUZ = 1.4;

const formatar = (valor: number, casas: number) =>
  `${valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: 2 })}%`;

function criarPrograma(gl: WebGL2RenderingContext, vertice: string, fragmento: string) {
  const programa = gl.createProgram()!;
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, fragmento]] as const) {
    const shader = gl.createShader(tipo)!;
    gl.shaderSource(shader, fonte);
    gl.compileShader(shader);
    gl.attachShader(programa, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error("Erro no shader da cena:", gl.getShaderInfoLog(shader));
    }
    gl.deleteShader(shader);
  }
  gl.linkProgram(programa);
  return gl.getProgramParameter(programa, gl.LINK_STATUS) ? programa : null;
}

export default function Cena({ porcentagem, anoPassado, ceu, topo, rodape, foto, children }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reguaRef = useRef<HTMLDivElement>(null);
  const rotuloAnoRef = useRef<HTMLSpanElement>(null);
  const indicadorRef = useRef<HTMLDivElement>(null);
  const numeroRef = useRef<HTMLSpanElement>(null);
  const alvo = useRef(porcentagem);
  const marcaAno = useRef(anoPassado);
  const ceuAlvo = useRef(ceu);
  const redesenhar = useRef<(() => void) | undefined>(undefined);
  const [semWebGL, setSemWebGL] = useState(false);

  useEffect(() => {
    alvo.current = porcentagem;
    marcaAno.current = anoPassado;
    ceuAlvo.current = ceu;
    redesenhar.current?.();
  }, [porcentagem, anoPassado, ceu]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const regua = reguaRef.current;
    if (!canvas || !regua) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    const programa = gl && criarPrograma(gl, VERTEX, FRAGMENT);
    const programaBolhas = gl && criarPrograma(gl, VERTEX_BOLHAS, FRAGMENT_BOLHAS);
    if (!gl || !programa || !programaBolhas) {
      setSemWebGL(true);
      return;
    }

    const vaoCena = gl.createVertexArray();
    const bufferCena = gl.createBuffer();
    gl.bindVertexArray(vaoCena);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferCena);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(programa, "pos");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const dadosBolhas = new Float32Array(MAX_BOLHAS * 4);
    const vaoBolhas = gl.createVertexArray();
    const bufferBolhas = gl.createBuffer();
    gl.bindVertexArray(vaoBolhas);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferBolhas);
    gl.bufferData(gl.ARRAY_BUFFER, dadosBolhas.byteLength, gl.DYNAMIC_DRAW);
    const atributo = gl.getAttribLocation(programaBolhas, "bolha");
    gl.enableVertexAttribArray(atributo);
    gl.vertexAttribPointer(atributo, 4, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const ruido = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ruido);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, RUIDO_TAMANHO, RUIDO_TAMANHO, 0, gl.RGBA, gl.UNSIGNED_BYTE, criarRuido());
    // O filtro padrão exige mipmaps; a repetição já é o padrão
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    const texturaOndas = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texturaOndas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const u = (nome: string) => gl.getUniformLocation(programa, nome);
    const locais = {
      res: u("uRes"), escala: u("uScale"), tempo: u("uTime"), nivel: u("uLevel"), passo: u("uPasso"),
      topo: u("uTopo"), regua: u("uRegua"), agito: u("uAgito"), luz: u("uLuz"),
      ceu: u("uCeu"), clima: u("uClima"), vento: u("uVento"),
    };
    const resBolhas = gl.getUniformLocation(programaBolhas, "uRes");
    const escalaBolhas = gl.getUniformLocation(programaBolhas, "uScale");
    gl.useProgram(programa);
    gl.uniform1i(u("uNoise"), 0);
    gl.uniform1i(u("uOndas"), 1);

    const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
    const marcas = Array.from(regua.querySelectorAll<HTMLElement>("[data-nivel]"));
    const ondas = new Ondas();
    let bolhas: Bolha[] = [];
    let resolucao = Math.min(window.devicePixelRatio || 1, RESOLUCAO_MAX);
    let nivel = 0;
    let velocidade = 0;
    let agito = 0;
    let recuo = 0;
    // O céu muda aos poucos: "abertura" leva da parede (0) ao céu (1)
    const clima = { abertura: 0, nuvens: 0, chuva: 0, dia: 1, clarao: 0, vento: 0 };
    let proximoRaio = 0;
    let tempo = 0;
    let anterior = 0;
    let quadro = 0;
    let visivel = true;
    let inicio = 0;
    let intervalos: number[] = [];
    let ponteiro: { x: number; y: number; t: number } | null = null;

    const soltarBolha = (x: number, y: number) => {
      if (bolhas.length < MAX_BOLHAS) {
        bolhas.push({ x, y, raio: 1.5 + Math.random() ** 2 * 6, fase: Math.random() * 6.3, vida: 0 });
      }
    };

    const moverNivel = (destino: number, dt: number) => {
      // Mola com amortecimento, em passos curtos para continuar estável
      for (let resta = Math.min(dt, 4); resta > 0; resta -= 1 / 60) {
        const h = Math.min(resta, 1 / 60);
        velocidade += (3.6 * (destino - nivel) - 3.1 * velocidade) * h;
        nivel = Math.max(nivel + velocidade * h, 0);
      }
      if (Math.abs(destino - nivel) < 0.15 && Math.abs(velocidade) < 0.5) {
        nivel = destino;
        velocidade = 0;
      }
      const forca = Math.min(Math.abs(velocidade) / 260, 1);
      agito += (forca - agito) * (1 - Math.exp(-dt * (forca > agito ? 5 : 1.1)));
    };

    const moverClima = (dt: number, parado: boolean) => {
      const c = ceuAlvo.current;
      const k = parado ? 1 : 1 - Math.exp(-dt * 2.2);
      if (c) {
        // Ao abrir, o céu já aparece com o clima certo
        const kc = clima.abertura < 0.02 ? 1 : k;
        clima.nuvens += (c.nuvens - clima.nuvens) * kc;
        clima.dia += (Number(c.dia) - clima.dia) * kc;
      }
      clima.chuva += ((c?.chuva ?? 0) - clima.chuva) * k;
      clima.abertura += (Number(c !== undefined) - clima.abertura) * k;
      if (Math.abs(Number(c !== undefined) - clima.abertura) < 0.002) clima.abertura = Number(c !== undefined);
      // Posição acumulada das nuvens: mudar a velocidade não pode fazê-las saltar
      clima.vento += dt * (0.012 + (c?.vento ?? 0) * 0.0016);

      clima.clarao *= Math.exp(-dt * 7);
      if (parado || !c?.raios) {
        clima.clarao = 0;
      } else if ((proximoRaio -= dt) <= 0) {
        clima.clarao = 0.5 + Math.random() * 0.5;
        // Intervalo longo de propósito: clarões seguidos podem causar crises em pessoas fotossensíveis
        proximoRaio = 4 + Math.random() * 7;
      }
    };

    const moverBolhas = (dt: number) => {
      bolhas = bolhas.filter((b) => {
        b.vida += dt;
        b.y += (38 + b.raio * 13) * Math.min(b.vida * 3, 1) * dt;
        b.x += Math.sin(b.vida * 5 + b.fase) * (6 + b.raio * 2) * dt;
        if (b.y < nivel - 3) return true;
        // Estoura na superfície
        if (b.raio > 3) ondas.tocar(b.x, nivel - 6, 0.05 * b.raio / 3, 1.4);
        return false;
      });
    };

    const pintarCena = (
      { largura, altura, escala, topo: alturaTopo, regua: larguraRegua, passo }: Enquadramento,
      nivelPx: number, agitoAtual: number, luz: number,
    ) => {
      if (canvas.width !== largura || canvas.height !== altura) {
        canvas.width = largura;
        canvas.height = altura;
        gl.viewport(0, 0, largura, altura);
      }
      gl.useProgram(programa);
      gl.bindVertexArray(vaoCena);
      gl.uniform2f(locais.res, largura, altura);
      gl.uniform1f(locais.escala, escala);
      gl.uniform1f(locais.tempo, tempo + 20);
      gl.uniform1f(locais.nivel, nivelPx);
      gl.uniform1f(locais.passo, passo);
      gl.uniform1f(locais.topo, alturaTopo);
      gl.uniform1f(locais.regua, larguraRegua);
      gl.uniform1f(locais.agito, agitoAtual);
      gl.uniform1f(locais.luz, luz);
      gl.uniform1f(locais.ceu, clima.abertura);
      gl.uniform4f(locais.clima, clima.nuvens, clima.chuva, clima.dia, clima.clarao);
      gl.uniform1f(locais.vento, clima.vento);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const desenhar = (agora: number) => {
      quadro = 0;
      const parado = movimentoReduzido.matches;
      const intervalo = anterior ? Math.max(agora - anterior, 0) : 16;
      anterior = agora;
      const dt = intervalo / 1000;
      const largura = canvas.clientWidth;
      const altura = canvas.clientHeight;
      const alturaTopo = topo.current?.offsetHeight ?? 0;
      const passo = ((altura - alturaTopo) * ESCALA_REGUA) / 100;
      const destino = Math.min(Math.max(alvo.current ?? 0, 0), 100 / ESCALA_REGUA) * passo;

      ondas.redimensionar(largura, altura);
      if (parado) {
        nivel = destino;
        velocidade = agito = 0;
        bolhas = [];
      } else {
        const dtCurto = Math.min(dt, 0.1);
        tempo += dtCurto;
        moverNivel(destino, dt);
        if (nivel > 40 && Math.random() < agito * dtCurto * 50) {
          soltarBolha(Math.random() * largura, Math.random() * nivel * 0.6);
        }
        moverBolhas(dtCurto);
        // Pingos na superfície
        const pingos = clima.chuva * clima.abertura * (largura / 1000) * 34 * dtCurto;
        for (let resta = pingos; resta > Math.random(); resta--) {
          ondas.tocar(Math.random() * largura, nivel - 5, 0.1 + Math.random() * 0.16, 1.3);
        }
      }
      moverClima(Math.min(dt, 0.25), parado);

      // Placa de vídeo lenta: reduz a resolução até a animação ficar fluida. Ignora o
      // primeiro segundo (página carregando) e pausas longas (aba em segundo plano).
      inicio ||= agora;
      if (!parado && agora - inicio > 1000 && intervalo < 500) {
        intervalos.push(intervalo);
        if (intervalos.length === 15) {
          const mediana = intervalos.sort((a, b) => a - b)[7];
          if (mediana > QUADRO_LENTO) {
            resolucao = Math.max(resolucao * Math.max(Math.sqrt(30 / mediana), 0.6), RESOLUCAO_MIN);
          }
          intervalos = [];
        }
      }

      const larguraPx = Math.max(1, Math.round(largura * resolucao));
      const alturaPx = Math.max(1, Math.round(altura * resolucao));
      gl.activeTexture(gl.TEXTURE1);
      if (ondas.avancar(dt, nivel)) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, ondas.colunas, ondas.linhas, 0, gl.RGBA, gl.FLOAT, ondas.dados);
      }

      pintarCena(
        { largura: larguraPx, altura: alturaPx, escala: resolucao, topo: alturaTopo, regua: regua.offsetWidth, passo },
        nivel, agito, parado ? 1 : 1 - (1 - Math.min(tempo / DURACAO_LUZ, 1)) ** 3,
      );

      if (bolhas.length) {
        bolhas.forEach((b, i) => {
          dadosBolhas.set([b.x, b.y, b.raio, Math.min(b.vida * 8, 1) * 0.85], i * 4);
        });
        gl.useProgram(programaBolhas);
        gl.bindVertexArray(vaoBolhas);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufferBolhas);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, dadosBolhas, 0, bolhas.length * 4);
        gl.uniform2f(resBolhas, larguraPx, alturaPx);
        gl.uniform1f(escalaBolhas, resolucao);
        gl.enable(gl.BLEND);
        gl.drawArrays(gl.POINTS, 0, bolhas.length);
        gl.disable(gl.BLEND);
      }

      for (const marca of marcas) {
        const submersa = String(Number(marca.dataset.nivel) * passo < nivel);
        if (marca.dataset.submersa !== submersa) marca.dataset.submersa = submersa;
      }
      const indicador = indicadorRef.current;
      if (indicador) {
        const bloco = indicador.offsetHeight;
        const teto = altura - alturaTopo - bloco;
        // Se a linha de um ano atrás cortaria o número, ele desce para dentro d'água
        const linha = marcaAno.current === undefined ? -1 : marcaAno.current * passo;
        const cruza = linha > destino - 4 && linha < destino + bloco + 4 && destino > bloco * 1.5;
        const recuoAlvo = cruza ? bloco + 8 : 0;
        recuo = parado ? recuoAlvo : recuo + (recuoAlvo - recuo) * (1 - Math.exp(-dt * 7));
        // Com a água baixa, o número para acima do bloco do canto em vez de ficar atrás dele
        const canto = rodape.current;
        if (rotuloAnoRef.current) {
          // Atrás do painel o rótulo ficaria cortado; o botão de comparar já mostra o valor
          const coberto = canto && linha < canto.offsetHeight + 56;
          rotuloAnoRef.current.style.opacity = coberto ? "0" : "1";
        }
        const encosta = canto && canto.offsetLeft < indicador.offsetLeft + indicador.offsetWidth + 8;
        const piso = encosta ? canto.offsetHeight + 24 : 0;
        indicador.style.transform = `translateY(${-Math.min(Math.max(nivel - recuo, piso), teto)}px)`;
      }
      if (numeroRef.current && alvo.current !== undefined) {
        // O número sai da altura real da água; quando ela para, vale a medição exata
        const texto = nivel === destino ? formatar(alvo.current, 0) : formatar(nivel / passo, 2);
        if (numeroRef.current.textContent !== texto) numeroRef.current.textContent = texto;
      }
      if (!parado && visivel) agendar();
    };
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(desenhar);
    };

    const posicao = (e: PointerEvent) => {
      const area = canvas.getBoundingClientRect();
      return { x: e.clientX - area.left, y: area.bottom - e.clientY, t: e.timeStamp };
    };
    const aoMover = (e: PointerEvent) => {
      if (movimentoReduzido.matches) return;
      const atual = posicao(e);
      const antes = ponteiro;
      ponteiro = atual;
      if (!antes || atual.t - antes.t > 200) return;

      const distancia = Math.hypot(atual.x - antes.x, atual.y - antes.y);
      if (distancia < 1) return;
      const rapidez = Math.min(distancia / Math.max(atual.t - antes.t, 1) / 1.6, 1);
      const passos = Math.min(Math.ceil(distancia / 9), 40);
      for (let i = 1; i <= passos; i++) {
        const x = antes.x + ((atual.x - antes.x) * i) / passos;
        const y = antes.y + ((atual.y - antes.y) * i) / passos;
        if (y > nivel + 4) continue;
        ondas.tocar(x, Math.min(y, nivel - 4), 0.05 + rapidez * 0.16);
        if (Math.random() < rapidez * 0.22) soltarBolha(x + (Math.random() - 0.5) * 14, y - Math.random() * 12);
      }
      // Entrou ou saiu da água: respingo
      if (antes.y > nivel !== atual.y > nivel) {
        ondas.tocar(atual.x, nivel - 8, 0.35 + rapidez * 0.5, 3.2);
        for (let i = 0; i < 4 + rapidez * 8; i++) {
          soltarBolha(atual.x + (Math.random() - 0.5) * 44, nivel - 12 - Math.random() * 46);
        }
      }
    };
    const aoTocar = (e: PointerEvent) => {
      if (movimentoReduzido.matches) return;
      ponteiro = posicao(e);
      if (ponteiro.y > nivel) return;
      ondas.tocar(ponteiro.x, ponteiro.y, 0.9, 3.4);
      for (let i = 0; i < 12; i++) {
        soltarBolha(ponteiro.x + (Math.random() - 0.5) * 40, ponteiro.y + (Math.random() - 0.5) * 40);
      }
    };
    const contextoPerdido = () => {
      foto.current = null;
      setSemWebGL(true);
    };

    foto.current = (ctx, pct, enquadramento) => {
      pintarCena(enquadramento, pct * enquadramento.passo, 0, 1);
      ctx.drawImage(canvas, 0, 0);
      // Volta ao tamanho normal antes de o navegador mostrar o quadro
      cancelAnimationFrame(quadro);
      desenhar(performance.now());
    };
    // Fora da tela, com a página rolada até o texto, a animação para
    const observador = new IntersectionObserver(([entrada]) => {
      visivel = entrada.isIntersecting;
      if (visivel) agendar();
    });
    observador.observe(canvas);
    redesenhar.current = agendar;
    agendar();
    window.addEventListener("resize", agendar);
    window.addEventListener("pointermove", aoMover, { passive: true });
    window.addEventListener("pointerdown", aoTocar, { passive: true });
    movimentoReduzido.addEventListener("change", agendar);
    canvas.addEventListener("webglcontextlost", contextoPerdido);

    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      redesenhar.current = undefined;
      foto.current = null;
      window.removeEventListener("resize", agendar);
      window.removeEventListener("pointermove", aoMover);
      window.removeEventListener("pointerdown", aoTocar);
      movimentoReduzido.removeEventListener("change", agendar);
      canvas.removeEventListener("webglcontextlost", contextoPerdido);
      gl.deleteTexture(ruido);
      gl.deleteTexture(texturaOndas);
      gl.deleteBuffer(bufferCena);
      gl.deleteBuffer(bufferBolhas);
      gl.deleteVertexArray(vaoCena);
      gl.deleteVertexArray(vaoBolhas);
      gl.deleteProgram(programa);
      gl.deleteProgram(programaBolhas);
    };
  }, [topo, rodape, foto]);

  const alturaSimples = `${(porcentagem ?? 0) * ESCALA_REGUA}%`;

  return (
    <>
      {!semWebGL && <canvas ref={canvasRef} aria-hidden="true" />}
      <Palco>
        {semWebGL && <AguaSimples style={{ height: alturaSimples }} />}
        <Regua ref={reguaRef} $simples={semWebGL} aria-hidden="true">
          {DEZENAS.map((dezena) => (
            <Graduacao key={dezena} data-nivel={dezena} style={{ bottom: `${dezena * ESCALA_REGUA}%` }}>
              {dezena}
            </Graduacao>
          ))}
        </Regua>
        {anoPassado !== undefined && (
          <MarcaAno
            aria-hidden="true"
            $abaixo={anoPassado > 95}
            style={{ bottom: `${Math.min(anoPassado, 100 / ESCALA_REGUA) * ESCALA_REGUA}%` }}
          >
            <span ref={rotuloAnoRef}>Há 1 ano: {formatar(anoPassado, 0)}</span>
          </MarcaAno>
        )}
        <Indicador
          ref={indicadorRef}
          $visivel={porcentagem !== undefined}
          style={semWebGL ? { bottom: alturaSimples, transform: "none" } : undefined}
        >
          {semWebGL
            ? <span aria-hidden="true">{porcentagem !== undefined && formatar(porcentagem, 0)}</span>
            : <span ref={numeroRef} aria-hidden="true" />}
          {children}
        </Indicador>
      </Palco>
    </>
  );
}
