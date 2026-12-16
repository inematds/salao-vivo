// Lê um quadro em tons de cinza e diz, por mesa, se há algo diferente da mesa vazia
// (presenca) e se algo se mexeu desde o quadro anterior (movimento).
// Não identifica pessoas: não há modelo de IA nem reconhecimento facial aqui.

export const VISAO = { difPixel: 28, fracPresenca: 0.08, difMov: 18, fracMov: 0.008 };

function dentro(x, y, pts) {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}

// mesas[].pontos em frações do quadro: [[0.1,0.2],[0.3,0.2],[0.3,0.4],[0.1,0.4]]
export function criarVisao({ mesas, largura, altura, opcoes = {} }) {
  const O = { ...VISAO, ...opcoes };
  const naMesa = new Uint8Array(largura * altura);
  const zonas = mesas.map((m) => {
    const px = [];
    for (let y = 0; y < altura; y++) {
      for (let x = 0; x < largura; x++) {
        if (dentro((x + 0.5) / largura, (y + 0.5) / altura, m.pontos)) {
          px.push(y * largura + x);
          naMesa[y * largura + x] = 1;
        }
      }
    }
    if (!px.length) throw new Error(`mesa ${m.id}: zona vazia, confira os pontos`);
    return { id: m.id, px };
  });

  let ref = null;
  let ant = null;

  // Mudança geral de luz: mediana da diferença fora das mesas.
  function luz(q) {
    const hist = new Uint32Array(511);
    let n = 0;
    for (let i = 0; i < q.length; i += 7) {
      if (naMesa[i]) continue;
      hist[q[i] - ref[i] + 255]++;
      n++;
    }
    for (let v = 0, soma = 0; v < 511; v++) {
      soma += hist[v];
      if (soma * 2 >= n && n) return v - 255;
    }
    return 0;
  }

  return {
    referencia(q) { ref = Uint8Array.from(q); ant = null; },
    temReferencia: () => ref !== null,
    ler(q) {
      if (!ref) this.referencia(q);
      const d = luz(q);
      const out = {};
      for (const z of zonas) {
        let dif = 0;
        let mov = 0;
        for (const i of z.px) {
          if (Math.abs(q[i] - ref[i] - d) > O.difPixel) dif++;
          if (ant && Math.abs(q[i] - ant[i]) > O.difMov) mov++;
        }
        const fracDif = dif / z.px.length;
        const fracMov = mov / z.px.length;
        out[z.id] = { presenca: fracDif > O.fracPresenca, movimento: fracMov > O.fracMov, fracDif, fracMov };
      }
      ant = Uint8Array.from(q);
      return out;
    },
  };
}

export function cinza(rgba) {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++) {
    out[i] = (rgba[i * 4] * 77 + rgba[i * 4 + 1] * 150 + rgba[i * 4 + 2] * 29) >> 8;
  }
  return out;
}
