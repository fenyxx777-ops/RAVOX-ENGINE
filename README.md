# RAVOX ENGINE

RAVOX is a browser-based animation workspace for original illustrated stories, vertical shorts, character animation and AI-assisted pre-production.

## Main entry points

- `ravox_creator_studio.html`: Creator Studio and animation editor.
- `ravox_production.html`: 9:16 scene preview and WebM capture.
- `ravox_pipeline.html`: AI storyboard, image and voice generation workflow, asset library, project JSON/CSV export and local WebM animatic render.
- `ravox_openbone_lab.html`: OpenBone skeletal-animation player/import laboratory.
- `ravox_horror_short.html`: experimental horror short.
- `ravox_engine_v3_56_alpha1.html`: legacy editor/runtime.

## AI backend (optional)

GitHub Pages cannot run Python services. The AI Pipeline page requires the separate FastAPI service in `backend/` for real AI storyboard, image and speech generation.

See [backend/README.md](backend/README.md). Keep `OPENAI_API_KEY` only in the backend host's environment variables. Do not put provider secrets in frontend code, Pages settings, project JSON or commits.

The backend defaults to the current GPT-6.2 Sol text model and GPT-Image-2.6 Sunburst image model; both can be overridden with server environment variables. Narration now uses the Realtime API model `gpt-realtime-2.1-mini` and returns WAV PCM16 audio; this avoids the legacy Speech API model scheduled to shut down January 6, 2027.

The backend currently supports:
- structured story and storyboard generation;
- original character reference sheets (front, three-quarter, side, back and expression studies);
- generated scene illustrations, optionally edited against the character reference to improve identity consistency;
- Realtime AI narration in WAV PCM16 mono/24 kHz;
- an OpenAI-hosted multi-agent preproduction coordinator with six specialist roles (story, character, art, rigging plan, animation plan and voice/lip-sync plan).

It does **not** yet provide automatic image segmentation, executable skeletal rigs, phoneme/viseme timestamps, lip-sync or a fully automated multi-track character-animation render. Its multi-agent team returns production briefs and technical specifications, not executable media. The browser animatic renderer composes scene images with camera motion, captions and available voice tracks; it is not a substitute for a full character animation pipeline.

## Deployment and verification

GitHub Actions runs the Playwright browser tests on pushes. GitHub's managed Pages workflow publishes the repository on pushes; the custom static-site publisher is retained for manual workflow_dispatch only to avoid racing the managed Pages deployment. The backend is deployed separately.

Before claiming an end-to-end AI production is operational, verify:
1. Pages deployment succeeds and all static pages load.
2. Visual QA passes.
3. The backend health endpoint reports configured.
4. Real provider calls succeed for storyboard, character design, reference-guided images and voice.
5. A generated project can be imported and its WebM animatic plays with audio.

## License and upstream engines

RAVOX-specific source and assets are maintained in this repository. Third-party runtimes such as OpenBone and Rigby2D retain their own licenses and notices; check upstream terms before redistribution or commercial use.


The hosted agent coordinator uses OpenAI's Responses API Multi-agent beta. It delegates bounded preproduction tasks to specialist subagents and reports only agent paths observed in the provider response. This feature needs an API key in the deployed backend and consumes provider credits.
