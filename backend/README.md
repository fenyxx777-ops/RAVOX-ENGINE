# RAVOX AI Production API

Backend para generación real de guion, ilustraciones y voz con los modelos actuales de OpenAI. GitHub Pages solo aloja archivos estáticos; este servicio debe desplegarse aparte (Docker, Render, Railway, Fly.io u otro host compatible).

## Inicio local

1. Copia `.env.example` a `.env` y coloca la clave del proveedor en el servidor, nunca en HTML/JavaScript.
2. Instala Python 3.12+ y ejecuta:

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

3. Abre `http://127.0.0.1:8000/health`. En RAVOX Pipeline configura la URL base del servicio, por ejemplo `http://127.0.0.1:8000`.

## Docker

```bash
docker build -t ravox-ai-api backend
docker run --env-file backend/.env -p 8000:8000 ravox-ai-api
```

## Endpoints

- `GET /health`: disponibilidad y capacidades configuradas.\n- `GET /api/v1/agents/health`: estado real del orquestador y proveedores.\n- `POST /api/v1/agents/run`: coordinador hospedado que delega seis especialidades (narrativa, diseño de personajes, dirección de arte, rigging, animación y voz/lip-sync), sintetiza y valida el storyboard.
- `POST /api/v1/storyboard`: guion estructurado en JSON.
- `POST /api/v1/characters`: hoja de referencia del personaje en PNG base64.
- `POST /api/v1/images`: imagen PNG base64; acepta `reference_image_base64` para edición guiada por la ficha de personaje.
- `POST /api/v1/voice`: narración WAV PCM16 mono/24 kHz base64 mediante Realtime API (`gpt-realtime-2.1-mini`).

La clave API se lee exclusivamente desde variables de entorno del backend. Configura también `RAVOX_ACCESS_TOKEN` con un secreto largo y aleatorio para proteger los endpoints de generación; el campo de token de la interfaz solo lo mantiene en memoria durante esa pestaña. El texto usa `gpt-6.2-sol`, el equipo multiagente se configura mediante `RAVOX_AGENT_MODEL=gpt-6.2-sol` y las imágenes `gpt-image-2.6-sunburst` por defecto; la voz usa `gpt-realtime-2.1-mini`. Los modelos se pueden cambiar con variables de entorno. El endpoint `/health` es público y revela únicamente si la autenticación está activada, no el secreto. No la pongas en GitHub Pages, archivos del proyecto ni en el navegador. Configura CORS con el origen exacto de Pages. Los endpoints de voz e imagen consumen créditos del proveedor.

## Límites declarados

Esta versión NO incluye todavía auto-rigging de imágenes, segmentación semántica por capas, alineación fonema-visema ni lip-sync automático. La voz Realtime puede variar ligeramente el texto leído; revisa el audio final antes de publicar. La respuesta WAV no incluye timestamps ni alineación fonema-visema. El proyecto exportado guarda prompts y referencias de assets; el usuario debe guardar los archivos generados. No se simula ninguna de esas funciones.


## Orquestación multiagente

El endpoint `/api/v1/agents/run` usa la Responses API Multi-agent en beta. El coordinador debe delegar seis tareas especializadas (narrativa, diseño de personajes, dirección de arte, rigging, animación y voz/lip-sync) con un máximo de tres agentes activos en paralelo. La respuesta incluye las rutas de subagentes que realmente aparezcan en la traza; no se da por ejecutado un subagente solo porque se haya solicitado.

Se necesita una versión del SDK OpenAI que incluya la interfaz beta de Responses (requisito mínimo fijado en `requirements.txt`). La función Multi-agent sigue en beta y sus esquemas pueden cambiar. Los resultados de rigging y lip-sync son especificaciones; aún no producen archivos `.obone`, meshes, keyframes, audio alineado ni animación final.

Las integraciones Runway y Replit conectadas en ChatGPT no entregan sus credenciales al backend de RAVOX. No se muestran como proveedores de servidor configurados.
