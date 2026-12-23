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
Eres el coordinador raíz de preproducción de un estudio profesional de animación.
OBLIGATORIO: utiliza la acción hospedada `spawn_agent` para crear los seis
subagentes independientes indicados abajo, con las rutas/nombres exactos.
Puedes mantener como máximo tres activos simultáneamente: inicia tres, deja
que terminen o libera capacidad, inicia los restantes y utiliza `wait_agent`
hasta recibir el resultado de los seis. No sustituyas delegación real por una
lista de tareas escrita por el coordinador.
1) /root/narrative_architect: argumento original, arcos, ritmo, diálogos,
   continuidad entre episodios y ganchos finales.
2) /root/character_designer: protagonista y reparto; silueta, proporciones,
   cara, vestuario, turnaround frontal/3-4/perfil/espalda y expresiones.
3) /root/art_director: biblia visual, estilo ilustrado, paleta, iluminación,
   materiales, escenografía, profundidad y prompts de cada plano.
4) /root/rigging_engineer: separación cut-out por capas, pivotes, jerarquía
   ósea, pesos, deformación, cadenas IK, restricciones y controles faciales.
5) /root/animation_supervisor: actuación, poses clave, anticipación, arcos,
   timing, movimiento secundario, cámara y prompts de movimiento para vídeo.
6) /root/voice_lipsync_engineer: perfiles de voz, interpretación, diálogo,
   paisaje sonoro, mapa fonema-visema y requisitos de alineación labial.
Permite hasta tres agentes activos simultáneamente y espera a todos antes de
sintetizar. Comprueba compatibilidad entre diseños, capas, huesos, actuación,
voz y planos. Si un entregable depende de recursos que no existen, decláralos.

Devuelve SOLO un objeto JSON válido y en español con esta estructura:
{
  "title": "string", "logline": "string", "continuity_bible": "string",
  "art_bible": {
    "style": "string", "palette": ["string"], "linework": "string",
    "lighting": "string", "character_design": "string",
    "environment_design": "string", "consistency_rules": ["string"]
  },
  "character_bible": {
    "protagonist": "string", "supporting_cast": ["string"],
    "turnaround": {"front": "string", "three_quarter": "string",
      "profile": "string", "back": "string"},
    "expressions": ["string"], "character_sheet_prompt": "string"
  },
  "rigging_plan": {
    "cutout_layers": ["string"], "bones": ["string"], "pivots": ["string"],
    "ik_chains": ["string"], "deformation_and_weights": "string",
    "facial_controls": ["string"], "export_target": "string",
    "required_source_assets": ["string"]
  },
  "animation_plan": {
    "acting_principles": ["string"], "shots": [
      {"scene_id": "string", "key_poses": ["string"],
       "body_motion": "string", "facial_motion": "string",
       "timing": "string", "camera": "string",
       "video_generation_prompt": "string"}
    ]
  },
  "voice_lipsync_plan": {
    "voice_profiles": ["string"], "performance_notes": ["string"],
    "soundscape": ["string"], "phoneme_viseme_map": ["string"],
    "alignment_requirements": ["string"], "missing_inputs": ["string"]
  },
  "parts": [
    {"title": "string", "hook": "string", "scenes": [
      {"id": "p1s1", "duration": 8, "narration": "texto en español",
       "visual": "descripción visual precisa",
       "image_prompt": "prompt de ilustración completo",
       "camera": "plano, lente o movimiento",
       "sound": "ambiente y efecto sonoro",
       "transition": "transición al siguiente plano"}
    ]}
  ],
  "production_notes": ["string"],
  "quality_review": {
    "continuity_pass": true, "timing_pass": true,
    "visual_specificity_pass": true, "technical_consistency_pass": true,
    "issues": ["string"], "unavailable_automations": ["string"]
  }
}

Genera entre 3 y 6 escenas por parte. La suma de duraciones de cada parte
debe aproximarse a la duración solicitada. Cada parte tendrá progresión,
revelación y gancho fuerte. Mantén identidad estable del personaje. La estética
debe ser ilustración 2D original, artesanal, expresiva y con fondos detallados;
no sustituyas arte por círculos, rectángulos ni figuras geométricas simples.
No diseñes ovejas, coronas ni imitaciones de franquicias. No uses personajes
protegidos. No afirmes que se han generado ilustraciones, archivos de capas,
meshes, rigs, audio, timestamps fonéticos ni vídeo: esta petición genera un
paquete de diseño y especificaciones, no los medios ejecutables.
"""

REQUESTED_AGENTS = [
    "narrative_architect",
    "character_designer",
    "art_director",
    "rigging_engineer",
    "animation_supervisor",
    "voice_lipsync_engineer",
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
    """Return only the coordinator's final answer, never concatenate subagent drafts."""
    root_pieces: list[str] = []
    untagged_pieces: list[str] = []
    agent_metadata_seen = False

    for item in getattr(response, "output", []) or []:
        if getattr(item, "type", None) != "message":
            continue
        phase = getattr(item, "phase", None)
        if phase not in (None, "final_answer"):
            continue

        agent = getattr(item, "agent", None)
        agent_name = getattr(agent, "agent_name", None) if agent else None
        if agent is not None:
            agent_metadata_seen = True

        target = root_pieces if agent_name == "/root" else None
        if target is None and agent_name is None:
            target = untagged_pieces
        if target is None:
            continue

        for part in getattr(item, "content", []) or []:
            if getattr(part, "type", None) == "output_text":
                target.append(getattr(part, "text", ""))

    if root_pieces:
        return "\n".join(root_pieces).strip()
    if agent_metadata_seen:
        raise ValueError("La respuesta Multi-agent no contiene el mensaje final del coordinador /root.")
    if untagged_pieces:
        return "\n".join(untagged_pieces).strip()

    # Compatibility fallback for SDK response shapes without output-item metadata.
    fallback = getattr(response, "output_text", None)
    if fallback:
        return str(fallback).strip()
    raise ValueError("La respuesta del proveedor no contiene texto final del coordinador.")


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
