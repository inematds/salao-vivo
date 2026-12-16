// Cena sintética (tons de cinza) para testar sem filmar ninguém.
export const MESAS_EXEMPLO = [
  { id: 'M1', nome: 'Mesa 1', lugares: 2, pontos: [[0.08, 0.15], [0.3, 0.15], [0.3, 0.42], [0.08, 0.42]] },
  { id: 'M2', nome: 'Mesa 2', lugares: 4, pontos: [[0.4, 0.15], [0.62, 0.15], [0.62, 0.42], [0.4, 0.42]] },
  { id: 'M3', nome: 'Mesa 3', lugares: 4, pontos: [[0.08, 0.58], [0.3, 0.58], [0.3, 0.85], [0.08, 0.85]] },
];

// ocupacao: { M1: 'gente' | 'pratos' | undefined }
export function quadro(t, ocupacao = {}, { largura = 320, altura = 180, luz = 0, mesas = MESAS_EXEMPLO } = {}) {
  const q = new Uint8Array(largura * altura).fill(90 + luz);
  const ret = (x0, y0, x1, y1, v) => {
    for (let y = Math.max(0, y0 | 0); y < Math.min(altura, y1 | 0); y++) {
      for (let x = Math.max(0, x0 | 0); x < Math.min(largura, x1 | 0); x++) q[y * largura + x] = v + luz;
    }
  };
  for (const m of mesas) {
    const [x0, y0] = [m.pontos[0][0] * largura, m.pontos[0][1] * altura];
    const [x1, y1] = [m.pontos[2][0] * largura, m.pontos[2][1] * altura];
    const [w, h] = [x1 - x0, y1 - y0];
    ret(x0 + w * 0.2, y0 + h * 0.3, x1 - w * 0.2, y1 - h * 0.3, 140);
    const o = ocupacao[m.id];
    if (o === 'pratos') {
      ret(x0 + w * 0.25, y0 + h * 0.35, x0 + w * 0.45, y0 + h * 0.65, 230);
      ret(x0 + w * 0.55, y0 + h * 0.35, x0 + w * 0.75, y0 + h * 0.65, 230);
    }
    if (o === 'gente') {
      const j = Math.floor(t * 2) % 2 ? 5 : 0;
      ret(x0 + w * 0.02 + j, y0 + h * 0.25, x0 + w * 0.22 + j, y0 + h * 0.75, 25);
      ret(x1 - w * 0.22 - j, y0 + h * 0.25, x1 - w * 0.02 - j, y0 + h * 0.75, 200);
    }
  }
  return q;
}
