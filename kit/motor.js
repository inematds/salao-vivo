// Motor de regras do salão. Sem dependências: roda no Node e no navegador.
// Entrada por amostra e por mesa: { presenca, movimento } (ver visao.js). Tempo em segundos.

export const PADRAO = {
  ocupaSeg: 15,      // tempo com movimento para uma mesa livre virar ocupada
  liberaSeg: 20,     // tempo sem nada diferente da mesa vazia para voltar a livre
  paradaSeg: 90,     // coisa na mesa e nenhum movimento: os clientes saíram, falta limpar
  reocupaSeg: 60,    // mesa a limpar só volta a ocupada com movimento longo (a limpeza não conta)
  atencaoSeg: 300,   // sentados há 5 min sem garçom: alerta
  falhaSeg: 4,       // buraco máximo de movimento que ainda conta como movimento contínuo
  duracaoSeg: 3000,  // estimativa inicial de permanência, até haver histórico
};

export function criarSalao({ mesas, limites = {} }) {
  const L = { ...PADRAO, ...limites };
  const est = new Map(mesas.map((m) => [m.id, {
    id: m.id, nome: m.nome ?? m.id, lugares: m.lugares ?? 4, estado: 'livre', desde: null,
    movInicio: null, ultMov: null, vazioInicio: null, paradoInicio: null,
    sessao: null, alertado: false,
  }]));
  const sessoes = [];
  let alertas = [];
  let seq = 0;

  const alerta = (m, tipo, t, texto) => {
    const a = { id: ++seq, mesa: m.id, tipo, t, texto, aberto: true };
    alertas.push(a);
    return a;
  };
  const fecharAlertas = (id, tipo) => alertas.forEach((a) => {
    if (a.mesa === id && (!tipo || a.tipo === tipo)) a.aberto = false;
  });

  const fecharSessao = (m, fim) => {
    if (!m.sessao) return;
    sessoes.push({ ...m.sessao, fim });
    m.sessao = null;
  };

  function mudar(m, estado, t, novos) {
    fecharAlertas(m.id);
    m.estado = estado;
    m.desde = t;
    m.alertado = false;
    m.movInicio = m.vazioInicio = m.paradoInicio = null;
    if (estado === 'limpar') {
      novos.push(alerta(m, 'limpar', t, `${m.nome} liberou e precisa de limpeza`));
    }
  }

  function amostra(t, leituras) {
    const novos = [];
    for (const m of est.values()) {
      const l = leituras[m.id];
      if (!l) continue;
      m.desde ??= t;
      if (l.movimento) {
        if (m.movInicio === null || t - m.ultMov > L.falhaSeg) m.movInicio = t;
        m.ultMov = t;
      } else if (m.ultMov === null || t - m.ultMov > L.falhaSeg) m.movInicio = null;
      m.vazioInicio = l.presenca ? null : (m.vazioInicio ?? t);
      m.paradoInicio = l.presenca && !l.movimento ? (m.paradoInicio ?? t) : null;

      const mexendo = m.movInicio === null ? 0 : m.ultMov - m.movInicio;
      const vazio = m.vazioInicio === null ? 0 : t - m.vazioInicio;
      const parado = m.paradoInicio === null ? 0 : t - m.paradoInicio;

      if (m.estado === 'livre') {
        if (l.presenca && mexendo >= L.ocupaSeg) {
          const inicio = m.movInicio;
          mudar(m, 'ocupada', inicio, novos);
          m.sessao = { mesa: m.id, inicio, atendidoEm: null };
        } else if (parado >= L.paradaSeg) mudar(m, 'limpar', t, novos);
      } else if (m.estado === 'ocupada') {
        if (vazio >= L.liberaSeg) {
          fecharSessao(m, m.vazioInicio);
          mudar(m, 'livre', t, novos);
        } else if (parado >= L.paradaSeg) {
          fecharSessao(m, m.paradoInicio);
          mudar(m, 'limpar', t, novos);
        } else if (!m.alertado && m.sessao && m.sessao.atendidoEm === null && t - m.desde >= L.atencaoSeg) {
          m.alertado = true;
          novos.push(alerta(m, 'sem_atendimento', t, `${m.nome}: ${Math.round(L.atencaoSeg / 60)} min sem garçom`));
        }
      } else if (m.estado === 'limpar') {
        if (vazio >= L.liberaSeg) mudar(m, 'livre', t, novos);
        else if (l.presenca && mexendo >= L.reocupaSeg) {
          const inicio = m.movInicio;
          mudar(m, 'ocupada', inicio, novos);
          m.sessao = { mesa: m.id, inicio, atendidoEm: null };
        }
      }
    }
    alertas = alertas.filter((a) => a.aberto || t - a.t < 3600);
    return novos;
  }

  function atender(id, t) {
    const m = est.get(id);
    if (!m?.sessao) return false;
    m.sessao.atendidoEm ??= t;
    fecharAlertas(id, 'sem_atendimento');
    return true;
  }

  // Ordem em que as mesas tendem a ficar disponíveis para um grupo de `pessoas`.
  function fila(t, pessoas = 1) {
    const feitas = sessoes.map((s) => s.fim - s.inicio).sort((a, b) => a - b);
    const tipica = feitas.length >= 5 ? feitas[Math.floor(feitas.length / 2)] : L.duracaoSeg;
    const ordem = { livre: 0, limpar: 1, ocupada: 2 };
    return [...est.values()]
      .filter((m) => m.lugares >= pessoas)
      .map((m) => ({
        id: m.id, nome: m.nome, lugares: m.lugares, estado: m.estado,
        esperaSeg: m.estado === 'livre' ? 0 : m.estado === 'limpar' ? 180 : Math.max(180, tipica - (t - m.desde)),
        sentadosHa: m.estado === 'ocupada' ? t - m.desde : 0,
      }))
      .sort((a, b) => ordem[a.estado] - ordem[b.estado] || a.esperaSeg - b.esperaSeg
        || b.sentadosHa - a.sentadosHa || a.lugares - b.lugares);
  }

  const estado = (t) => ({
    t,
    mesas: [...est.values()].map((m) => ({
      id: m.id, nome: m.nome, lugares: m.lugares, estado: m.estado,
      segundos: m.desde === null ? 0 : Math.max(0, t - m.desde),
      atendida: m.sessao ? m.sessao.atendidoEm !== null : null,
    })),
    alertas: alertas.filter((a) => a.aberto),
  });

  return { amostra, atender, fila, estado, sessoes, limites: L };
}
