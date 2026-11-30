# Brief: laboratorios como cuadernos ejecutables (estilo Jupyter de IBM)

Proyecto: `/home/claude/ia-repaso` (web estática «Cuaderno de IA», es un repo git; **no ejecutes git**: de subirlo se encarga el coordinador).

## Qué dice David (el alumno), literal
- Sobre los laboratorios antiguos (fichas «Antes de empezar», tablas línea a línea enormes, «Más código»): «La parte de los laboratorios es **horrible**… ahora mismo hay muchas cards, mucho código, pero **no explica bien ni se puede ejecutar**. Molaría que **se pueda ir ejecutando código** y que **se explique bien cada cosa**, como el laboratorio de IBM, pero en español claro.»
- Al ver el cuaderno nuevo de `curso-1/modulo-2/laboratorio.html`: «**Eso me gusta mucho más, hazlo en todos.**»

**El modelo a copiar es `docs/cuadernos/c1m2.md`** (su fuente) y el resultado `curso-1/modulo-2/laboratorio.html`. Léelos enteros antes de empezar. El formato de la fuente está explicado al principio de `tools/cuaderno.py`.

## Cómo funciona
1. Escribes la fuente `docs/cuadernos/cNmM.md` (Markdown + celdas ```python + explicaciones ```lineas + ejercicios ```python ejercicio / ```solucion).
2. `python3 tools/cuaderno.py docs/cuadernos/cNmM.md` **ejecuta de verdad todas las celdas aquí** (guarda sus resultados) y genera `curso-N/modulo-M/laboratorio.html` y `cuadernos/cNmM.ipynb` (para Colab). Si una celda falla, se para y te dice cuál.
3. `python3 tools/probar_cuaderno.py curso-N/modulo-M/laboratorio.html 375 /home/claude/shots/cNmM-nb` abre la página en Chromium a 375 px, pulsa «Ejecutar todo» con **Python en el navegador (Pyodide 0.26.4)**, ejecuta las soluciones de los ejercicios y te dice si alguna celda da error o si hay scroll lateral. Deja una captura por celda: **míralas** (al menos 6–8, incluidos todos los gráficos).

En el navegador hay: numpy 1.26, pandas 2.2, scikit-learn 1.4, scipy 1.12, matplotlib 3.5 (y más). Aquí en local hay versiones más nuevas: usa APIs que existan en las dos (si algo falla solo en el navegador, cámbialo). **No hay TensorFlow, Keras ni PyTorch en el navegador.**

## Qué tiene que tener cada cuaderno
- **Cabecera YAML** como la de c1m2: `curso`, `modulo`, `titulo` (una pregunta o reto concreto de Netflix/películas/series), `lead` (2 frases: qué haremos y con qué modelo), `descripcion`, `minutos`, `motor`, `datos`, `objetivos` (5–7, empiezan por verbo, con la palabra clave en negrita).
- Empieza con `## Cómo se usa este cuaderno {#como}` (cópialo de c1m2 y adáptalo; si `motor: colab`, explica que aquí se ve el resultado guardado y que para ejecutarlo de verdad está el botón de Colab).
- **Un solo ejemplo de principio a fin**, como los labs de IBM: escenario → traer herramientas → cargar/fabricar datos → mirarlos (gráfico) → preparar → modelo → evaluar → mejorar/variar → por dentro (si el módulo lo trata) → ejercicios → «En tres líneas».
- Secciones `## N · Título {#paso-N}` (8–11 pasos). Cada paso cubre una o varias lecciones del módulo: **entre todos los pasos se tienen que cubrir TODAS las lecciones del módulo** (mira los títulos y la parte visible de cada `leccion-*.html`). Cita la lección cuando ayude («(lección 5)»).
- **Celdas cortas**: 3–15 líneas, una idea por celda (≈ 18–28 celdas en total). Mejor dos celdas pequeñas que una grande.
- **Antes de cada celda**: 1–4 frases en palabras de calle: qué vamos a hacer y por qué. Cada palabra técnica se explica la primera vez que sale (qué es una librería, `import`, DataFrame, `fit`, una capa, una época…). Frases cortas.
- **Después de la celda** (si tiene resultado): qué mirar en el resultado y cómo leer los números, con las **cifras reales** que salen (compruébalas tras construir: si cambian, corrige el texto).
- **```lineas** debajo de CADA celda: todas las líneas que no sean triviales, con qué hacen y por qué; las que cuestan, con `> ` («Se lee así»: la línea traducida a una frase en castellano que se pueda decir en voz alta). La primera vez que sale cada librería, sintaxis o argumento raro (`random_state`, `axis=1`, `[:, 1]`, `f"…"`, `for`, `def`, `class`, `with`…) se explica aquí.
- Al menos un **gráfico** con matplotlib (o varios: las curvas de entrenamiento, una nube de puntos, barras de pesos…). Títulos y ejes en español.
- Admoniciones para avisos: `!!! ojo "Título"` / `!!! ejemplo "Prueba a romperlo"` (anima a cambiar un número y volver a ejecutar) / `!!! regla` / `!!! recuerda`. Cuerpo sangrado 4 espacios.
- **3 ejercicios** al final (`## N · Tu turno: ejercicios {#ejercicios}`), como en IBM: enunciado en negrita, ```python ejercicio con una pista en comentarios, ```solucion que funcione (el probador la ejecuta).
- `## En tres líneas {#resumen}` con 3 puntos.
- Nada de fichas, nada de «Más código del módulo», nada de «El código completo» (el .ipynb y Colab ya lo dan). **No hace falta conservar todos los fragmentos antiguos**: coge del laboratorio antiguo y de las lecciones lo que sirva para el ejemplo y descarta el resto.

## Datos
- Mejor **datos con sentido de Netflix**, pequeños, generados con numpy/pandas **dentro del cuaderno** (celda «fabricar los datos», con semilla fija), o un CSV en `datos/` creado por un script `tools/datos/<nombre>.py` (semilla fija; mira `tools/datos/netflix_clientes.py`). Si usas un CSV, ponlo en `datos:` de la cabecera y cárgalo con la URL `https://davidllona.github.io/ia-repaso/datos/<nombre>.csv` (así funciona igual en la web, en Colab y en Jupyter). Puedes reutilizar `datos/netflix_clientes.csv` si encaja.
- También valen los datasets que vienen dentro de scikit-learn (`load_digits`, `make_moons`…). **Nada de descargar datos de internet** (ni MNIST de Keras ni modelos preentrenados): sin red aquí ni en el navegador.
- Todo pequeño y rápido: cada celda debe tardar segundos (CPU compartida; usa `OMP_NUM_THREADS=1` al construir).

## `motor`: navegador o Colab
- `motor: navegador` (por defecto): todo con numpy/pandas/scikit-learn/matplotlib/scipy. **Es lo preferido**: David pulsa ▶ y se ejecuta.
- `motor: colab`: el cuaderno usa TensorFlow/Keras o PyTorch. En la web el ▶ enseña el **resultado guardado** (el que sale al construir aquí) y el botón «Abrir en Google Colab» lo ejecuta de verdad. Construye igual con `tools/cuaderno.py` (TensorFlow 2.21 está instalado; PyTorch: compruébalo con `python3 -c "import torch"` y si falta `pip install --break-system-packages torch --index-url https://download.pytorch.org/whl/cpu`; si ves otro pip en marcha, espera).
- Mixto: en un cuaderno `navegador`, una celda concreta puede ir como ```python colab. Úsalo solo si las celdas siguientes **no dependen** de variables creadas en ella. En la duda, todo `motor: colab`.
- En los cursos de deep learning, si una idea se puede enseñar con NumPy (una neurona a mano, la atención con matrices, la convolución de un filtro…), haz esa parte en celdas de navegador antes de pasar a Keras: así David puede ejecutar algo.

## Lecciones del módulo
- En cada `leccion-*.html`, sustituye la `<section class="ir-lab">…</section>` (o, si la lección aún tiene código, toda la sección de código) por:
```html
<section class="ir-lab">
<h2 class="sin-num">Código</h2>
<a class="lab-card" href="laboratorio.html#paso-4"><span class="lc-ico" aria-hidden="true">🧪</span>
  <span><strong>Ejecutar el código de esta lección en el Laboratorio</strong>
  <span>Paso 4 · Qué se hace ahí, en una frase. Pulsas ▶ y se ejecuta en tu navegador.</span></span></a>
</section>
```
  (si `motor: colab`, la última frase es «Ábrelo en Colab para ejecutarlo.»). Revisa también otros enlaces de la lección al laboratorio antiguo (`laboratorio.html#frag-…`, `#fragmento-…`, `#completo`, `#mas-…`, `#antes`) y apúntalos al paso nuevo correspondiente. `grep -n 'laboratorio.html#' curso-N/modulo-M/*.html`.
- En `docs/lecciones/cNmM.json`, la entrada `slug: "laboratorio"` (créala si no existe, con `n` = nº de lecciones + 1): actualiza `title` («Laboratorio: …», igual que el título), `blurb` (1–2 frases; acaba diciendo que se ejecuta en el navegador o en Colab) y `min` (minutos reales). Luego `python3 tools/merge_lessons.py`. Si el hub `curso-N/modulo-M.html` menciona el laboratorio, que siga siendo correcto.
- Si las lecciones del módulo **aún no tienen** `<h2 id="chuleta">` en la parte visible, también hay que hacer las partes A, C y D de `docs/BRIEF_LECCIONES.md` (parte visible clarísima, chuleta, ≥ 2 animaciones por lección, móvil). Su parte B (laboratorio antiguo) **ya no se aplica**: el laboratorio es el cuaderno de este brief.

## Límites
- No toques `assets/js/app.js`, `lab.js`, `cuaderno.js`, `cuenta*.js`, `assets/css/style.css`, `comun/` ni `tools/*.py` (sí puedes añadir tu `tools/datos/<nombre>.py`). Si necesitas algo del framework, dilo en el informe.
- Toca solo los archivos de tu módulo. Hay otros agentes trabajando a la vez en otros módulos.
- NO uses `pkill` ni git. Una cosa pesada cada vez. Temporales en `/tmp/claude-0/-home-claude/e8ada9e5-9b4d-5445-aa70-5f4e1fd060a9/scratchpad/<tu-modulo>/`.
- Guarda pronto: escribe la fuente del cuaderno y constrúyelo en cuanto tengas los primeros pasos; ve ampliándola. Si te cortan, se retoma desde ahí.

## Verificación final (obligatoria)
- `python3 tools/cuaderno.py docs/cuadernos/cNmM.md` sin errores.
- `python3 tools/probar_cuaderno.py curso-N/modulo-M/laboratorio.html 375 /home/claude/shots/cNmM-nb` → «todo bien» (en `motor: colab` es normal que diga que enseñan el resultado guardado).
- Las cifras del texto coinciden con las salidas.
- `grep -n 'laboratorio.html#' curso-N/modulo-M/*.html`: todos los anclajes existen en el cuaderno nuevo.
- Si tocaste lecciones: `python3 tools/check_site.py curso-N/modulo-M.html curso-N/modulo-M/leccion-*.html` y `python3 tools/palabras.py curso-N/modulo-M/`.

## Informe final (breve, en español; uno solo y terminas)
Título del cuaderno, motor, datos que usa, nº de pasos y de celdas, qué lección cubre cada paso, resultado del probador, archivos nuevos fuera del módulo (p. ej. `datos/…`, `tools/datos/…`), y problemas.

## Nota añadida: menciones a «fragmentos»
Las lecciones nombran a menudo «el fragmento N» del laboratorio antiguo (en la parte visible y en Profundizar). Esos fragmentos ya no existen: cambia cada mención por el paso del cuaderno nuevo que hace eso, con enlace (`<a href="laboratorio.html#paso-6">paso 6 del laboratorio</a>`), o quita la mención reformulando lo justo si no hay paso equivalente. Es un cambio mínimo permitido aunque la lección ya tenga chuleta. Comprueba al final con `grep -n -i "fragmento" curso-N/modulo-M/*.html` que no queda ninguna.

## Nota añadida: ejercicios y Pyodide
- Los ejercicios (```python ejercicio) deben ser de navegador: una celda de ejercicio colab no tiene resultado guardado.
- En Pyodide `np.bincount` falla con enteros int64: usa `(y == c).sum()` o `np.unique(..., return_counts=True)`.
