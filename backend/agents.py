"""Coordinación de agentes especializados para RAVOX.

La delegación real la ejecuta Responses API Multi-agent (beta). Los roles se
solicitan explícitamente al coordinador raíz; el backend solo reporta agentes
observados en la respuesta, nunca inventa que se ejecutaron.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any

from fastapi import HTTPException
from openai import AsyncOpenAI

MODEL_DEFAULT = "gpt-6.2-sol"

ROLE_BRIEF = """
Trabaja como coordinador principal de un equipo de producción de animación.
Debes delegar tareas independientes a tres subagentes especializados y esperar
sus resultados antes de sintetizar:
1) /root/narrative_architect: estructura dramática, personajes, continuidad,
   progresión de las partes y ganchos finales.
2) /root/art_director: diseño visual original, siluetas, vestuario, paleta,
   materiales, iluminación y arte de escenarios. Evita personajes geométricos,
   diseños genéricos, ovejas, coronas y cualquier parecido con franquicias.
3) /root/animation_supervisor: planificación de planos, acción visible,
   movimiento de cámara, transiciones, sonido y duración de cada escena.
Cada agente debe entregar recomendaciones concretas, no texto de relleno.
Después, integra las respuestas y realiza una revisión de continuidad y
producibilidad. No afirmes que se generaron imágenes, voces, rigging o vídeo:
esta tarea solo produce el paquete narrativo y de preproducción.
Devuelve SOLO JSON válido (sin Markdown) con esta estructura:
{
  "title": "string",
  "logline": "string",
  "continuity_bible": "string",
  "art_bible": {
    "style": "string",
    "palette": ["string"],
    "character_design": "string",
    "environment_design": "string"
  },
  "parts": [
    {
      "title": "string",
      "hook": "string",
      "scenes": [
        {
          "id": "p1s1",
          "duration": 8,
          "narration": "texto en español",
          "visual": "descripción visual precisa",
          "image_prompt": "prompt ilustrativo completo",
          "camera": "plano, lente o movimiento",
          "sound": "ambiente y efecto sonoro",
          "transition": "transición al siguiente plano"
        }
      ]
    }
  ],
  "production_notes": ["string"],
  "quality_review": {
    "continuity_pass": true,
    "timing_pass": true,
    "visual_specificity_pass": true,
    "issues": ["string"]
  }
}
Genera entre 3 y 6 escenas por parte. La suma de duración de escenas de cada
parte debe aproximarse a la duración solicitada. Cada parte debe tener una
progresión y terminar con un gancho fuerte. Todas las descripciones e
instrucciones visuales deben mantener la misma identidad del protagonista.
Escribe el contenido narrativo en el idioma solicitado.
"""

REQUESTED_AGENTS = [
    "narrative_architect",
    "art_director",
    "animation_supervisor",
]


def provider_status() -> dict[str, Any]:
    return {
        "orchestrator": {
            "provider": "OpenAI",
            "mode": "Responses API Multi-agent beta",
            "status": "configured" if os.getenv("OPENAI_API_KEY") else "missing_credentials",
            "model": os.getenv("RAVOX_AGENT_MODEL", MODEL_DEFAULT),
            "delegation_enabled": True,
            "max_concurrent_subagents": 3,
        },
        "providers": {
            "openai": {
                "status": "configured" if os.getenv("OPENAI_API_KEY") else "missing_credentials",
                "roles": REQUESTED_AGENTS,
            },
            "anthropic": {
                "status": "adapter_not_implemented",
                "credentials_present": bool(os.getenv("ANTHROPIC_API_KEY")),
            },
            "gemini": {
                "status": "adapter_not_implemented",
                "credentials_present": bool(os.getenv("GEMINI_API_KEY")),
            },
            "runway": {
                "status": "chatgpt_connector_only",
                "note": "La conexión de Runway en ChatGPT no expone credenciales ni API al backend de RAVOX.",
            },
            "replit": {
                "status": "chatgpt_connector_only",
                "note": "La conexión de Replit en ChatGPT es un entorno de desarrollo separado, no un proveedor de generación del backend.",
            },
        },
        "capabilities": {
            "multi_agent_story_and_preproduction": bool(os.getenv("OPENAI_API_KEY")),
            "image_generation": bool(os.getenv("OPENAI_API_KEY")),
            "voice_generation": bool(os.getenv("OPENAI_API_KEY")),
            "automatic_layer_segmentation": False,
            "automatic_rigging": False,
            "phoneme_viseme_alignment": False,
            "lip_sync": False,
            "full_character_animation_render": False,
        },
    }


def _response_text(response: Any) -> str:
    text = getattr(response, "output_text", None)
    if text:
        return text.strip()
    pieces: list[str] = []
    for item in getattr(response, "output", []) or []:
        if getattr(item, "type", None) != "message":
            continue
        phase = getattr(item, "phase", None)
        if phase not in (None, "final_answer"):
            continue
        for part in getattr(item, "content", []) or []:
            if getattr(part, "type", None) == "output_text":
                pieces.append(getattr(part, "text", ""))
    return "\n".join(pieces).strip()


def _observed_agents(response: Any) -> list[str]:
    names: set[str] = set()
    for item in getattr(response, "output", []) or []:
        agent = getattr(item, "agent", None)
        name = getattr(agent, "agent_name", None) if agent else None
        if name and name != "/root":
            names.add(str(name))
    return sorted(names)


def _parse_json(text: str) -> dict[str, Any]:
    candidate = text.strip()
    if candidate.startswith("```"):
        candidate = re.sub(r"^\`\`\`(?:json)?\s*|\s*\`\`\`$", "", candidate, flags=re.I)
    try:
        result = json.loads(candidate)
    except json.JSONDecodeError:
        start, end = candidate.find("{"), candidate.rfind("}")
        if start < 0 or end <= start:
            raise ValueError("La respuesta no contiene un objeto JSON.")
        result = json.loads(candidate[start:end + 1])
    if not isinstance(result, dict):
        raise ValueError("La raíz del storyboard debe ser un objeto JSON.")
    return result


def validate_story(story: dict[str, Any], request: dict[str, Any]) -> None:
    for field in ("title", "logline", "continuity_bible"):
        if not isinstance(story.get(field), str) or not story[field].strip():
            raise ValueError(f"Falta el campo obligatorio {field}.")
    parts = story.get("parts")
    if not isinstance(parts, list) or len(parts) != int(request["parts"]):
        raise ValueError("El número de partes no coincide con el solicitado.")
    target = int(request["seconds_per_part"])
    for part_index, part in enumerate(parts, 1):
        scenes = part.get("scenes") if isinstance(part, dict) else None
        if not isinstance(scenes, list) or not 3 <= len(scenes) <= 6:
            raise ValueError(f"La parte {part_index} debe tener entre 3 y 6 escenas.")
        duration = 0.0
        for scene_index, scene in enumerate(scenes, 1):
            if not isinstance(scene, dict):
                raise ValueError(f"La escena {part_index}.{scene_index} no es un objeto.")
            for field in ("narration", "visual", "image_prompt", "camera"):
                if not isinstance(scene.get(field), str) or not scene[field].strip():
                    raise ValueError(f"Falta {field} en la escena {part_index}.{scene_index}.")
            try:
                seconds = float(scene.get("duration", 0))
            except (TypeError, ValueError):
                seconds = 0
            if seconds <= 0 or seconds > target:
                raise ValueError(f"Duración inválida en la escena {part_index}.{scene_index}.")
            duration += seconds
        if not target * 0.65 <= duration <= target * 1.35:
            raise ValueError(
                f"La duración de la parte {part_index} ({duration:.1f}s) no se acerca a los {target}s solicitados."
            )


async def orchestrate_storyboard(request: dict[str, Any]) -> dict[str, Any]:
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=503, detail="OPENAI_API_KEY no está configurada en el servidor.")
    model = os.getenv("RAVOX_AGENT_MODEL", MODEL_DEFAULT)
    user_brief = {
        "premise": request["premise"],
        "genre": request["genre"],
        "parts": request["parts"],
        "seconds_per_part": request["seconds_per_part"],
        "art_direction": request["style"],
        "language": request["language"],
        "constraints": [
            "Historia con ritmo de Shorts/Reels y un giro por episodio.",
            "Diseño de personajes y escenarios originales, dibujados y con detalle.",
            "No usar geometría primitiva como sustituto del arte final.",
            "No imitar personajes ni universos protegidos.",
            "Cada parte debe cerrar con suspenso y continuar en la siguiente.",
        ],
    }
    async with AsyncOpenAI() as client:
        try:
            response = await client.beta.responses.create(
                model=model,
                input=[
                    {"role": "developer", "content": ROLE_BRIEF},
                    {"role": "user", "content": json.dumps(user_brief, ensure_ascii=False)},
                ],
                multi_agent={"enabled": True, "max_concurrent_subagents": 3},
                betas=["responses_multi_agent=v1"],
            )
        except AttributeError as exc:
            raise HTTPException(
                status_code=503,
                detail="El SDK OpenAI instalado no expone Responses API Multi-agent. Actualiza el paquete openai del backend.",
            ) from exc
    raw = _response_text(response)
    story = _parse_json(raw)
    validate_story(story, request)
    observed = _observed_agents(response)
    return {
        "story": story,
        "agent_report": {
            "provider": "OpenAI",
            "model": model,
            "multi_agent_beta_enabled": True,
            "requested_roles": REQUESTED_AGENTS,
            "observed_agent_paths": observed,
            "delegation_trace_available": bool(observed),
            "note": (
                "Se detectaron respuestas de subagentes en el resultado."
                if observed
                else "La API no expuso trazas de subagentes en esta respuesta; no se afirma que se hayan ejecutado."
            ),
        },
    }
