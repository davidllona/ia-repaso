#!/usr/bin/env python3
"""Construye un laboratorio-cuaderno (estilo Jupyter) a partir de su fuente en Markdown.

Uso:  python3 tools/cuaderno.py docs/cuadernos/c1m2.md [--sin-ejecutar]

Genera:
  curso-N/modulo-M/laboratorio.html   página con celdas ejecutables (assets/js/cuaderno.js)
  cuadernos/cNmM.ipynb                el mismo cuaderno para abrir en Google Colab / Jupyter

Formato de la fuente (ver docs/CUADERNOS.md):
  - Cabecera YAML entre '---' (curso, modulo, titulo, lead, descripcion, minutos, motor, datos, objetivos).
  - Texto en Markdown. Admoniciones: !!! ojo "Título"  (tipos: regla, ejemplo, analogia, ojo, recuerda).
  - ```python            celda de código (se ejecuta aquí para guardar su resultado)
  - ```python colab      celda que solo se puede ejecutar en Colab (en la web enseña el resultado guardado)
  - ```python ejercicio  celda de ejercicio (código de partida), seguida de ```solucion
  - ```lineas            explicación línea a línea de la celda anterior. Bloques separados por una línea
                         en blanco: 1.ª línea = el código; resto = explicación; '> ' = «Se lee así».
"""
import base64, contextlib, linecache, html, io, json, os, re, shutil, sys, tempfile, traceback, ast, warnings
import yaml, markdown

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATOS_URL = "https://davidllona.github.io/ia-repaso/datos/"
REPO = "davidllona/ia-repaso"

# ---------------------------------------------------------------- lectura de la fuente
def leer(ruta):
    txt = open(ruta, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n", txt, re.S)
    meta = yaml.safe_load(m.group(1))
    cuerpo = txt[m.end():]
    piezas, pos = [], 0
    for f in re.finditer(r"^```([^\n`]*)\n(.*?)^```[ \t]*$", cuerpo, re.S | re.M):
        if f.start() > pos:
            piezas.append(("md", cuerpo[pos:f.start()]))
        info = f.group(1).strip().split()
        piezas.append((info[0] if info else "", f.group(2).rstrip("\n"), info[1:]))
        pos = f.end()
    piezas.append(("md", cuerpo[pos:]))
    # agrupar: cada celda de código se lleva su ```lineas y su ```solucion
    items = []
    for p in piezas:
        if p[0] == "md":
            if p[1].strip():
                items.append({"t": "md", "src": p[1]})
        elif p[0] == "python":
            items.append({"t": "code", "src": p[1], "flags": p[2], "lineas": None, "sol": None})
        elif p[0] in ("lineas", "solucion"):
            if not items or items[-1]["t"] != "code":
                sys.exit("Un bloque ```%s debe ir justo después de una celda ```python" % p[0])
            items[-1]["lineas" if p[0] == "lineas" else "sol"] = p[1]
        else:  # otros bloques (texto, salida de ejemplo…): se quedan como Markdown
            items.append({"t": "md", "src": "```%s\n%s\n```\n" % (p[0], p[1])})
    return meta, items

# ---------------------------------------------------------------- Markdown → HTML
MD = markdown.Markdown(extensions=["attr_list", "tables", "admonition", "md_in_html", "sane_lists"])

def md_html(src):
    MD.reset()
    h = MD.convert(src)
    h = re.sub(r'<div class="admonition (\w+)">\s*<p class="admonition-title">(.*?)</p>',
               r'<div class="callout \1"><span class="lbl">\2</span>', h)
    h = re.sub(r"<h2([^>]*)>", lambda m: "<h2%s>" % (m.group(1) if "class=" in m.group(1) else m.group(1) + ' class="nb-paso"'), h)
    return h

def md_inline(src):
    MD.reset()
    h = MD.convert(src)
    return re.sub(r"^<p>(.*)</p>$", r"\1", h.strip(), flags=re.S)

def lineas_html(src):
    out = []
    for bloque in re.split(r"\n\s*\n", src.strip()):
        ls = bloque.split("\n")
        codigo, resto = ls[0], ls[1:]
        expl = [l for l in resto if not l.startswith("> ")]
        lee = [l[2:] for l in resto if l.startswith("> ")]
        h = "<li><code>%s</code>" % html.escape(codigo)
        if expl:
            h += "<p>%s</p>" % md_inline(" ".join(expl))
        if lee:
            h += '<span class="se-lee">%s</span>' % md_inline(" ".join(lee))
        out.append(h + "</li>")
    return "<ol>%s</ol>" % "".join(out)

# ---------------------------------------------------------------- ejecutar las celdas aquí
def mostrar(v):
    if v is None:
        return None
    f = getattr(v, "_repr_html_", None)
    if f is not None and not isinstance(v, type):
        try:
            h = f()
            if h:
                return ["html", h]
        except Exception:
            pass
    return ["text", repr(v)]

def figuras():
    plt = sys.modules.get("matplotlib.pyplot")
    out = []
    if plt is None:
        return out
    for n in plt.get_fignums():
        b = io.BytesIO()
        plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight", facecolor="white")
        out.append(base64.b64encode(b.getvalue()).decode())
    plt.close("all")
    return out

def ejecutar_todo(items, datos):
    os.environ["MPLBACKEND"] = "Agg"
    warnings.filterwarnings("ignore")
    tmp = tempfile.mkdtemp(prefix="cuaderno-")
    for f in datos:
        shutil.copy(os.path.join(RAIZ, "datos", f), tmp)
    antes = os.getcwd()
    os.chdir(tmp)
    G = {"__name__": "__main__"}
    try:
        for i, it in enumerate(items):
            if it["t"] != "code" or "ejercicio" in it["flags"]:
                continue
            src = it["src"].replace(DATOS_URL, "")
            buf, res = io.StringIO(), None
            try:
                with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
                    nombre = "<celda-%d>" % i   # nombre propio + linecache: así AutoGraph/inspect pueden leer el código
                    linecache.cache[nombre] = (len(src), None, src.splitlines(True), nombre)
                    tree = ast.parse(src, nombre, "exec")
                    last = None
                    if tree.body and isinstance(tree.body[-1], ast.Expr):
                        last = ast.Expression(tree.body.pop().value)
                    exec(compile(tree, nombre, "exec"), G)
                    if last is not None:
                        res = mostrar(eval(compile(last, nombre, "eval"), G))
            except Exception:
                sys.exit("ERROR en la celda %d:\n%s\n%s" % (i, src, traceback.format_exc()))
            it["salida"] = {"out": buf.getvalue(), "res": res, "figs": figuras()}
            print("  celda ok:", src.split("\n")[0][:70])
    finally:
        os.chdir(antes)
        shutil.rmtree(tmp, ignore_errors=True)

def salida_html(s):
    if not s:
        return ""
    h = ""
    if s["out"]:
        h += '<pre class="nb-texto">%s</pre>' % html.escape(s["out"].rstrip("\n"))
    if s["res"]:
        h += ('<div class="nb-html">%s</div>' % s["res"][1]) if s["res"][0] == "html" else \
             '<pre class="nb-texto nb-valor">%s</pre>' % html.escape(s["res"][1])
    for b in s["figs"]:
        h += '<img class="nb-fig" alt="Gráfico generado por la celda" src="data:image/png;base64,%s">' % b
    return h or '<p class="nb-vacio">Hecho. Esta celda no escribe nada en pantalla: solo prepara cosas para las siguientes.</p>'

# ---------------------------------------------------------------- página HTML
CABEZA = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Laboratorio · {titulo_txt} · Módulo {m} · Curso {c} · Cuaderno de IA</title>
<meta name="description" content="{desc}">
<script>var t;try{{t=localStorage.getItem('cuaderno-ia:tema:v2')}}catch(e){{}}if(t!=='light'&&t!=='dark')t=(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches)?'light':'dark';document.documentElement.setAttribute('data-theme',t)</script>
<link rel="stylesheet" href="../../assets/css/style.css">
<script src="../../assets/js/curriculum.js"></script>
<script src="../../assets/js/lab.js"></script>
<script src="../../assets/js/app.js" defer></script>
<script src="../../assets/js/cuaderno.js" defer></script>
</head>
<body data-root="../../" data-course="{c}" data-module="{m}" data-lesson="{n}">
<main>
<div class="page">
"""

def celda_html(it, k):
    ej = "ejercicio" in it["flags"]
    colab = "colab" in it["flags"]
    src = it["src"]
    filas = src.count("\n") + 1
    h = '<div class="nb-cell%s" id="celda-%d"%s>\n' % (" nb-ejercicio" if ej else "", k, ' data-motor="colab"' if colab else "")
    h += ('<div class="nb-head"><span class="nb-n">[ ]</span><span class="nb-tipo">%s</span><span class="sp"></span>'
          '<span class="nb-tiempo"></span><button type="button" class="nb-original" title="Volver al código original">↺ original</button>'
          '<button type="button" class="nb-run" aria-label="Ejecutar esta celda">▶ Ejecutar</button></div>\n') % ("Ejercicio" if ej else "Python")
    h += ('<div class="nb-editor"><div class="nb-ed-in"><pre class="nb-hl" aria-hidden="true"></pre>'
          '<textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" rows="%d" '
          'aria-label="Código de la celda %d (editable)">%s</textarea></div></div>\n') % (filas, k, html.escape(src))
    if it.get("lineas"):
        h += '<details class="nb-lineas"><summary>¿Qué hace cada línea?</summary>%s</details>\n' % lineas_html(it["lineas"])
    if it.get("sol"):
        h += ('<details class="nb-solucion"><summary>Ver una solución</summary><pre><code>%s</code></pre>'
              '<button type="button" class="nb-boton nb-usar-solucion">Copiar la solución a la celda</button></details>\n') % html.escape(it["sol"])
    h += '<div class="nb-out" hidden aria-live="polite"></div>\n'
    if it.get("salida"):
        h += '<template class="nb-guardada">%s</template>\n' % salida_html(it["salida"])
    return h + "</div>\n"

def pagina(meta, items, n, clave):
    c, m = meta["curso"], meta["modulo"]
    colab = "https://colab.research.google.com/github/%s/blob/main/cuadernos/%s.ipynb" % (REPO, clave)
    h = CABEZA.format(titulo_txt=html.escape(meta["titulo"]), m=m, c=c, n=n, desc=html.escape(meta.get("descripcion", meta["lead"])))
    h += """
<header class="hero leccion">
  <div class="hero-grid">
    <div>
      <p class="eyebrow">Curso {c} · Módulo {m} · Laboratorio</p>
      <h1>Laboratorio: {titulo}</h1>
      <p class="lead">{lead}</p>
      <p class="meta-line"><span class="read-time" data-render="read-time"></span><a href="../modulo-{m}.html">Índice del módulo</a></p>
      <p><strong>Al terminar sabrás:</strong></p>
      <ul class="nb-objetivos">{obj}</ul>
      <p class="nb-colab"><a class="nb-boton" href="{colab}" target="_blank" rel="noopener">Abrir en Google Colab ↗</a><a class="nb-boton" href="../../cuadernos/{clave}.ipynb" download>Descargar el cuaderno (.ipynb)</a></p>
    </div>
    <div class="hero-tile" aria-hidden="true"></div>
  </div>
</header>

<div class="nb" data-motor="{motor}" data-datos="{datos}">
<div class="nb-barra" role="toolbar" aria-label="Controles del cuaderno">
  <p class="nb-estado" style="margin:0"><span>Python sin arrancar · pulsa ▶ en una celda (o «Ejecutar todo»)</span></p>
  <button type="button" class="nb-boton prim nb-todo">▶▶ Ejecutar todo</button>
  <button type="button" class="nb-boton nb-reiniciar">↺ Reiniciar</button>
</div>
""".format(c=c, m=m, titulo=html.escape(meta["titulo"]), lead=md_inline(meta["lead"]),
           obj="".join("<li>%s</li>" % md_inline(o) for o in meta.get("objetivos", [])),
           colab=colab, clave=clave, motor=meta.get("motor", "navegador"), datos=" ".join(meta.get("datos", [])))
    k = 0
    for it in items:
        if it["t"] == "md":
            h += md_html(it["src"]) + "\n"
        else:
            k += 1
            h += celda_html(it, k)
    h += "</div>\n</div>\n</main>\n</body>\n</html>\n"
    return h

# ---------------------------------------------------------------- .ipynb para Colab
def ipynb(meta, items):
    def md(s):
        return {"cell_type": "markdown", "metadata": {}, "source": s.strip("\n").splitlines(True)}
    cells = [md("# Laboratorio: %s\n\n%s\n\n**Al terminar sabrás:**\n\n%s\n\n*Cuaderno de IA · Curso %s · Módulo %s. Ejecuta las celdas en orden con ▶ (o Mayúsculas + Intro).*"
                % (meta["titulo"], meta["lead"], "\n".join("- " + o for o in meta.get("objetivos", [])), meta["curso"], meta["modulo"]))]
    for it in items:
        if it["t"] == "md":
            s = re.sub(r"\s*\{#[^}]*\}", "", it["src"])
            # fórmulas: en la fuente van como \\( … \\) (por el Markdown de la web); Colab entiende $ … $
            s = s.replace("\\\\(", "$").replace("\\\\)", "$").replace("\\\\[", "$$").replace("\\\\]", "$$")
            s = re.sub(r'^!!! (\w+) "(.*?)"\n((?:    .*\n?|\n)*)', lambda m: "> **%s**\n" % m.group(2) + "".join("> " + l[4:] + "\n" for l in m.group(3).splitlines()), s, flags=re.M)
            if s.strip():
                cells.append(md(s))
        else:
            cells.append({"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": it["src"].splitlines(True)})
            if it.get("lineas"):
                t = "<details><summary><b>¿Qué hace cada línea?</b></summary>\n\n"
                for bloque in re.split(r"\n\s*\n", it["lineas"].strip()):
                    ls = bloque.split("\n")
                    t += "- `%s`  \n  %s\n" % (ls[0].replace("`", "'"), " ".join(("*Se lee así:* " + l[2:]) if l.startswith("> ") else l for l in ls[1:]))
                cells.append(md(t + "\n</details>"))
            if it.get("sol"):
                cells.append(md("<details><summary><b>Ver una solución</b></summary>\n\n```python\n%s\n```\n</details>" % it["sol"]))
    for i, c in enumerate(cells):
        c["id"] = "celda-%03d" % i
    return {"cells": cells, "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python"}, "colab": {"provenance": []}}, "nbformat": 4, "nbformat_minor": 5}

# ---------------------------------------------------------------- principal
def main():
    ruta = sys.argv[1]
    meta, items = leer(ruta)
    c, m = meta["curso"], meta["modulo"]
    clave = "c%dm%d" % (c, m)
    js = json.load(open(os.path.join(RAIZ, "docs/lecciones/%s.json" % clave), encoding="utf-8"))
    lecciones = js["lecciones"] if isinstance(js, dict) else js
    labs = [l for l in lecciones if l.get("slug") == "laboratorio"]
    n = labs[0]["n"] if labs else len(lecciones) + 1
    if "--sin-ejecutar" not in sys.argv:
        ejecutar_todo(items, meta.get("datos", []))
    destino = os.path.join(RAIZ, "curso-%d/modulo-%d/laboratorio.html" % (c, m))
    open(destino, "w", encoding="utf-8").write(pagina(meta, items, n, clave))
    os.makedirs(os.path.join(RAIZ, "cuadernos"), exist_ok=True)
    json.dump(ipynb(meta, items), open(os.path.join(RAIZ, "cuadernos/%s.ipynb" % clave), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Escrito:", os.path.relpath(destino, RAIZ), "y cuadernos/%s.ipynb" % clave,
          "·", sum(1 for i in items if i["t"] == "code"), "celdas de código")

if __name__ == "__main__":
    main()
