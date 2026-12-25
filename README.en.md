# Salão Vivo

[![Salão Vivo](guia/assets/banner-en.jpg)](https://inematds.github.io/salao-vivo/guia/en/)

**🇧🇷 [Português](README.md) · 🇺🇸 [English](README.en.md) · 🇪🇸 [Español](README.es.md)**

## What it is

A free kit for restaurants that already have a camera in the dining room. It monitors each table, tracks elapsed time, and uses a mobile dashboard to flag parties that have waited 5 minutes for a server and tables that need cleaning. It also estimates which table will open up first and shows when the dining room fills up. It does not identify people. It has been tested with a simulated dining room and test footage. Testing in a real restaurant is still pending.

## 📖 User guide

**https://inematds.github.io/salao-vivo/guia/en/** · [Simulated dining room in your browser](https://inematds.github.io/salao-vivo/app/)

🎬 Video (in Portuguese): https://www.youtube.com/watch?v=7yLFTC0dkDE · Short: https://www.youtube.com/watch?v=ysdk7mpVpuI

To get started with your AI assistant, paste this into Claude Code or Codex.

```text
Read the repository at https://github.com/inematds/salao-vivo (the README and PLAYBOOK.md). Explain in plain language what it does and what it doesn't do. Wait for my approval before installing or changing anything.
```

## How much it costs

The guide and the kit are free, and tracking the tables has no usage fees. You need to already have a fixed camera and a computer that stays on during service. If you want help from the AI to install it, the AI uses your subscription: check the price on the official website.

- **🧠 AI:** Claude Code or Codex explains the kit, installs it with your permission, and helps adjust the alerts. Only that help counts against your plan's limit.
- **⚙️ Software, no AI:** Reading the camera feed, tracking time at each table, alerts, the dashboard on your phone, and the report all run on the computer at the restaurant, with no AI model.

## What’s in the kit

This kit helps you know right away which table is waiting for a server, which one needs cleaning, and which one should open up first, using the camera your dining room already has. Here’s what you get:

**The main parts**

- **[Camera reader](kit/camera.js)**: receives the camera feed over the network or from a recording and opens the dashboard for the team.
- **[Table watcher](kit/visao.js)**: compares each table with the picture of the empty dining room and tells whether something is there and whether it moved, without identifying anyone.
- **[Dining room rules](kit/motor.js)**: tracks the time for each table, alerts you after 5 minutes with no server or when a table needs cleaning, and estimates which one will open up first.
- **[Dashboard on your phone](kit/painel.html)**: shows tables, alerts, the waitlist at the door, and the "Atendi" button; it beeps if it's open and the sound is on.
- **[Peak hours report](kit/relatorio.js)**: sums up your busiest times, the average time at each table, and how many servers to schedule for each peak.
- **[Demo and table marker](app/index.html)**: shows a simulated dining room in your browser and lets you mark your tables with four taps, on top of your own video.

**What's included**

- **[Playbook with prompts (in Portuguese)](PLAYBOOK.md)**: teaches you how to build the project from scratch, with ready-made requests for your AI and the step for adjusting it to your dining room.
- **[Pretend dining room for testing](kit/cena.js)**: draws three tables with people or dishes, so you can test the program without filming anyone.
- **[Automated tests](tests/salao.test.js)**: check the rules, the image reading, the alerts, and the report using the pretend dining room.

---

## Technical setup

Requires Node.js 20.11 or later and `ffmpeg` on your PATH. No npm dependencies. Tested on Linux with Node 24.

```bash
git clone https://github.com/inematds/salao-vivo && cd salao-vivo
npm test
```

### Files

| File | Purpose |
|---|---|
| `kit/motor.js` | Rules for available tables, occupied tables, tables that need cleaning, the 5-minute alert, and the waitlist |
| `kit/visao.js` | Compares each table area with the empty dining room without using an AI model |
| `kit/relatorio.js` | Peak times by day and hour, with suggested server staffing |
| `kit/camera.js` | Reads an RTSP stream or a file through ffmpeg and serves the dashboard |
| `kit/painel.html` | Mobile dashboard with a “Served” (`Atendi`) button and a waitlist |
| `kit/cena.js` | Simulated dining room used in tests |
| `app/index.html` | Browser demo for marking tables and downloading `mesas.json` |

### How to use it

1. Open the [demo](https://inematds.github.io/salao-vivo/app/), tap **Meu vídeo** (“My video”) to select a recording from your camera, mark the tables, and download `mesas.json`.
2. Save a photo of the empty dining room from the same camera angle as `vazio.jpg`.
3. Test with a recording.

```bash
node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --referencia vazio.jpg --rapido
```

4. Run it live with the dashboard available only on this computer (http://127.0.0.1:8787/).

```bash
node kit/camera.js --fonte "rtsp://USER:PASSWORD@192.168.0.10:554/stream" --mesas mesas.json --referencia vazio.jpg
```

In the panel, tap **Ligar o som** (turn sound on). There are no notifications: the screen must stay open. Two cameras mean two processes, each with its own `--porta`, `--mesas` and `--dados`.

5. Open the dashboard on a phone connected to the restaurant’s network.

```bash
export SALAO_CHAVE="a-long-phrase"
node kit/camera.js --fonte "$CAMERA" --mesas mesas.json --referencia vazio.jpg --host 0.0.0.0
# On your phone: http://COMPUTER-IP:8787/#chave=a-long-phrase
```

The dashboard uses plain HTTP. Use it only on a network you control. Keep it off guest Wi-Fi and the public internet. The camera password goes in the RTSP address and appears in that computer’s process list. Keep the password out of project files.

6. Generate a report with `node kit/camera.js --relatorio --mesas-por-garcom 4`.

### Settings

Along with `mesas`, `mesas.json` can contain `limites` (`atencaoSeg`, `ocupaSeg`, `liberaSeg`, `paradaSeg`, `reocupaSeg`) and `visao` (`difPixel`, `fracPresenca`, `difMov`, `fracMov`).

### Known limitations

- The system detects changes by comparing images. A server standing in front of a table, sunlight through a window, or a chair out of place can affect detection. Take a new reference photo when conditions change, such as when the dining room goes from daylight to nighttime lighting.
- Without a reference image (`--referencia`), the program treats the first frame as the empty dining room.
- Staff must tap “Served” (`Atendi`) manually because the program cannot identify servers.
- Waitlist predictions are estimates.
- The kit has never been used in a real restaurant.

## The process, from start to finish

1. 🧠 During the setup session, install the kit and run `npm test`.
2. 🧠 The restaurant owner records a service and takes a photo of the empty dining room.
3. 🧠 During the setup session, mark the tables in the demo and download `mesas.json`.
4. 🧠 During the setup session, run `node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --referencia vazio.jpg --rapido`, compare the alerts with what actually happened, and adjust `limites` and `visao`.
5. ⚙️ The program runs live during service (steps 4 and 5 under “How to use it”) and writes to `dados/sessoes.jsonl`.
6. 🧠 The restaurant owner runs `node kit/camera.js --relatorio` and adjusts the staffing schedule.

## Privacy

The kit collects only the start, end, and service times for each table. It does not use facial recognition or record images. The dining room camera is still subject to Brazil’s LGPD. Notify customers and staff.

## License

MIT. [PLAYBOOK.md](PLAYBOOK.md) · [INEMA.CLUB](https://inema.club)