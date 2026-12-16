#!/usr/bin/env node
// Liga o motor na câmera que o restaurante já tem (RTSP) ou num vídeo gravado, via ffmpeg.
//   node kit/camera.js --fonte rtsp://usuario:senha@192.168.0.10/stream --mesas mesas.json
//   node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --rapido
//   node kit/camera.js --relatorio
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { criarSalao } from './motor.js';
import { criarVisao } from './visao.js';
import { relatorio, emTexto } from './relatorio.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const { values: a } = parseArgs({
  options: {
    fonte: { type: 'string' }, mesas: { type: 'string' }, referencia: { type: 'string' },
    porta: { type: 'string', default: '8787' }, host: { type: 'string', default: '127.0.0.1' },
    chave: { type: 'string', default: process.env.SALAO_CHAVE ?? '' },
    dados: { type: 'string', default: 'dados' }, rapido: { type: 'boolean', default: false },
    'mesas-por-garcom': { type: 'string', default: '4' }, relatorio: { type: 'boolean', default: false },
  },
});

const LARGURA = 320;
const ALTURA = 180;
const FPS = 2;
const arquivo = join(a.dados, 'sessoes.jsonl');
const sair = (msg) => { console.error(msg); process.exit(1); };

if (a.relatorio) {
  const linhas = existsSync(arquivo) ? readFileSync(arquivo, 'utf8').split('\n').filter(Boolean) : [];
  console.log(emTexto(relatorio(linhas.map((l) => JSON.parse(l)), { mesasPorGarcom: Number(a['mesas-por-garcom']) })));
  process.exit(0);
}
if (!a.fonte || !a.mesas) sair('uso: node kit/camera.js --fonte <rtsp|video> --mesas mesas.json [--referencia vazio.jpg] [--rapido]');
if (!['127.0.0.1', 'localhost'].includes(a.host) && a.chave.length < 8) {
  sair('para abrir o painel na rede, informe --chave (ou SALAO_CHAVE) com 8 caracteres ou mais');
}

const cfg = JSON.parse(readFileSync(a.mesas, 'utf8'));
const salao = criarSalao(cfg);
const visao = criarVisao({ mesas: cfg.mesas, largura: LARGURA, altura: ALTURA, opcoes: cfg.visao });
mkdirSync(a.dados, { recursive: true });
const vivo = /^[a-z]+:\/\//i.test(a.fonte);
const inicio = Date.now() / 1000;
let agora = inicio;
let gravadas = 0;

const saida = ['-vf', `scale=${LARGURA}:${ALTURA},format=gray`, '-f', 'rawvideo', '-'];
function quadros(entrada, aoQuadro, fim) {
  const ff = spawn('ffmpeg', ['-v', 'error', ...entrada], { stdio: ['ignore', 'pipe', 'inherit'] });
  let resto = Buffer.alloc(0);
  ff.stdout.on('data', (b) => {
    resto = Buffer.concat([resto, b]);
    while (resto.length >= LARGURA * ALTURA) {
      aoQuadro(resto.subarray(0, LARGURA * ALTURA));
      resto = resto.subarray(LARGURA * ALTURA);
    }
  });
  ff.on('error', (e) => sair(`não consegui rodar o ffmpeg: ${e.message}`));
  ff.on('close', fim);
}

function gravar() {
  for (const s of salao.sessoes.slice(gravadas)) appendFileSync(arquivo, JSON.stringify(s) + '\n');
  gravadas = salao.sessoes.length;
}

function processar() {
  let n = 0;
  const entrada = [
    ...(a.fonte.startsWith('rtsp') ? ['-rtsp_transport', 'tcp'] : []),
    ...(!vivo && !a.rapido ? ['-re'] : []),
    '-i', a.fonte, '-r', String(FPS), ...saida,
  ];
  quadros(entrada, (q) => {
    agora = vivo ? Date.now() / 1000 : inicio + n++ / FPS;
    for (const al of salao.amostra(agora, visao.ler(q))) {
      console.log(`[${new Date(al.t * 1000).toLocaleTimeString('pt-BR')}] ${al.texto}`);
    }
    gravar();
  }, (codigo) => {
    if (vivo) {
      console.error('a câmera parou de enviar vídeo; tentando de novo em 10 s');
      setTimeout(processar, 10000);
      return;
    }
    console.log(codigo ? 'ffmpeg terminou com erro' : 'vídeo terminou');
    console.log(salao.estado(agora).mesas.map((m) => `${m.nome}: ${m.estado}`).join(' · '));
    console.log(`sessões fechadas: ${salao.sessoes.length}`);
    if (a.rapido) process.exit(codigo ?? 0);
  });
}

const painel = readFileSync(join(AQUI, 'painel.html'));
createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const enviar = (status, corpo, tipo = 'application/json') => {
    res.writeHead(status, { 'content-type': tipo, 'cache-control': 'no-store' });
    res.end(typeof corpo === 'string' || Buffer.isBuffer(corpo) ? corpo : JSON.stringify(corpo));
  };
  if (req.method === 'GET' && url.pathname === '/') return enviar(200, painel, 'text/html; charset=utf-8');
  if (a.chave && req.headers['x-chave'] !== a.chave) return enviar(401, { erro: 'chave inválida' });
  if (req.method === 'GET' && url.pathname === '/estado') {
    return enviar(200, { ...salao.estado(agora), fila: salao.fila(agora, Number(url.searchParams.get('pessoas')) || 1) });
  }
  if (req.method === 'POST' && url.pathname === '/atender') {
    // cabeçalho próprio obrigatório: outra página aberta no navegador não consegue disparar
    if (req.headers['x-salao'] !== '1') return enviar(403, { erro: 'recusado' });
    return enviar(200, { ok: salao.atender(url.searchParams.get('mesa'), agora) });
  }
  return enviar(404, { erro: 'não existe' });
}).listen(Number(a.porta), a.host, () => {
  console.log(`painel: http://${a.host}:${a.porta}/`);
  if (!a.referencia) return processar();
  let ref = null;
  quadros(['-i', a.referencia, '-frames:v', '1', ...saida], (q) => { ref = Uint8Array.from(q); }, () => {
    if (!ref) sair('não consegui ler a imagem de referência');
    visao.referencia(ref);
    processar();
  });
});
