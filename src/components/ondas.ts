/** Lado de cada célula da malha, em px CSS (cresce em telas grandes) */
const CELULA = 7;
const MAX_COLUNAS = 240;
const PASSO = 1 / 60;

/**
 * Ondas causadas pelo ponteiro: uma malha de alturas em que cada célula puxa as
 * vizinhas. A origem fica embaixo à esquerda, como no WebGL.
 */
export default class Ondas {
  colunas = 0;
  linhas = 0;
  /** RGBA por célula: altura, inclinação em x, inclinação em y, 0 */
  dados = new Float32Array(0);
  private largura = 0;
  private alturaPx = 0;
  private celula = CELULA;
  private altura = new Float32Array(0);
  private velocidade = new Float32Array(0);
  private sobra = 0;
  private ativa = 0;
  private mudouTamanho = false;

  redimensionar(largura: number, altura: number) {
    if (largura === this.largura && altura === this.alturaPx) return;
    this.largura = largura;
    this.alturaPx = altura;
    this.celula = Math.max(CELULA, largura / MAX_COLUNAS);
    this.colunas = Math.max(4, Math.ceil(largura / this.celula));
    this.linhas = Math.max(4, Math.ceil(altura / this.celula));
    const total = this.colunas * this.linhas;
    this.altura = new Float32Array(total);
    this.velocidade = new Float32Array(total);
    this.dados = new Float32Array(total * 4);
    this.ativa = 0;
    this.mudouTamanho = true;
  }

  /** Empurra a água em volta de (x, y), em px a partir da base. */
  tocar(x: number, y: number, forca: number, raio = 2.2) {
    const cx = x / this.celula, cy = y / this.celula;
    const alcance = Math.ceil(raio * 2);
    for (let j = Math.max(1, Math.floor(cy) - alcance); j <= Math.min(this.linhas - 2, cy + alcance); j++) {
      for (let i = Math.max(1, Math.floor(cx) - alcance); i <= Math.min(this.colunas - 2, cx + alcance); i++) {
        const dist = ((i - cx) ** 2 + (j - cy) ** 2) / (raio * raio);
        const k = j * this.colunas + i;
        this.altura[k] = Math.max(-1, Math.min(1, this.altura[k] - forca * Math.exp(-dist)));
      }
    }
    this.ativa = 6;
  }

  /** Avança a simulação. Retorna true se os dados mudaram e precisam ir para a GPU. */
  avancar(dt: number, nivel: number): boolean {
    if (this.ativa <= 0) {
      const mudou = this.mudouTamanho;
      this.mudouTamanho = false;
      return mudou;
    }
    this.ativa -= dt;
    this.sobra = Math.min(this.sobra + dt, PASSO * 3);
    if (this.ativa <= 0) {
      this.altura.fill(0);
      this.velocidade.fill(0);
      this.dados.fill(0);
      return true;
    }
    if (this.sobra < PASSO) return false;

    const { altura: h, velocidade: v, colunas: c, linhas: l, dados } = this;
    // Acima da superfície não há água para ondular
    const topo = Math.min(l - 1, Math.ceil(nivel / this.celula) + 1);
    for (; this.sobra >= PASSO; this.sobra -= PASSO) {
      for (let j = 1; j < topo; j++) {
        for (let k = j * c + 1, fim = j * c + c - 1; k < fim; k++) {
          const acima = j + 1 < topo ? h[k + c] : h[k];
          v[k] = (v[k] + ((h[k - 1] + h[k + 1] + h[k - c] + acima) / 4 - h[k]) * 0.9) * 0.982;
        }
      }
      for (let k = c; k < topo * c; k++) h[k] = (h[k] + v[k]) * 0.996;
      h.fill(0, topo * c);
      v.fill(0, topo * c);
    }
    for (let j = 1; j < l - 1; j++) {
      for (let k = j * c + 1, fim = j * c + c - 1; k < fim; k++) {
        const acima = j + 1 < topo ? h[k + c] : h[k];
        dados[k * 4] = h[k];
        dados[k * 4 + 1] = (h[k + 1] - h[k - 1]) / 2;
        dados[k * 4 + 2] = j < topo ? (acima - h[k - c]) / 2 : 0;
      }
    }
    return true;
  }
}
