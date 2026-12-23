# RAVOX ENGINE — Informe de recepción técnica
Fecha: 2026-12-23
Commit auditado: 68039bf8969a359b03bcfd36d02a0cbfb63fa677

## Dictamen
El proyecto arranca y ejecuta animaciones Canvas, pero NO está listo para considerarse un motor de animación de personajes ni una entrega de producción. La suite E2E pasó (13/13 en el workflow 51270058282), aunque sus aserciones actuales no validan calidad artística, rig real en la escena final, exportación del corto integrado ni estabilidad en móvil. No se debe interpretar ese verde como aprobación de producto.

## Hallazgos confirmados

### Críticos
1. **Dos rutas de animación desconectadas.** `ravox-inline-cinema.js` dibuja su propia escena directamente en Canvas. El adaptador `ravox-rigby2d.js` abre otro panel y carga un runtime separado; no está conectado al personaje/escena que se muestra en Cinema. La prueba Rigby2D solo comprueba que el runtime y controles cargan.
2. **Nox no es un personaje esquelético en la animación de producción.** La función `nox(...)` del Cinema dibuja el personaje con primitivas Canvas y cambios procedurales. No consume un esqueleto, pesos de malla, IK, clips ni animaciones exportadas. La prueba de rig de Nox cubre otra ruta del editor.
3. **La prueba de Cinema puede dar un falso positivo visual.** Compara `toDataURL()` entre dos instantes; el grano, arañazos o gate-weave animados pueden cambiar la imagen aunque el personaje no se mueva correctamente. No mide desplazamiento de articulaciones ni calidad de movimiento.
4. **El motor no tiene una entrega de animación reproducible desde el Cinema.** El módulo tiene play/repeat y un estado interno, pero no integra un flujo de exportación de vídeo ni una línea de tiempo editable para esa secuencia.

### Altos
5. **Experiencia de usuario partida.** Creator Studio carga el motor en un iframe y agrega Cinema dinámicamente. El motor base sigue siendo un editor distinto con sus paneles, actores y escenas. Esto produce rutas visuales y funcionales que parecen una sola aplicación, pero no comparten una única fuente de verdad.
6. **Dependencias externas críticas.** Rigby2D se descarga desde jsDelivr en tiempo de ejecución. No hay fallback local validado si el CDN falla o no está disponible.
7. **Identidad de versión inconsistente.** El documento se titula V3.56, pero la cabecera visible del editor aún dice V3.28 α1.
8. **Escala/encuadre de Cinema sin validación móvil.** El canvas se dimensiona con CSS al viewport, pero el contenido lógico permanece en 960×540; faltan pruebas de legibilidad, relación de aspecto, safe areas y comportamiento en pantallas estrechas.
9. **Promesas de pipeline sobredimensionadas.** La UI describe auto-rig, blueprint esquelético y producción Rigby2D, pero varias acciones solo preparan fichas/guías o abren el runtime; no generan por sí mismas un personaje articulado listo para producción.

### Medios
10. **El motor principal es un HTML monolítico de ~4.5 MB.** Complica mantenimiento, aislamiento de errores, carga y pruebas; conviene separar módulos con versiones y contratos explícitos.
11. **QA no comprueba todas las rutas de usuario.** No hay cobertura robusta de exportación, errores de red/CDN, carga lenta del iframe, pausa/reinicio repetido, orientación móvil ni captura visual con criterios artísticos.
12. **El corto de terror independiente es una segunda implementación.** `ravox_horror_short.html` y `ravox-horror-short.js` ofrecen otra escena Canvas de 60 s con exportación WebM, pero no prueban que el editor/Cinema comparta sus personajes, rig o render.

## Trabajo obligatorio antes de aprobar una entrega

### P0 — Integridad funcional
- Definir un único runtime de escena y un único modelo de personaje.
- Conectar el personaje ilustrado real al esqueleto y al reproductor Rigby2D; eliminar la animación de Nox basada solo en primitivas como sustituto del rig.
- Mantener el personaje y el escenario de producción en el viewport principal; no mostrar Nox ni el escenario predeterminado del editor como capa residual.
- Añadir fallback local/versionado para el runtime y manejo de fallos de carga.

### P1 — Animación y arte
- Crear un personaje original por capas (cabeza, torso, pelvis, brazos, antebrazos, manos, muslos, piernas, pies, ojos, párpados y boca), con pivotes y solapes correctos.
- Crear rig con jerarquía, IK, deformación/skin y clips reales: idle, walk, run, turn, fear y acting.
- Construir un escenario ilustrado con profundidad, parallax, niebla, luces, props y composición vertical 9:16.
- Añadir actuación facial, lip-sync/visemas, anticipación, follow-through y timing narrativo.

### P2 — Entrega y QA
- Exportar WebM/MP4 (MP4 sujeto a soporte del navegador) desde la misma escena y validar duración, resolución, audio y reproducción del archivo resultante.
- Reemplazar pruebas de cambio de píxeles por aserciones de estado, keyframes, articulaciones, movimiento del personaje y exportación reproducible.
- Ejecutar pruebas Chromium de escritorio y móvil, y adjuntar capturas antes/después para revisión visual.
- Corregir número de versión, accesibilidad, controles y mensajes de error.

## Criterio de aceptación
No declarar “terminado” por tener un canvas activo o por pasar una prueba que detecta grano animado. La entrega se aprueba cuando un personaje original articulado se ve en el viewport correcto, realiza un ciclo completo sin saltos, el fondo acompaña la acción, no aparece el Nox/escenario predeterminado, no hay errores de consola y el vídeo exportado se reproduce correctamente.
