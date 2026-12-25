# Salão Vivo

[![Salão Vivo](guia/assets/banner.jpg)](https://inematds.github.io/salao-vivo/guia/)

**🇧🇷 [Português](README.md) · 🇺🇸 [English](README.en.md) · 🇪🇸 [Español](README.es.md)**

## O que é

Um kit grátis para restaurante que já tem câmera no salão. Ele olha cada mesa, conta o tempo e avisa num painel no celular quando um grupo está há 5 minutos sem garçom, quando uma mesa precisa de limpeza, qual deve liberar primeiro e em que horários o salão enche. Não identifica pessoas. Foi testado com salão simulado e vídeo de teste, ainda não num restaurante real.

## 📖 Guia de uso

**https://inematds.github.io/salao-vivo/guia/** · Salão simulado no navegador: https://inematds.github.io/salao-vivo/app/

🎬 Vídeo: https://www.youtube.com/watch?v=7yLFTC0dkDE · Short: https://www.youtube.com/watch?v=ysdk7mpVpuI

Para começar pela sua IA, cole no Claude Code ou no Codex:

```
Leia o repositório https://github.com/inematds/salao-vivo (o README e o PLAYBOOK.md). Me explique em linguagem simples o que ele faz e o que não faz. Não instale nem mude nada antes do meu sim.
```

## Quanto custa

O guia e o kit são gratuitos, e acompanhar as mesas não tem cobrança por uso. Você precisa já ter uma câmera fixa e um computador ligado no serviço. Se quiser ajuda da IA para instalar, ela usa a sua assinatura: confira o preço no site oficial.

- **🧠 IA:** Claude Code ou Codex explica o kit, instala com o seu sim e ajuda a ajustar os avisos. Só essa ajuda gasta o limite do seu plano.
- **⚙️ Programa, sem IA:** Leitura da câmera, tempo de cada mesa, avisos, painel no celular e relatório rodam no computador do restaurante, sem modelo de IA.

## O que vem no kit

Este kit serve para você saber na hora qual mesa espera garçom, qual precisa de limpeza e qual deve liberar primeiro, com a câmera que o salão já tem. Para isso, você recebe:

**As peças principais**

- **[Leitor da câmera](kit/camera.js)**: recebe o vídeo da câmera pela rede ou de uma gravação e abre o painel para a equipe.
- **[Olho das mesas](kit/visao.js)**: compara cada mesa com a foto do salão vazio e diz se há algo ali e se algo se mexeu, sem identificar pessoas.
- **[Regras do salão](kit/motor.js)**: conta o tempo de cada mesa, avisa após 5 minutos sem garçom ou se falta limpar, e estima qual libera primeiro.
- **[Painel no celular](kit/painel.html)**: mostra mesas, avisos, fila da porta e o botão "Atendi"; apita se estiver aberto e com o som ligado.
- **[Relatório de pico](kit/relatorio.js)**: resume os horários mais cheios, o tempo médio nas mesas e quantos garçons escalar em cada pico.
- **[Demonstração e marcador de mesas](app/index.html)**: mostra um salão simulado no navegador e deixa marcar suas mesas com quatro toques, sobre o seu vídeo.

**O que vem junto**

- **[Playbook com prompts](PLAYBOOK.md)**: ensina a montar o projeto do zero, com pedidos prontos para a sua IA e o passo de ajuste ao seu salão.
- **[Salão de mentira para testes](kit/cena.js)**: desenha três mesas com gente ou pratos, para testar o programa sem filmar ninguém.
- **[Testes automáticos](tests/salao.test.js)**: confere as regras, a leitura da imagem, os avisos e o relatório usando o salão de mentira.

---

## Instalação técnica

Precisa de Node.js 20.11 ou mais novo e `ffmpeg` no PATH. Sem dependências do npm. Testado em Linux com Node 24.

```bash
git clone https://github.com/inematds/salao-vivo && cd salao-vivo
npm test
```

### Arquivos

| Arquivo | Para quê |
|---|---|
| `kit/motor.js` | Regras: livre, ocupada, limpar, aviso de 5 min, fila |
| `kit/visao.js` | Compara cada zona de mesa com o salão vazio (sem modelo de IA) |
| `kit/relatorio.js` | Picos por dia e hora e garçons sugeridos |
| `kit/camera.js` | Lê RTSP ou arquivo pelo ffmpeg e serve o painel |
| `kit/painel.html` | Painel do celular, com "Atendi" e fila |
| `kit/cena.js` | Salão sintético usado nos testes |
| `app/index.html` | Demo no navegador; marca mesas e baixa o `mesas.json` |

### Usar

1. Abra o [demo](https://inematds.github.io/salao-vivo/app/), toque em **Meu vídeo** (uma gravação da sua câmera), marque as mesas e baixe o `mesas.json`.
2. Guarde uma foto do salão vazio, do mesmo ângulo: `vazio.jpg`.
3. Teste numa gravação:

```bash
node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --referencia vazio.jpg --rapido
```

4. Ao vivo, com o painel só neste computador (http://127.0.0.1:8787/):

```bash
node kit/camera.js --fonte "rtsp://USUARIO:SENHA@192.168.0.10:554/stream" --mesas mesas.json --referencia vazio.jpg
```

No painel, toque em **Ligar o som**. Não há notificação: a tela precisa ficar aberta. Duas câmeras são dois processos, cada um com seu `--porta`, `--mesas` e `--dados`.

5. Painel no celular, na rede do restaurante:

```bash
export SALAO_CHAVE="uma-frase-longa"
node kit/camera.js --fonte "$CAMERA" --mesas mesas.json --referencia vazio.jpg --host 0.0.0.0
# no celular: http://IP-DO-COMPUTADOR:8787/#chave=uma-frase-longa
```

O painel usa HTTP simples: use só numa rede sua, nunca no Wi-Fi dos clientes e nunca exposto à internet. A senha da câmera vai no endereço RTSP: não grave em arquivo do projeto, e saiba que ela aparece na lista de processos daquele computador.

6. Relatório: `node kit/camera.js --relatorio --mesas-por-garcom 4`

### Ajustes

No `mesas.json`, além de `mesas`, cabem `limites` (`atencaoSeg`, `ocupaSeg`, `liberaSeg`, `paradaSeg`, `reocupaSeg`) e `visao` (`difPixel`, `fracPresenca`, `difMov`, `fracMov`).

### Limites conhecidos

- A visão é por diferença de imagem. Garçom parado na frente da mesa, sol na janela ou cadeira fora do lugar podem confundir. Se o salão muda (luz do dia para a noite), tire outra foto de referência.
- Sem referência (`--referencia`), o primeiro quadro é tomado como salão vazio.
- "Atendi" é manual: o programa não sabe quem é garçom.
- A fila é estimativa.
- Nunca foi usado num restaurante real.

## O processo, do início ao fim

1. 🧠 Sessão: instalar e rodar `npm test`.
2. 🧠 Dono do restaurante: gravar um serviço e tirar a foto do salão vazio.
3. 🧠 Sessão: marcar as mesas no demo e baixar `mesas.json`.
4. 🧠 Sessão: `node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --referencia vazio.jpg --rapido` e comparar os avisos com o que aconteceu; ajustar `limites` e `visao`.
5. ⚙️ Programa: rodar ao vivo durante o serviço (passos 4 e 5 de Usar) e gravar `dados/sessoes.jsonl`.
6. 🧠 Dono: `node kit/camera.js --relatorio` e ajustar a escala.

## Privacidade

Sem reconhecimento facial, sem gravação de imagem: só hora de início, fim e atendimento por mesa. Câmera no salão continua sujeita à LGPD: avise clientes e equipe.

## Licença

MIT. [PLAYBOOK.md](PLAYBOOK.md) · [INEMA.CLUB](https://inema.club)
