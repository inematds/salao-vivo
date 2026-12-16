import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarSalao } from '../kit/motor.js';
import { criarVisao } from '../kit/visao.js';
import { relatorio } from '../kit/relatorio.js';
import { quadro, MESAS_EXEMPLO } from '../kit/cena.js';

const GENTE = { presenca: true, movimento: true };
const PRATOS = { presenca: true, movimento: false };
const VAZIA = { presenca: false, movimento: false };
const novoSalao = () => criarSalao({ mesas: MESAS_EXEMPLO });
function rodar(s, de, ate, leituras) {
  const alertas = [];
  for (let t = de; t <= ate; t += 0.5) alertas.push(...s.amostra(t, leituras));
  return alertas;
}
const mesa = (s, t, id = 'M1') => s.estado(t).mesas.find((m) => m.id === id);

test('livre vira ocupada e o cronômetro conta desde a chegada', () => {
  const s = novoSalao();
  rodar(s, 0, 60, { M1: GENTE });
  assert.equal(mesa(s, 60).estado, 'ocupada');
  assert.equal(mesa(s, 60).segundos, 60);
});

test('cronômetro começa na primeira leitura, mesmo com relógio de verdade', () => {
  const s = novoSalao();
  rodar(s, 1.8e9, 1.8e9 + 10, { M1: VAZIA });
  assert.equal(mesa(s, 1.8e9 + 10).segundos, 10);
});

test('quem só passa na frente não ocupa a mesa', () => {
  const s = novoSalao();
  rodar(s, 0, 6, { M1: GENTE });
  rodar(s, 6.5, 40, { M1: VAZIA });
  assert.equal(mesa(s, 40).estado, 'livre');
});

test('5 min sem garçom gera um alerta só; "Atendi" fecha', () => {
  const s = novoSalao();
  const al = rodar(s, 0, 600, { M1: GENTE });
  assert.equal(al.filter((a) => a.tipo === 'sem_atendimento').length, 1);
  assert.equal(al[0].t, 300);
  assert.equal(s.atender('M1', 601), true);
  assert.equal(s.estado(601).alertas.length, 0);
});

test('atendida antes dos 5 min não alerta', () => {
  const s = novoSalao();
  rodar(s, 0, 100, { M1: GENTE });
  s.atender('M1', 100);
  assert.equal(rodar(s, 100.5, 600, { M1: GENTE }).length, 0);
});

test('saíram e ficaram os pratos: alerta de limpeza; limpou, volta a livre', () => {
  const s = novoSalao();
  rodar(s, 0, 100, { M1: GENTE });
  const al = rodar(s, 100.5, 250, { M1: PRATOS });
  assert.deepEqual(al.map((a) => a.tipo), ['limpar']);
  assert.equal(s.sessoes[0].fim, 100.5);
  rodar(s, 250.5, 270, { M1: GENTE }); // quem limpa não reocupa
  assert.equal(mesa(s, 270).estado, 'limpar');
  rodar(s, 270.5, 300, { M1: VAZIA });
  assert.equal(mesa(s, 300).estado, 'livre');
  assert.equal(s.estado(300).alertas.length, 0);
});

test('fila: livre antes de a limpar, e ocupada há mais tempo antes da recém-chegada', () => {
  const s = novoSalao();
  rodar(s, 0, 100, { M2: GENTE });
  rodar(s, 100.5, 600, { M2: GENTE, M3: GENTE });
  assert.deepEqual(s.fila(600, 2).map((m) => m.id), ['M1', 'M2', 'M3']);
  assert.deepEqual(s.fila(600, 4).map((m) => m.id), ['M2', 'M3']);
});

test('relatório: pico por hora e garçons sugeridos', () => {
  const base = new Date(2026, 11, 12, 20, 0).getTime() / 1000;
  const sessoes = Array.from({ length: 9 }, (_, i) => ({ mesa: `M${i}`, inicio: base, fim: base + 1800, atendidoEm: base + (i ? 120 : 600) }));
  const r = relatorio(sessoes, { mesasPorGarcom: 4 });
  assert.equal(r.picos[0].hora, 20);
  assert.equal(r.picos[0].mesas, 9);
  assert.equal(r.picos[0].garcons, 3);
  assert.equal(r.atrasadas, 1);
});

test('visão: acha gente e prato, e ignora mudança geral de luz', () => {
  const v = criarVisao({ mesas: MESAS_EXEMPLO, largura: 320, altura: 180 });
  v.referencia(quadro(0));
  const claro = v.ler(quadro(0, {}, { luz: 20 }));
  assert.equal(claro.M1.presenca, false);
  v.ler(quadro(0.5, { M1: 'gente', M2: 'pratos' }));
  const l = v.ler(quadro(1, { M1: 'gente', M2: 'pratos' }));
  assert.deepEqual([l.M1.presenca, l.M1.movimento], [true, true]);
  assert.deepEqual([l.M2.presenca, l.M2.movimento], [true, false]);
  assert.equal(l.M3.presenca, false);
});

test('--referencia: foto do salão vazio vale mesmo se o vídeo já começa com gente', () => {
  const dir = mkdtempSync(join(tmpdir(), 'salao-'));
  try {
    const raw = ['-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '320x180', '-r', '2', '-i', '-'];
    const ff = (saida, buf, ...extra) => spawnSync('ffmpeg', ['-v', 'error', ...raw, ...extra, join(dir, saida)], { input: buf, maxBuffer: 1 << 26 });
    assert.equal(ff('vazio.jpg', Buffer.from(quadro(0)), '-frames:v', '1').status, 0);
    const q = Array.from({ length: 80 }, (_, i) => quadro(i / 2, { M2: 'gente' }));
    assert.equal(ff('v.mkv', Buffer.concat(q), '-c:v', 'ffv1').status, 0);
    writeFileSync(join(dir, 'mesas.json'), JSON.stringify({ mesas: MESAS_EXEMPLO }));
    const r = spawnSync('node', [join(import.meta.dirname, '../kit/camera.js'), '--fonte', join(dir, 'v.mkv'), '--mesas', join(dir, 'mesas.json'), '--referencia', join(dir, 'vazio.jpg'), '--dados', join(dir, 'd'), '--porta', '0', '--rapido'], { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Mesa 1: livre · Mesa 2: ocupada · Mesa 3: livre/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ponta a ponta: arquivo de vídeo passa pelo ffmpeg e dá os dois alertas', () => {
  const dir = mkdtempSync(join(tmpdir(), 'salao-'));
  try {
    const fps = 2;
    const quadros = [];
    for (let i = 0; i < 540 * fps; i++) {
      const t = i / fps;
      const oc = t < 5 ? {} : t < 360 ? { M1: 'gente' } : t < 500 ? { M1: 'pratos' } : {};
      quadros.push(quadro(t, oc));
    }
    const video = join(dir, 'salao.mkv');
    const ff = spawnSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '320x180', '-r', String(fps), '-i', '-', '-c:v', 'ffv1', video], { input: Buffer.concat(quadros), maxBuffer: 1 << 26 });
    assert.equal(ff.status, 0, String(ff.stderr));
    const mesas = join(dir, 'mesas.json');
    writeFileSync(mesas, JSON.stringify({ mesas: MESAS_EXEMPLO }));
    const r = spawnSync('node', [join(import.meta.dirname, '../kit/camera.js'), '--fonte', video, '--mesas', mesas, '--dados', join(dir, 'd'), '--porta', '0', '--rapido'], { encoding: 'utf8', timeout: 120000 });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Mesa 1: 5 min sem garçom/);
    assert.match(r.stdout, /Mesa 1 liberou e precisa de limpeza/);
    assert.match(r.stdout, /Mesa 1: livre · Mesa 2: livre · Mesa 3: livre/);
    const s = JSON.parse(readFileSync(join(dir, 'd', 'sessoes.jsonl'), 'utf8').trim());
    assert.ok(Math.abs(s.fim - s.inicio - 355) < 10);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
