from __future__ import annotations

import asyncio
import base64
import os
import wave
from io import BytesIO
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from openai import AsyncOpenAI, OpenAI
from agents import orchestrate_storyboard, provider_status

APP_VERSION = "0.3.0"
app = FastAPI(title="RAVOX AI Production API", version=APP_VERSION)

origins = [item.strip() for item in os.getenv("RAVOX_CORS_ORIGINS", "http://localhost:8000,http://127.0.0.1:8000").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

def client() -> OpenAI:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise HTTPException(status_code=503, detail="OPENAI_API_KEY no está configurada en el servidor.")
    return OpenAI(api_key=key)


def authorize(authorization: str | None = Header(default=None)) -> bool:
    expected = os.getenv("RAVOX_ACCESS_TOKEN")
    if not expected:
        return True
    supplied = authorization.removeprefix("Bearer ").strip() if authorization else ""
    import hmac
    if not hmac.compare_digest(supplied, expected):
        raise HTTPException(status_code=401, detail="Token de acceso RAVOX inválido o ausente.")
    return True

class StoryRequest(BaseModel):
    premise: str = Field(min_length=10, max_length=2000)
    genre: str = Field(default="terror analógico", max_length=80)
    parts: int = Field(default=3, ge=1, le=6)
    seconds_per_part: int = Field(default=45, ge=15, le=180)
    style: str = Field(default="fantasía oscura ilustrada, tinta artesanal, composición cinematográfica", max_length=300)
    language: str = Field(default="es", max_length=12)

class ImageRequest(BaseModel):
    prompt: str = Field(min_length=10, max_length=4000)
    size: Literal["1024x1024", "1024x1536", "1536x1024"] = "1024x1536"
    quality: Literal["low", "medium", "high"] = "high"
    reference_image_base64: str | None = Field(default=None, max_length=18000000)

class AgentRunRequest(BaseModel):
    premise: str = Field(min_length=10, max_length=2000)
    genre: str = Field(default="terror analógico", max_length=80)
    parts: int = Field(default=3, ge=1, le=6)
    seconds_per_part: int = Field(default=45, ge=15, le=180)
    style: str = Field(default="animación 2D original dibujada a mano, tinta expresiva, pintura texturizada, fondos cinematográficos", max_length=500)
    language: str = Field(default="es", max_length=12)


class VoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    voice: Literal["alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse", "marin", "cedar"] = "marin"
    instructions: str = Field(default="Narración expresiva, pausada, cinematográfica y natural en español.", max_length=500)

@app.get("/health")
def health():
    configured = bool(os.getenv("OPENAI_API_KEY"))
    return {
        "status": "ok",
        "version": APP_VERSION,
        "configured": configured,
        "auth_required": bool(os.getenv("RAVOX_ACCESS_TOKEN")),
        "features": {
            "story": configured,
            "image": configured,
            "voice": configured,
            "character_design": configured,
            "scene_reference": configured,
            "agents": configured,
            "multi_agent_beta": configured,
            "lip_sync": False,
            "auto_rig": False,
        },
    }

@app.post("/api/v1/storyboard", dependencies=[Depends(authorize)])
def storyboard(body: StoryRequest):
    prompt = f"""Eres director de animación y guionista. Escribe una historia original para {body.parts} partes de {body.seconds_per_part} segundos cada una.
Género: {body.genre}. Premisa: {body.premise}. Estilo visual: {body.style}. Idioma: {body.language}.
Devuelve SOLO JSON válido con esta estructura: {{
"title": string, "logline": string, "continuity_bible": string,
"parts": [{{"title": string, "hook": string, "scenes": [
{{"id": string, "duration": number, "narration": string, "visual": string,
"image_prompt": string, "camera": string, "sound": string, "transition": string}}
]}}]
}}
Crea entre 3 y 6 escenas por parte, duración total coherente, progresión dramática, continuidad estricta del protagonista y un cierre con gancho. No uses marcas ni personajes protegidos."""
    try:
        response = client().chat.completions.create(
            model=os.getenv("RAVOX_TEXT_MODEL", "gpt-6.2-sol"),
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
        )
        import json
        return json.loads(response.choices[0].message.content or "{}")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"No se pudo generar el guion: {str(exc)[:500]}")

@app.post("/api/v1/images", dependencies=[Depends(authorize)])
def generate_image(body: ImageRequest):
    try:
        ai = client()
        model = os.getenv("RAVOX_IMAGE_MODEL", "gpt-image-2.6-sunburst")
        if body.reference_image_base64:
            raw = base64.b64decode(body.reference_image_base64, validate=True)
            reference = BytesIO(raw)
            reference.name = "ravox-character-reference.png"
            result = ai.images.edit(
                model=model,
                image=reference,
                prompt=body.prompt,
                size=body.size,
                quality=body.quality,
                n=1,
            )
        else:
            result = ai.images.generate(
                model=model,
                prompt=body.prompt,
                size=body.size,
                quality=body.quality,
                n=1,
            )
        item = result.data[0]
        if not item.b64_json:
            raise RuntimeError("El proveedor no devolvió una imagen base64.")
        return {"mime_type": "image/png", "image_base64": item.b64_json, "revised_prompt": getattr(item, "revised_prompt", None)}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"No se pudo generar la imagen: {str(exc)[:500]}")


@app.post("/api/v1/characters", dependencies=[Depends(authorize)])
def generate_character_sheet(body: ImageRequest):
    prompt = """Create a professional original 2D animation character reference sheet, not a poster.
Show the same single character consistently in front, three-quarter, side and back views, plus a row of expressive face studies and a small set of hand/foot studies.
Use clean readable separation, full-body proportions, clear silhouette, production-ready costume details and a coherent hand-inked illustrated style.
No lettering, labels, logos, borders, watermarks, existing copyrighted characters or franchise lookalikes.
Character brief: """ + body.prompt
    try:
        result = client().images.generate(
            model=os.getenv("RAVOX_IMAGE_MODEL", "gpt-image-2.6-sunburst"),
            prompt=prompt,
            size=body.size,
            quality=body.quality,
            n=1,
        )
        item = result.data[0]
        if not item.b64_json:
            raise RuntimeError("El proveedor no devolvió una imagen base64.")
        return {"mime_type": "image/png", "image_base64": item.b64_json, "revised_prompt": getattr(item, "revised_prompt", None)}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"No se pudo generar la ficha del personaje: {str(exc)[:500]}")

@app.post("/api/v1/voice", dependencies=[Depends(authorize)])
async def generate_voice(body: VoiceRequest):
    """Generate a narration track with the current Realtime speech model (PCM16/24 kHz)."""
    try:
        chunks: list[bytes] = []
        async with AsyncOpenAI() as ai:
            async with ai.realtime.connect(
                model=os.getenv("RAVOX_TTS_MODEL", "gpt-realtime-2.1-mini")
            ) as connection:
                await connection.session.update(
                    session={
                        "type": "realtime",
                        "output_modalities": ["audio"],
                        "audio": {
                            "output": {
                                "format": {"type": "audio/pcm", "rate": 24000},
                                "voice": body.voice,
                            }
                        },
                        "instructions": (
                            body.instructions
                            + " Lee el texto proporcionado literalmente, sin añadir introducciones, "
                              "comentarios ni cambiar palabras. La voz es sintética generada por IA."
                        ),
                    }
                )
                await connection.conversation.item.create(
                    item={
                        "type": "message",
                        "role": "user",
                        "content": [{"type": "input_text", "text": body.text}],
                    }
                )
                await connection.response.create(
                    response={"output_modalities": ["audio"]}
                )
                async with asyncio.timeout(120):
                    async for event in connection:
                        if event.type == "error":
                            raise RuntimeError(str(event.error))
                        if event.type == "response.output_audio.delta":
                            chunks.append(base64.b64decode(event.delta))
                        elif event.type == "response.done":
                            if event.response.status != "completed":
                                raise RuntimeError(
                                    f"La generación de voz terminó con estado {event.response.status}."
                                )
                            break
                    else:
                        raise RuntimeError("La conexión Realtime se cerró antes de response.done.")
        pcm = b"".join(chunks)
        if not pcm:
            raise RuntimeError("El modelo no devolvió audio.")
        wav_buffer = BytesIO()
        with wave.open(wav_buffer, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(24000)
            wav.writeframes(pcm)
        raw = wav_buffer.getvalue()
        return {
            "mime_type": "audio/wav",
            "audio_base64": base64.b64encode(raw).decode("ascii"),
            "bytes": len(raw),
            "sample_rate": 24000,
            "format": "pcm_s16le",
            "model": os.getenv("RAVOX_TTS_MODEL", "gpt-realtime-2.1-mini"),
        }
    except HTTPException:
        raise
    except TimeoutError:
        raise HTTPException(status_code=504, detail="La generación de voz superó el límite de 120 segundos.")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"No se pudo generar la voz: {str(exc)[:500]}")


@app.get("/api/v1/agents/health", dependencies=[Depends(authorize)])
def agents_health():
    """Report actual provider readiness; no unconfigured provider is shown as active."""
    return provider_status()


@app.post("/api/v1/agents/run", dependencies=[Depends(authorize)])
async def run_agent_team(body: AgentRunRequest):
    """Run a coordinated production brief with OpenAI-hosted specialist subagents."""
    try:
        result = await orchestrate_storyboard(body.model_dump())
        return result
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=f"El equipo IA devolvió un storyboard inválido: {str(exc)[:400]}")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"No se pudo completar el trabajo del equipo IA: {str(exc)[:500]}")
