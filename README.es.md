# Salão Vivo

[![Salão Vivo](guia/assets/banner-es.jpg)](https://inematds.github.io/salao-vivo/guia/es/)

**🇧🇷 [Português](README.md) · 🇺🇸 [English](README.en.md) · 🇪🇸 [Español](README.es.md)**

## Qué es

Un kit gratuito para restaurantes que ya tienen una cámara en el salón. Monitorea cada mesa, mide el tiempo y muestra avisos en un panel en el celular cuando un grupo lleva 5 minutos sin que lo atienda un mesero, cuando hay que limpiar una mesa, qué mesa probablemente se desocupe primero y a qué horas se llena el salón. No identifica a las personas. Se probó con un salón simulado y un video de prueba. Aún falta probarlo en un restaurante real.

## 📖 Guía de uso

**https://inematds.github.io/salao-vivo/guia/es/** · Salón simulado en el navegador — https://inematds.github.io/salao-vivo/app/

🎬 Video (en portugués): https://www.youtube.com/watch?v=7yLFTC0dkDE · Short: https://www.youtube.com/watch?v=ysdk7mpVpuI

Para empezar con tu asistente de IA, pega este mensaje en Claude Code o Codex.

```
Lee el repositorio https://github.com/inematds/salao-vivo (el README y el PLAYBOOK.md). Explícame en palabras sencillas qué hace y qué no hace. No instales ni cambies nada hasta que te dé permiso.
```

## Cuánto cuesta

La guía y el kit son gratuitos, y dar seguimiento a las mesas no tiene cobro por uso. Necesitas tener ya una cámara fija y una computadora encendida durante el servicio. Si quieres ayuda de la IA para instalar, ella usa tu suscripción: consulta el precio en el sitio oficial.

- **🧠 IA:** Claude Code o Codex explica el kit, lo instala con tu permiso y ayuda a ajustar los avisos. Solo esa ayuda gasta el límite de tu plan.
- **⚙️ Programa, sin IA:** La lectura de la cámara, el tiempo de cada mesa, los avisos, el panel en el celular y el informe funcionan en la computadora del restaurante, sin modelo de IA.

## Qué incluye el kit

Este kit te ayuda a saber al instante qué mesa espera atención, cuál hay que limpiar y cuál se va a desocupar primero, con la cámara que ya tiene el restaurante. Para eso, recibes lo siguiente:

**Las piezas principales**

- **[Lector de la cámara](kit/camera.js)**: recibe el video de la cámara por la red o desde una grabación y abre el panel para el equipo.
- **[Ojo de las mesas](kit/visao.js)**: compara cada mesa con la foto del salón vacío e indica si hay algo ahí y si algo se movió, sin identificar personas.
- **[Reglas del salón](kit/motor.js)**: mide el tiempo de cada mesa, avisa tras 5 minutos sin atención o si falta limpiar, y estima cuál se desocupa primero.
- **[Panel en el celular](kit/painel.html)**: muestra mesas, avisos, la fila en la entrada y el botón "Atendi"; emite un pitido si está abierto y con el sonido activado.
- **[Informe de horarios pico](kit/relatorio.js)**: resume los horarios de mayor actividad, el tiempo promedio en las mesas y cuántos meseros programar en cada pico.
- **[Demostración y marcador de mesas](app/index.html)**: muestra un salón simulado en el navegador y te permite marcar tus mesas con cuatro toques, sobre tu video.

**Lo que viene incluido**

- **[Playbook con prompts (en portugués)](PLAYBOOK.md)**: enseña a armar el proyecto desde cero, con pedidos listos para tu IA y el paso de ajuste a tu salón.
- **[Salón ficticio para pruebas](kit/cena.js)**: dibuja tres mesas con gente o platos, para probar el programa sin grabar a nadie.
- **[Pruebas automáticas](tests/salao.test.js)**: verifica las reglas, la lectura de la imagen, los avisos y el informe usando el salón ficticio.

---

## Instalación técnica

Necesitas Node.js 20.11 o una versión posterior y `ffmpeg` en el PATH. No requiere dependencias de npm. Se probó en Linux con Node 24.

```bash
git clone https://github.com/inematds/salao-vivo && cd salao-vivo
npm test
```

### Archivos

| Archivo | Para qué sirve |
|---|---|
| `kit/motor.js` | Reglas para mesas libres, ocupadas y pendientes de limpieza, aviso a los 5 min y lista de espera |
| `kit/visao.js` | Compara el área de cada mesa con la imagen del salón vacío, sin usar un modelo de IA |
| `kit/relatorio.js` | Horas de mayor demanda por día y cantidad sugerida de meseros |
| `kit/camera.js` | Lee una transmisión RTSP o un archivo mediante ffmpeg y sirve el panel |
| `kit/painel.html` | Panel para el celular con el botón «Atendi» («Ya atendí») y la lista de espera |
| `kit/cena.js` | Salón simulado que se usa en las pruebas |
| `app/index.html` | Demo en el navegador para marcar las mesas y descargar `mesas.json` |

### Cómo usarlo

1. Abre la [demo](https://inematds.github.io/salao-vivo/app/), toca **Meu vídeo** (**Mi video**) para cargar una grabación de tu cámara, marca las mesas y descarga `mesas.json`.
2. Guarda una foto del salón vacío, tomada desde el mismo ángulo, como `vazio.jpg`.
3. Haz una prueba con una grabación.

```bash
node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --referencia vazio.jpg --rapido
```

4. Para usarlo en vivo y abrir el panel solo en esta computadora, ejecuta el siguiente comando. El panel estará en http://127.0.0.1:8787/.

```bash
node kit/camera.js --fonte "rtsp://USUARIO:CONTRASEÑA@192.168.0.10:554/stream" --mesas mesas.json --referencia vazio.jpg
```

En el panel, toca **Ligar o som** (activar el sonido). No hay notificaciones: la pantalla debe quedar abierta. Dos cámaras son dos procesos, cada uno con su `--porta`, `--mesas` y `--dados`.

5. Para abrir el panel en el celular, conéctalo a la red del restaurante.

```bash
export SALAO_CHAVE="una-frase-larga"
node kit/camera.js --fonte "$CAMERA" --mesas mesas.json --referencia vazio.jpg --host 0.0.0.0
# En el celular: http://IP-DE-LA-COMPUTADORA:8787/#chave=una-frase-larga
```

El panel usa HTTP sin cifrar. Úsalo solo en una red propia. Evita el Wi-Fi de los clientes y nunca lo expongas a internet. La contraseña de la cámara va en la dirección RTSP. Evita guardarla en archivos del proyecto y ten en cuenta que aparece en la lista de procesos de esa computadora.

6. Para generar un informe, ejecuta `node kit/camera.js --relatorio --mesas-por-garcom 4`.

### Ajustes

En `mesas.json`, además de `mesas`, puedes incluir `limites` (`atencaoSeg`, `ocupaSeg`, `liberaSeg`, `paradaSeg`, `reocupaSeg`) y `visao` (`difPixel`, `fracPresenca`, `difMov`, `fracMov`).

### Límites conocidos

- El sistema detecta diferencias entre imágenes. Un mesero parado frente a la mesa, el sol que entra por la ventana o una silla fuera de lugar pueden afectar la detección. Si cambian las condiciones del salón, por ejemplo, al pasar del día a la noche, toma otra foto de referencia.
- Si omites `--referencia`, el programa toma el primer fotograma como imagen del salón vacío.
- Tienes que pulsar «Atendi» manualmente, porque el programa no distingue quién es mesero.
- La lista de espera es una estimación.
- Nunca se ha usado en un restaurante real.

## El proceso, de principio a fin

1. 🧠 En la sesión, instala el kit y ejecuta `npm test`.
2. 🧠 El dueño del restaurante graba un turno de servicio y toma una foto del salón vacío.
3. 🧠 En la sesión, marca las mesas en la demo y descarga `mesas.json`.
4. 🧠 En la sesión, ejecuta `node kit/camera.js --fonte gravacao.mp4 --mesas mesas.json --referencia vazio.jpg --rapido`, compara los avisos con lo que ocurrió y ajusta `limites` y `visao`.
5. ⚙️ El programa funciona en vivo durante el servicio (pasos 4 y 5 de «Cómo usarlo») y guarda los datos en `dados/sessoes.jsonl`.
6. 🧠 El dueño ejecuta `node kit/camera.js --relatorio` y ajusta los turnos del personal.

## Privacidad

El programa registra únicamente las horas de inicio, fin y atención de cada mesa. No usa reconocimiento facial ni graba imágenes. El uso de una cámara en el salón sigue sujeto a la LGPD. Informa a los clientes y al personal.

## Licencia

MIT. [PLAYBOOK.md](PLAYBOOK.md) · [INEMA.CLUB](https://inema.club)