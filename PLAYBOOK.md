# Playbook: Salão Vivo, da pasta vazia ao salão acompanhado

## O desenho

```
câmera (RTSP ou arquivo) -> ffmpeg (320x180, 2 quadros/s, cinza)
   -> visao.js  (por mesa: presença e movimento)
   -> motor.js  (livre / ocupada / limpar, avisos, fila, sessões)
   -> painel.html (celular)        -> dados/sessoes.jsonl -> relatorio.js
```

A separação que importa: a visão só diz "há algo" e "mexeu" em cada zona. Todas as regras ficam no motor, que se testa sem câmera. Trocar a visão (por um detector de pessoas, por exemplo) não muda o motor.

## Árvore

```
salao-vivo/
  package.json
  kit/    motor.js  visao.js  relatorio.js  cena.js  camera.js  painel.html
  app/    index.html
  tests/  salao.test.js
```

## Passo 1. A pasta

```bash
mkdir -p salao-vivo/{kit,app,tests} && cd salao-vivo && git init
```

`package.json` com `"type": "module"` e `"test": "node --test tests/*.test.js"`.

## Passo 2. O motor (primeiro, sem câmera)

Prompt para o Claude Code ou o Codex:

> Crie kit/motor.js sem dependências. criarSalao({mesas, limites}) recebe, por amostra, {presenca, movimento} de cada mesa e o tempo em segundos. Estados livre, ocupada e limpar. Livre vira ocupada após 15 s de movimento contínuo, e o cronômetro conta desde o primeiro movimento. Coisa na mesa sem movimento por 90 s vira limpar. Sem nada por 20 s volta a livre. Limpar só volta a ocupada com 60 s de movimento. Aviso único aos 300 s sem atender(). fila(t, pessoas) ordena livres, a limpar e ocupadas há mais tempo. Guarde as sessões {mesa, inicio, fim, atendidoEm}. Escreva antes os testes de cada regra em tests/.

Verifique: `npm test`.

## Passo 3. A visão

> Crie kit/visao.js. Recebe quadros em cinza e polígonos em frações do quadro. Compara cada zona com o quadro de referência (presença) e com o anterior (movimento), descontando a mudança geral de luz pela mediana fora das mesas. Teste com o salão sintético de kit/cena.js, incluindo mudança de luz.

## Passo 4. A câmera e o painel

> Crie kit/camera.js: ffmpeg lê RTSP ou arquivo e entrega quadros 320x180 cinza a 2 por segundo. Servidor HTTP do próprio Node com o painel, /estado e POST /atender. Escute só em 127.0.0.1; para abrir na rede exija uma chave. Grave sessões em dados/sessoes.jsonl. Teste de ponta a ponta: gere um vídeo com cena.js e confira que saem o aviso de 5 minutos e o de limpeza.

## Passo 5. Marcar as mesas

`app/index.html` abre um vídeo ou a câmera do aparelho, marca 4 cantos por mesa e baixa o `mesas.json`. Sirva a pasta para testar: `python3 -m http.server` e abra `/app/`.

## Passo 6. Calibrar com o salão de verdade

1. Grave um serviço com a câmera parada e tire a foto do salão vazio.
2. Rode com `--rapido` e anote cada aviso errado com a hora.
3. Mesa nunca ocupa: baixe `fracPresenca` ou `fracMov`. Mesa vazia aparece ocupada: suba `difPixel` ou diminua a zona.
4. Repita até os avisos baterem. Só então entregue à equipe.

Este passo ainda não foi feito em restaurante real.

## Passo 7. Deixar rodando

No Linux, um serviço de usuário (`~/.config/systemd/user/salao-vivo.service`):

```ini
[Unit]
Description=Salao Vivo

[Service]
WorkingDirectory=%h/salao-vivo
EnvironmentFile=%h/.config/salao-vivo.env
ExecStart=/usr/bin/node kit/camera.js --fonte ${CAMERA} --mesas mesas.json --referencia vazio.jpg --host 0.0.0.0
Restart=always

[Install]
WantedBy=default.target
```

`~/.config/salao-vivo.env` (permissão 600) com `CAMERA=` e `SALAO_CHAVE=`. Ative: `systemctl --user enable --now salao-vivo`.
