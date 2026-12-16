// Relatório da semana: horas de pico e quantos garçons escalar.
// Sessões: { mesa, inicio, fim, atendidoEm } em segundos desde 1970 (hora local do computador).

export const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function relatorio(sessoes, { mesasPorGarcom = 4, atencaoSeg = 300 } = {}) {
  if (!(mesasPorGarcom > 0)) throw new Error('mesasPorGarcom precisa ser maior que zero');
  const passo = 300; // fatias de 5 minutos
  const fatias = new Map();
  for (const s of sessoes) {
    for (let f = Math.floor(s.inicio / passo); f * passo < s.fim; f++) fatias.set(f, (fatias.get(f) ?? 0) + 1);
  }
  const horas = new Map();
  for (const [f, mesas] of fatias) {
    const d = new Date(f * passo * 1000);
    const chave = `${d.getDay()}-${d.getHours()}`;
    const h = horas.get(chave) ?? { dia: d.getDay(), hora: d.getHours(), picos: new Map() };
    const data = d.toDateString();
    h.picos.set(data, Math.max(h.picos.get(data) ?? 0, mesas));
    horas.set(chave, h);
  }
  const tabela = [...horas.values()].map((h) => {
    const p = [...h.picos.values()];
    const mesas = p.reduce((a, b) => a + b, 0) / p.length;
    return { dia: h.dia, hora: h.hora, mesas: +mesas.toFixed(1), garcons: Math.ceil(mesas / mesasPorGarcom), diasMedidos: p.length };
  }).sort((a, b) => a.dia - b.dia || a.hora - b.hora);

  const atendidas = sessoes.filter((s) => s.atendidoEm !== null);
  const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
  return {
    atendimentos: sessoes.length,
    permanenciaMediaMin: Math.round(media(sessoes.map((s) => s.fim - s.inicio)) / 60),
    esperaMediaMin: +(media(atendidas.map((s) => s.atendidoEm - s.inicio)) / 60).toFixed(1),
    semRegistroDeGarcom: sessoes.length - atendidas.length,
    atrasadas: atendidas.filter((s) => s.atendidoEm - s.inicio > atencaoSeg).length,
    picos: [...tabela].sort((a, b) => b.mesas - a.mesas).slice(0, 5),
    tabela,
  };
}

export function emTexto(r) {
  if (!r.atendimentos) return 'Ainda não há mesas atendidas para resumir.';
  return [
    `Mesas ocupadas no período: ${r.atendimentos}`,
    `Permanência média: ${r.permanenciaMediaMin} min`,
    `Espera média pelo garçom (só as marcadas): ${r.esperaMediaMin} min · atrasadas: ${r.atrasadas} · sem marcação: ${r.semRegistroDeGarcom}`,
    'Horas de pico:',
    ...r.picos.map((p) => `  ${DIAS[p.dia]} ${p.hora}h: ${p.mesas} mesas, ${p.garcons} garçom(ns), ${p.diasMedidos} dia(s) medido(s)`),
  ].join('\n');
}
