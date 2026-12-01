# Brief: experimentos (demos) que se entiendan a la primera

Proyecto: `/home/claude/ia-repaso` (web «Cuaderno de IA» de David, estudiante español). **No ejecutes git** (lo sube el coordinador).

## Qué dice David, literal
«Los experimentos de cada lección se entienden bastante mal, la verdad. Quiero que se entienda bien, porque son ejemplos importantes.»

Su captura era el experimento «La misma tabla, distinto target» (C1M1 L2). Problemas que tenía, y que hay que buscar en TODOS:
- Título con jerga («target») que no dice de qué va.
- No decía **para qué** sirve el experimento ni qué pregunta responde.
- Un «Haz esto» de una sola frase con dos acciones mezcladas, sin decir **qué mirar** después de cada acción.
- El dibujo sin explicar: qué significa cada color, caja, eje o punto.
- La lectura (readout) escrita como código y con jerga: «Target = Canceló (categoría (sí / no))».
- La conclusión («Fíjate en») lejos y genérica.

## El modelo a copiar
Mira el piloto ya hecho: `curso-1/modulo-1/leccion-2.html` (el `figure.demo` de `curso1/c1m1-features-target`) y su JS `assets/js/demos/curso1/c1m1-features-target.js`. Ábrelo en una captura (ver «Comprobar») antes de empezar.

## Las 4 partes de cada experimento (HTML de la lección)
El framework (`assets/js/lab.js`) ya pinta estas partes, en este orden, si existen dentro del `<figure class="demo">`:
```html
<figure class="demo" data-demo="cursoN/cNmM-algo" data-titulo="Pregunta corta en palabras de calle">
  <div class="para">1–2 frases: qué pregunta responde el experimento y por qué importa. Sin jerga (o explicada).</div>
  <div class="haz"><ol>
    <li>Acción concreta con el nombre EXACTO del control («Pulsa <strong>Entrenar</strong>», «Mueve <strong>Umbral</strong> hasta 0,8»). <em class="mira">Qué tienes que ver justo después (qué se mueve, qué número cambia, de qué color).</em></li>
    <li>… (2–4 pasos; una acción por paso; el último suele ser el «caso que sorprende»)</li>
  </ol></div>
  <div class="leyenda"><ul>
    <li><span class="sw azul"></span>Qué significa el azul</li>
    <li><span class="sw naranja"></span>…</li>
  </ul></div>
  <div class="observa">La conclusión en 2–4 frases: qué demuestra lo que acabas de ver y cómo se conecta con la lección. Con las cifras o el comportamiento concreto que se ve.</div>
</figure>
```
- Colores disponibles en la leyenda: `sw azul`, `sw naranja`, `sw verde`, `sw rojo`, `sw gris`. Deben coincidir con los colores reales del dibujo (en tema oscuro y claro: el demo usa `C.cobalto`→azul, `C.terracota`→naranja, `C.oliva`→verde). Si el dibujo no tiene colores con significado (p. ej. solo una tabla), la leyenda explica cómo leer los ejes o columnas en una frase (`<div class="leyenda">En horizontal…; en vertical…</div>`), o se omite si de verdad no hace falta.
- **Títulos** (`data-titulo`): una pregunta o frase corta que diga de qué va, en palabras de calle («¿Qué es pista y qué es respuesta?», «¿Por qué un paso demasiado largo nunca llega?»). La jerga, si va, explicada en `.para`.
- Los nombres de los controles que cites en los pasos deben ser **exactamente** los que salen en pantalla.
- Nada de spoilers raros: los pasos pueden decir qué mirar («fíjate en el número rojo»), la `.observa` explica el porqué.

## El JS del experimento (`assets/js/demos/cursoN/cNmM-*.js`)
Revísalo y mejora lo que se lee en pantalla (sin romper lo que funciona):
- **Etiquetas de controles** en castellano claro y, si ayuda, numeradas como los pasos («1 · ¿Qué quieres predecir?»). Si cambias un nombre, cámbialo también en los pasos.
- **Readout** (`api.readout(...).set(html)`): frases completas en castellano, que expliquen **qué está pasando ahora** en función de lo que el usuario ha tocado («Quieres predecir si canceló… así que el problema es de clasificación»), con los números importantes en `<b>`. Nada de «var = valor» crudo ni jerga sin explicar. Usa `<span class='good'>✓ …</span>` y `<span class='bad'>⚠ …</span>` para lo bueno y lo malo. El readout ahora se pinta con letra normal (no monoespaciada) y destella al cambiar.
- **Textos del canvas**: rótulos que se entiendan («PISTAS (X) · lo que el modelo ve», no solo «X»). Letra mínima 11 px. Que nada se pise ni se corte a 375 px.
- Orden en el DOM: si ayuda, pon los controles y el readout **antes** del dibujo y de las tablas largas (como el piloto), para que el usuario vea el efecto sin hacer scroll.
- No cambies la lógica/cifras salvo que estén mal. Si una demo está rota o confunde de verdad (enseña algo distinto de lo que dice la lección), arréglala.
- Demos en `assets/js/demos/comun/` o de otro módulo usadas en tus lecciones: solo puedes tocar su HTML en tu lección; si su JS necesita cambios, dilo en el informe (salvo que el encargo te asigne `comun/`).

## Límites
- Toca solo las lecciones y demos de tus módulos. Hay otros 12 agentes trabajando a la vez en otros módulos.
- No toques `app.js`, `lab.js`, `cuaderno.js`, `cuenta*`, `style.css`, `tools/`. Si necesitas algo del framework, dilo en el informe.
- No cambies el texto de la lección fuera de los `figure.demo` (salvo que una frase cite mal un experimento: entonces ajústala).
- Sin git, sin pkill. Guarda demo a demo. Temporales en `/tmp/claude-0/-home-claude/e8ada9e5-9b4d-5445-aa70-5f4e1fd060a9/scratchpad/<tus-modulos>/`.

## Comprobar (obligatorio)
- `node --check` en cada JS tocado.
- Captura de cada experimento a 375 px y a 1100 px, en tema oscuro, con: `python3 /home/claude/shots/demo.py curso-N/modulo-M/leccion-L.html "figure.demo[data-demo='cursoN/cNmM-algo']" 375 /home/claude/shots/exp-cNmM/<nombre>-375.png` (escribe `errores []` si no hay errores de JS). **Mira las capturas** (al menos las de 375 px): que se lea todo, que la leyenda coincida con los colores, que nada se pise.
- Haz los pasos tú mismo con Playwright en 2–3 demos complicadas por módulo (clic en los controles citados) para comprobar que lo que dicen los pasos y la `.observa` es lo que pasa de verdad.
- `python3 tools/check_site.py curso-N/modulo-M/leccion-*.html` → 0 problemas.

## Informe final (breve, en español)
Por módulo: nº de experimentos revisados, cuáles cambiaron de verdad el JS (y qué), cuáles tenían errores de contenido, y archivos tocados fuera de tus módulos (si alguno). Problemas pendientes.
