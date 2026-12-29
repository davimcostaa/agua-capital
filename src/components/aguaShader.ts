export const VERTEX = `#version 300 es
in vec2 pos;
void main() { gl_Position = vec4(pos, 0.0, 1.0); }
`;

/**
 * A cena inteira: a parede de concreto da barragem, a régua esmaltada e a água.
 *
 * A água é vista de dentro, como através do vidro de um aquário. Para cada pixel abaixo
 * da linha d'água, um raio sai da câmera submersa e encontra:
 *  - a superfície vista por baixo (refração do céu ou reflexão interna total), ou
 *  - o fundo de areia, iluminado por cáusticas.
 * O resultado é absorvido com a distância e recebe feixes de luz, partículas e bolhas.
 */
export const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uRes;     // tamanho do canvas, em px físicos
uniform float uScale;  // px físicos por px CSS
uniform float uTime;
uniform float uLevel;  // altura da água, em px CSS
uniform float uPasso;  // px CSS por ponto percentual da régua
uniform float uTopo;   // altura da crista (cabeçalho), em px CSS
uniform float uRegua;  // largura da régua, em px CSS
uniform float uAgito;  // 0 = água calma, 1 = enchendo
uniform float uLuz;    // 0 a 1: a luz descendo pela barragem na entrada
uniform float uCeu;    // 0 = parede da barragem, 1 = céu do reservatório
uniform vec4 uClima;   // nuvens, chuva, dia (1) ou noite (0), clarão do raio
uniform float uVento;  // deslocamento acumulado das nuvens
uniform sampler2D uNoise;
uniform sampler2D uOndas; // ondas do ponteiro: x = altura, yz = inclinação
out vec4 fragColor;

const float FOCAL = 0.55;
const vec3 SUN = normalize(vec3(0.25, 1.0, 0.55));
const vec3 ABSORB = vec3(1.15, 0.24, 0.15);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Ruído pré-calculado (criarRuido): x = valor, yz = derivadas
vec3 noised(vec2 p) {
  vec3 n = textureLod(uNoise, p / 64.0, 0.0).xyz;
  return vec3(n.x, n.yz * 4.0 - 2.0);
}
float noise(vec2 p) { return textureLod(uNoise, p / 64.0, 0.0).x; }

// Ondulação da superfície: camadas que correm em direções diferentes.
// Retorna a altura em x e a inclinação em yz.
vec3 swell(vec2 p) {
  float t = uTime, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8) * 1.9;
  mat2 m = mat2(1.0);
  vec3 h = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 n = noised(p + vec2(t * 0.55, t * 0.3));
    h += a * vec3(n.x, n.yz * m);
    p = r * p + 7.3;
    m = r * m;
    t *= -1.15;
    a *= 0.48;
  }
  return h;
}

// Rede de luz projetada no fundo
float caustics(vec2 p) {
  float t = uTime * 0.35;
  vec2 w = vec2(noise(p * 0.8 + t), noise(p * 0.8 - t + 9.0)) * 1.4;
  float a = 1.0 - abs(2.0 * noise(p * 1.3 + w + t) - 1.0);
  float b = 1.0 - abs(2.0 * noise(p * 1.7 - w.yx - t * 0.8 + 4.0) - 1.0);
  return pow(a, 7.0) * 0.8 + pow(b, 7.0) * 0.6 + pow(a * b, 4.0) * 1.2;
}

// Linha d'água junto ao vidro, em px
float wave(float x) {
  float t = uTime;
  return 3.2 * sin(x * 0.0085 + t * 1.1)
       + 1.9 * sin(x * 0.019 - t * 1.55 + 1.3)
       + 0.9 * sin(x * 0.043 + t * 2.3 + 0.4)
       + 1.4 * (noise(vec2(x * 0.03 - t * 0.7, t * 0.5)) - 0.5)
       + uAgito * (9.0 * sin(x * 0.0065 - t * 2.6) + 5.0 * sin(x * 0.017 + t * 4.3)
                   + 14.0 * (noise(vec2(x * 0.022, t * 1.8)) - 0.5));
}

// Cor da água ao longe, conforme a direção do olhar
vec3 scatter(float y) {
  vec3 c = mix(vec3(0.004, 0.10, 0.17), vec3(0.012, 0.25, 0.36), smoothstep(-0.7, 0.05, y));
  return mix(c, vec3(0.05, 0.47, 0.58), smoothstep(0.0, 0.8, y));
}

vec3 surfaceBelow(vec3 rd, vec2 hit, float dist) {
  vec3 h = swell(hit * 5.0);
  vec2 g = h.yz * 0.75 / (1.0 + dist * 0.35);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

  float ci = dot(rd, n);
  // Acima do ângulo crítico a luz do céu entra; abaixo, a superfície vira espelho
  float open = smoothstep(0.58, 0.80, ci);
  vec3 refr = refract(rd, -n, 1.33);
  float sun = max(dot(refr, SUN), 0.0);
  vec3 sky = mix(vec3(0.30, 0.66, 0.80), vec3(0.62, 0.90, 0.96), clamp(refr.y, 0.0, 1.0));
  sky += vec3(1.0, 0.95, 0.82) * (pow(sun, 24.0) * 0.45 + pow(sun, 220.0) * 1.6);

  vec3 mirror = scatter(reflect(rd, -n).y) * 1.15 + vec3(0.0, 0.05, 0.06) * h.x;
  return mix(mirror, sky, open);
}

vec3 floorColor(vec2 hit, float light) {
  float grain = noise(hit * 90.0) * 0.12 + noise(hit * 14.0) * 0.16;
  float ripples = sin(hit.y * 34.0 + noise(hit * 5.0) * 7.0) * 0.05;
  vec3 sand = vec3(0.60, 0.55, 0.42) * (0.72 + grain + ripples);
  return sand * (0.34 + caustics(hit * 5.5) * 0.85) * light;
}

float particles(vec2 p, float size, float speed) {
  p = p * size + vec2(uTime * speed, -uTime * speed * 0.35);
  vec2 id = floor(p), f = fract(p) - 0.5;
  float r = hash(id);
  vec2 o = (vec2(r, fract(r * 57.3)) - 0.5) * 0.7;
  float blink = 0.55 + 0.45 * sin(uTime * 0.8 + r * 40.0);
  return step(0.55, r) * smoothstep(0.045, 0.0, length(f - o)) * blink;
}

float bubbles(vec2 p, float size, float speed) {
  p *= size;
  float col = floor(p.x);
  float r = hash(vec2(col, size));
  if (r < 0.66) return 0.0;
  p.y -= uTime * speed * (0.7 + r);
  vec2 id = vec2(col, floor(p.y));
  float k = hash(id + 3.1);
  if (k < 0.62) return 0.0;
  vec2 f = vec2(fract(p.x), fract(p.y)) - 0.5;
  f.x += 0.16 * sin(uTime * 2.0 + k * 30.0);
  float rad = 0.05 + 0.09 * fract(k * 91.7);
  float d = length(f);
  float rim = smoothstep(rad, rad * 0.8, d) * smoothstep(rad * 0.35, rad, d);
  float glint = smoothstep(rad * 0.32, 0.0, length(f - vec2(-0.35, 0.4) * rad));
  return rim * 0.55 + glint;
}

// Concreto da barragem. "acima" é a distância até a linha d'água, em px.
vec3 concreto(vec2 px, vec2 res, float acima) {
  float yCrista = px.y - (res.y - uTopo);
  bool crista = yCrista > 0.0;

  vec3 a = noised(px * 0.02);
  vec3 b = noised(px * 0.11 + 7.0);
  vec3 c = noised(px * 0.45 + 3.0);
  float lum = 0.5 + (a.x - 0.5) * 0.36 + (b.x - 0.5) * 0.18 + (c.x - 0.5) * 0.12;
  lum -= (a.y * 0.3 + a.z * 0.6 + b.y * 0.3 + b.z * 0.6 + c.z * 0.4) * 0.05;
  lum -= 0.20 * smoothstep(0.84, 0.92, noise(px * 0.28 + 31.0));

  if (!crista) {
    // Painéis de fôrma: juntas e furos dos tirantes
    vec2 cel = vec2(380.0, 208.0);
    vec2 q = px - vec2(uRegua, 0.0);
    q.x += mod(floor(q.y / cel.y), 2.0) * 190.0;
    vec2 id = floor(q / cel);
    vec2 f = q - id * cel;
    vec2 e = min(f, cel - f);
    float junta = min(e.x, e.y) + (b.x - 0.5) * 1.2;
    lum += (hash(id + 0.5) - 0.5) * 0.13;
    lum -= 0.26 * smoothstep(2.0, 0.4, junta);
    lum += 0.09 * smoothstep(1.4, 0.0, abs(junta - 3.0));
    float furo = length(e - 36.0);
    lum -= 0.34 * smoothstep(5.0, 3.6, furo);
    lum += 0.10 * smoothstep(1.4, 0.0, abs(furo - 5.6));
    // Escorridos de chuva
    float escorrido = noise(vec2(px.x * 0.07, px.y * 0.006 + 3.0)) * noise(vec2(px.x * 0.23, px.y * 0.004));
    lum -= smoothstep(0.28, 0.6, escorrido) * 0.20;
  }

  vec3 col = mix(vec3(0.004, 0.024, 0.062), vec3(0.105, 0.215, 0.330), clamp(lum, 0.0, 1.0));
  if (crista) {
    col = col * 1.25 + vec3(0.02, 0.07, 0.10) * smoothstep(3.0, 0.0, yCrista);
  } else {
    col *= 0.62 + 0.62 * px.y / res.y;
    col *= 1.0 - 0.62 * exp(yCrista / 16.0);
  }

  // Faixa molhada logo acima da água, com a marca de cal na borda
  float borda = 30.0 + 44.0 * (noise(vec2(px.x * 0.018, 2.0)) - 0.3) + 10.0 * b.x;
  col *= 1.0 - 0.5 * smoothstep(borda, borda - 12.0, acima);
  col += vec3(0.05, 0.08, 0.09) * exp(-pow((acima - borda) / 3.0, 2.0)) * c.x;

  // A água devolve luz para a parede
  if (acima < 170.0) {
    col += vec3(0.08, 0.34, 0.38) * exp(-acima / 48.0) * smoothstep(170.0, 120.0, acima)
         * (caustics(vec2(px.x, acima * 2.2) / 70.0) * 0.5 + 0.12);
  }
  return col;
}

float nuvens(vec2 p) {
  float f = 0.0, a = 0.52;
  for (int i = 0; i < 4; i++) {
    f += a * noise(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.05 + 11.7;
    a *= 0.5;
  }
  return f;
}

// Céu sobre o reservatório. "acima" é a distância até a linha d'água, em px.
vec3 ceu(vec2 px, vec2 res, float acima) {
  float vao = max(res.y - uLevel, 60.0);
  float alt = clamp(acima / vao, 0.0, 1.0);
  float dia = uClima.z, nub = uClima.x;

  vec3 col = mix(mix(vec3(0.030, 0.070, 0.140), vec3(0.004, 0.012, 0.042), alt),
                 mix(vec3(0.34, 0.50, 0.58), vec3(0.030, 0.155, 0.380), pow(alt, 0.65)), dia);
  vec3 cinza = mix(vec3(0.022, 0.032, 0.050), vec3(0.200, 0.245, 0.290), dia);
  col = mix(col, cinza, smoothstep(0.45, 1.0, nub) * 0.85);

  // Sol ou lua, e estrelas
  // Sem cabeçalho (imagem para stories), fica no alto, longe do nome da barragem
  vec2 lugar = uTopo > 0.0 ? vec2(0.60, 0.52) : vec2(0.78, 0.80);
  vec2 astro = px - vec2(res.x * lugar.x, uLevel + vao * lugar.y);
  float r = length(astro);
  vec3 sol = vec3(2.6, 2.3, 1.7) * smoothstep(23.0, 20.0, r) + vec3(0.70, 0.56, 0.34) * exp(-r / 70.0);
  vec3 lua = vec3(1.0, 1.02, 0.96) * smoothstep(17.0, 15.5, r) * (0.72 + 0.4 * noise(astro * 0.16 + 5.0))
           + vec3(0.07, 0.10, 0.15) * exp(-r / 60.0);
  vec2 q = px / 23.0;
  float h = hash(floor(q));
  vec2 onde = fract(q) - 0.5 - (vec2(fract(h * 41.3), fract(h * 97.1)) - 0.5) * 0.7;
  float estrela = step(0.72, h) * smoothstep(0.065, 0.0, length(onde)) * (0.55 + 0.45 * sin(uTime * 1.6 + h * 60.0));
  col += mix(lua + vec3(0.75, 0.85, 1.0) * estrela * smoothstep(0.05, 0.4, alt) * step(24.0, r), sol, dia)
       * (1.0 - smoothstep(0.60, 0.88, nub));

  // Nuvens: achatadas perto do horizonte, iluminadas pelo lado do astro
  float persp = 1.0 + 0.9 * (1.0 - alt);
  vec2 n = vec2((px.x - res.x * 0.5) * 0.0052 * persp, acima * 0.0125 * persp) + vec2(uVento, 0.0) + 3.0;
  float f = nuvens(n);
  float lado = nuvens(n - normalize(astro + 0.01) * vec2(0.16, 0.22));
  float lim = mix(0.80, 0.24, nub);
  float dens = smoothstep(lim, lim + 0.26, f) * smoothstep(0.0, 0.06, nub);
  float claro = clamp(0.55 + (f - lado) * 2.6, 0.0, 1.0);
  vec3 corNuvem = mix(vec3(0.20, 0.25, 0.32), vec3(0.95, 0.98, 1.0), claro) * mix(1.0, 0.42, smoothstep(0.0, 0.7, uClima.y));
  corNuvem *= mix(0.085, 1.0, dia) * mix(1.0, 0.72, smoothstep(0.7, 1.0, nub));
  col = mix(col, corNuvem, dens * 0.94);
  col += vec3(0.55, 0.66, 0.90) * uClima.w * (0.25 + dens * claro);

  // Morros do cerrado na outra margem
  float copa = 2.5 * noise(vec2(px.x * 0.24, 1.0));
  float longe = 20.0 + 40.0 * noise(vec2(px.x * 0.0065, 4.0)) + copa;
  float perto = 7.0 + 22.0 * noise(vec2(px.x * 0.011, 9.0)) + copa * 1.6;
  float luz = mix(0.16, 1.0, dia) * mix(1.0, 0.6, nub) + uClima.w * 0.5;
  col = mix(col, vec3(0.075, 0.155, 0.170) * luz, smoothstep(0.8, -0.8, acima - longe));
  col = mix(col, vec3(0.025, 0.070, 0.055) * luz, smoothstep(0.8, -0.8, acima - perto));
  return col;
}

// Três camadas de pingos, inclinados pelo vento
float pingos(vec2 px) {
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    vec2 q = vec2(px.x + px.y * 0.10, px.y) * vec2(0.055 + k * 0.022, 0.0070 + k * 0.0022);
    float coluna = hash(vec2(floor(q.x), k + 2.0));
    q.y += uTime * (4.2 - k * 0.5) + coluna * 9.0;
    float r = hash(vec2(floor(q.x) + k * 17.0, floor(q.y)));
    vec2 f = fract(q);
    float x = abs(f.x - 0.5 - (r - 0.5) * 0.7);
    s += step(1.0 - uClima.y * 0.85, r) * smoothstep(0.075, 0.02, x)
       * smoothstep(0.0, 0.40, f.y) * smoothstep(0.46, 0.41, f.y) * (1.0 - k * 0.25);
  }
  return s;
}

// Régua limnimétrica: placas de aço esmaltado parafusadas na parede
vec3 placa(vec2 px) {
  float v = px.y / uPasso;
  float dir = uRegua - px.x;
  vec3 col = vec3(2.05, 0.32, 0.008) * (0.80 + 0.28 * sin(3.1416 * px.x / uRegua));
  col *= 0.90 + 0.2 * noise(vec2(px.x * 0.12, px.y * 0.012));

  // Graduação de 1%, 5% e 10%
  float i = floor(v + 0.5);
  float dezena = step(abs(mod(i + 0.5, 10.0) - 0.5), 0.1);
  float cinco = step(abs(mod(i + 0.5, 5.0) - 0.5), 0.1);
  float comp = mix(mix(9.0, 17.0, cinco), 26.0, dezena);
  float esp = mix(mix(0.7, 1.0, cinco), 4.0, dezena);
  float traco = smoothstep(esp + 0.6, esp - 0.4, abs(v - i) * uPasso)
              * smoothstep(comp + 5.6, comp + 4.6, dir) * smoothstep(4.4, 5.4, dir)
              * step(0.5, i) * step(i, 100.0);
  col = mix(col, vec3(1.55, 1.5, 1.38), traco);

  // Emendas entre as placas e parafusos
  float s = mod(v - 15.0, 20.0);
  float emenda = min(s, 20.0 - s) * uPasso;
  col *= 1.0 - 0.75 * smoothstep(1.7, 0.6, emenda);
  vec2 par = vec2(px.x - 11.0, emenda - 11.0);
  float r = length(par);
  col *= 1.0 - 0.55 * smoothstep(7.0, 4.0, r);
  vec3 metal = vec3(0.30, 0.34, 0.38) * (0.8 - par.y * 0.12) * (1.0 - 0.7 * smoothstep(1.1, 0.5, abs(par.x + par.y * 0.6)));
  col = mix(col, metal, smoothstep(4.4, 3.6, r));

  // Lascas no esmalte, mais comuns nas bordas
  float gasto = noise(px * 0.055 + 11.0) * 0.55 + noise(px * 0.19 + 5.0) * 0.45;
  float lim = 0.90 - 0.21 * exp(-min(dir, px.x) / 5.0) - 0.07 * exp(-emenda / 5.0);
  vec3 ferrugem = mix(vec3(0.05, 0.02, 0.015), vec3(0.26, 0.085, 0.03), noise(px * 0.5));
  col *= 1.0 - 0.35 * smoothstep(lim - 0.035, lim, gasto);
  col = mix(col, ferrugem, smoothstep(lim, lim + 0.015, gasto));
  return col * (1.0 - 0.6 * smoothstep(2.0, 0.0, dir));
}

vec3 agua(vec2 px, vec2 res, float d, vec3 onda) {
  vec2 p = vec2(px.x - res.x * 0.5, px.y) / res.y;
  p += onda.yz * 0.05;
  float level = uLevel / res.y;
  float depth = max(d, 0.0) / res.y;
  float cam = level * 0.42;

  vec3 ray = vec3(p.x, p.y - cam, FOCAL);
  vec3 rd = normalize(ray);
  vec3 far = scatter(rd.y);

  // Distância até a superfície (raios para cima) ou até o fundo (para baixo)
  float reach = ray.y > 0.0 ? level - cam : cam;
  float k = reach / max(abs(ray.y), 1e-4);
  vec2 hit = ray.xz * k;
  float dist = length(ray) * max(k - 1.0, 0.0);

  vec3 col = far;
  if (dist < 9.0) {
    vec3 obj = ray.y > 0.0
      ? surfaceBelow(rd, hit, dist)
      : floorColor(hit, exp(-level * 0.55));
    vec3 through = exp(-ABSORB * (dist * 1.5 + (ray.y > 0.0 ? 0.0 : level * 0.7)));
    float fog = 1.0 - exp(-dist * 0.75);
    col = mix(obj * through, far, fog);
  }

  // Feixes de luz que descem da superfície
  float ang = (p.x - 0.28) / (level + 0.75 - p.y);
  float shafts = noise(vec2(ang * 9.0, uTime * 0.16)) * noise(vec2(ang * 23.0 + 5.0, uTime * 0.24));
  shafts = smoothstep(0.18, 0.75, shafts) * exp(-depth * 1.9) * smoothstep(0.0, 0.07, depth);
  col += vec3(0.32, 0.72, 0.74) * shafts * 0.55;

  float sub = smoothstep(0.012, 0.05, depth);
  col += vec3(0.55, 0.85, 0.88) * sub
       * (particles(p, 16.0, 0.10) * 0.28 + particles(p + 3.7, 29.0, 0.16) * 0.18);
  col += vec3(0.70, 0.93, 0.97) * sub
       * (bubbles(p, 17.0, 0.9) * 0.45 + bubbles(p + 1.9, 31.0, 1.3) * 0.28);
  return col;
}

void main() {
  vec2 px = gl_FragCoord.xy / uScale;
  vec2 res = uRes / uScale;
  bool naRegua = px.x < uRegua && px.y < res.y - uTopo;

  vec3 onda = textureLod(uOndas, px / res, 0.0).xyz;
  float naLinha = textureLod(uOndas, vec2(px.x, uLevel - 5.0) / res, 0.0).x;
  float d = uLevel + (wave(px.x) + naLinha * 26.0) * smoothstep(0.0, 30.0, uLevel) - px.y;
  if (uLevel < 0.5) d = -px.y - 200.0;
  float dentro = smoothstep(-0.8, 0.8, d);

  vec3 col = vec3(0.0);
  if (dentro < 1.0) {
    // A troca entre parede e céu corre de cima para baixo
    float troca = uCeu <= 0.0 ? 0.0 : uCeu >= 1.0 ? 1.0
      : smoothstep(0.0, 0.3, uCeu * 1.5 - (res.y - px.y) / res.y - 0.2 * noise(px * 0.02));
    if (naRegua) {
      col = placa(px) * mix(1.0, mix(0.42, 1.0, uClima.z) + uClima.w * 0.5, uCeu);
    } else {
      if (troca < 1.0) col = concreto(px, res, -d);
      if (troca > 0.0) col = mix(col, ceu(px, res, -d), troca);
    }
    if (uClima.y > 0.01) {
      col += vec3(0.42, 0.52, 0.60) * pingos(px) * uCeu * mix(0.45, 0.75, uClima.z);
    }
    float luz = smoothstep(0.0, 0.45, uLuz * 1.5 - (res.y - px.y) / res.y);
    col *= mix(0.22, 1.0, luz);
  }
  if (dentro > 0.0) {
    vec3 sub;
    if (naRegua) {
      // Mesma placa, vista através da água: torta, azulada e com cáusticas
      vec2 torto = px + vec2(1.5 * sin(px.y * 0.045 + uTime * 1.4), 0.0) + onda.yz * 26.0;
      torto.x = clamp(torto.x, 0.0, uRegua - 0.5);
      float prof = max(d, 0.0) / res.y;
      sub = placa(torto) * exp(-vec3(1.9, 0.35, 0.25) * (0.42 + prof * 0.9));
      sub *= 0.75 + caustics(px / 85.0) * 0.9 * exp(-prof * 1.5);
      sub += vec3(0.0, 0.085, 0.12);
    } else {
      sub = agua(px, res, d, onda);
    }
    // A água escurece com nuvens e à noite
    float ambiente = mix(0.40, 1.0 - 0.38 * uClima.x, uClima.z) + uClima.w * 0.45;
    sub *= mix(1.0, ambiente, uCeu);

    // Brilho e sombra nas cristas das ondas do ponteiro
    float brilho = dot(onda.yz, vec2(-0.5, -0.86));
    sub += vec3(0.45, 0.85, 0.90) * max(brilho, 0.0) * 0.9;
    sub *= 1.0 - clamp(-brilho, 0.0, 0.5) * 0.9;

    // Menisco: fio de luz na borda e sombra fina logo abaixo
    sub *= 1.0 - 0.28 * exp(-pow((d - 6.0) / 3.5, 2.0));
    sub += vec3(0.75, 0.95, 1.0) * exp(-pow((d - 1.2) / 1.3, 2.0)) * 0.62;
    sub += vec3(0.10, 0.30, 0.34) * exp(-max(d, 0.0) / 16.0) * 0.45;
    // Espuma enquanto a barragem enche
    float espuma = noise(vec2(px.x * 0.09, d * 0.12 + uTime * 2.0)) * noise(vec2(px.x * 0.31 + 9.0, d * 0.3 + uTime * 3.0));
    sub += vec3(0.75, 0.90, 0.92) * uAgito * smoothstep(0.12, 0.5, espuma) * exp(-max(d, 0.0) / 24.0);
    col = mix(col, sub, dentro);
  }
  // Sombra que a régua projeta ao lado
  if (!naRegua && px.y < res.y - uTopo) col *= 1.0 - 0.5 * (dentro < 1.0 ? 1.0 - uCeu : 1.0) * exp(-(px.x - uRegua) / 9.0);

  col = 1.0 - exp(-col * 1.55);
  col = pow(col, vec3(0.88));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 200.0;
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/** Bolhas soltas pelo ponteiro: um ponto por bolha, desenhado por cima da cena. */
export const VERTEX_BOLHAS = `#version 300 es
in vec4 bolha; // x, y, raio (px CSS), opacidade
uniform vec2 uRes;
uniform float uScale;
out float vAlfa;
void main() {
  gl_Position = vec4(bolha.xy * uScale / uRes * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = max(bolha.z * 2.0 * uScale, 2.0);
  vAlfa = bolha.w;
}
`;

export const FRAGMENT_BOLHAS = `#version 300 es
precision highp float;
in float vAlfa;
out vec4 fragColor;
void main() {
  vec2 f = gl_PointCoord * 2.0 - 1.0;
  float r = length(f);
  float aro = smoothstep(1.0, 0.86, r) * smoothstep(0.45, 0.95, r);
  float luz = smoothstep(0.34, 0.0, length(f - vec2(-0.35, -0.4)));
  float a = clamp(aro * 0.6 + luz * 0.9 + 0.06 * step(r, 1.0), 0.0, 1.0) * vAlfa;
  fragColor = vec4(vec3(0.80, 0.96, 1.0) * a, a);
}
`;

export const RUIDO_TAMANHO = 512;

/**
 * Ruído suave que se repete a cada 64 células, com as derivadas junto. Calcular isso
 * por pixel no shader é pesado demais para placas integradas.
 */
export function criarRuido(): Uint8Array {
  const CELULAS = 64;
  const porCelula = RUIDO_TAMANHO / CELULAS;
  const grade = Float32Array.from({ length: CELULAS * CELULAS }, () => Math.random());
  const valor = (x: number, y: number) => grade[(y % CELULAS) * CELULAS + (x % CELULAS)];
  const curva = (f: number) => f * f * f * (f * (f * 6 - 15) + 10);
  const derivada = (f: number) => 30 * f * f * (f * (f - 2) + 1);
  const dados = new Uint8Array(RUIDO_TAMANHO * RUIDO_TAMANHO * 4);

  for (let j = 0, i = 0; j < RUIDO_TAMANHO; j++) {
    const y = (j + 0.5) / porCelula, cy = Math.floor(y), fy = y - cy;
    for (let k = 0; k < RUIDO_TAMANHO; k++, i += 4) {
      const x = (k + 0.5) / porCelula, cx = Math.floor(x), fx = x - cx;
      const a = valor(cx, cy), b = valor(cx + 1, cy);
      const c = valor(cx, cy + 1), d = valor(cx + 1, cy + 1);
      const u = curva(fx), v = curva(fy), e = a - b - c + d;
      dados[i] = 255 * (a + (b - a) * u + (c - a) * v + e * u * v);
      dados[i + 1] = 255 * (0.5 + 0.25 * derivada(fx) * (b - a + e * v));
      dados[i + 2] = 255 * (0.5 + 0.25 * derivada(fy) * (c - a + e * u));
      dados[i + 3] = 255;
    }
  }
  return dados;
}
