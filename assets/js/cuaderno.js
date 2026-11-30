/* Cuaderno de IA · cuadernos ejecutables (estilo Jupyter) dentro de la web.
   Cada <div class="nb-cell"> tiene su código editable y un botón ▶ que lo ejecuta con Python
   de verdad dentro del navegador (Pyodide). Las celdas comparten variables, como en Jupyter.
   Si una celda necesita algo que el navegador no puede ejecutar (TensorFlow, PyTorch…),
   enseña el resultado guardado y ofrece abrir el cuaderno en Google Colab. */
(function () {
  "use strict";
  var PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  var DATOS_URL = "https://davidllona.github.io/ia-repaso/datos/";
  var nb = document.querySelector(".nb");
  if (!nb) return;
  var root = document.body.getAttribute("data-root") || "";
  var cells = [].slice.call(nb.querySelectorAll(".nb-cell"));
  var motor = nb.getAttribute("data-motor") || "navegador"; // navegador | colab
  var ficheros = (nb.getAttribute("data-datos") || "").split(/\s+/).filter(Boolean);
  var contador = 0, py = null, cargando = null, cola = Promise.resolve();

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------- resaltado de Python (mismo estilo que el resto de la web) ---------- */
  var KW = {}, BI = {};
  "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" ").forEach(function (k) { KW[k] = 1; });
  "print len range int float str list dict set tuple enumerate zip map filter sum min max abs round sorted reversed isinstance super open type any all next iter input bool object self".split(" ").forEach(function (k) { BI[k] = 1; });
  function resaltar(code) {
    var re = /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))|((?:[rRfFbB]{1,2})?(?:"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(@[A-Za-z_][\w.]*)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
    var out = "", m, prev = "";
    while ((m = re.exec(code))) {
      if (m[0] === "") { re.lastIndex++; continue; }
      var t = "";
      if (m[1]) t = "c"; else if (m[2] || m[3]) t = "s"; else if (m[4]) t = "n"; else if (m[5]) t = "d";
      else if (m[6]) {
        var w = m[6];
        if (KW[w]) t = "k"; else if (prev === "def" || prev === "class") t = "f"; else if (BI[w]) t = "b"; else if (code.charAt(re.lastIndex) === "(") t = "f";
        prev = w; out += t ? '<span class="tk-' + t + '">' + esc(w) + "</span>" : esc(w); continue;
      } else if (/[=+\-*\/<>!%&|^~]/.test(m[7])) t = "o";
      if (!/\s/.test(m[0])) prev = "";
      out += t ? '<span class="tk-' + t + '">' + esc(m[0]) + "</span>" : esc(m[0]);
    }
    return out + "\n";
  }

  /* ---------- barra de estado (arriba, pegajosa) ---------- */
  var barra = nb.querySelector(".nb-barra");
  var estado = barra && barra.querySelector(".nb-estado");
  function ponEstado(clase, texto) {
    if (!estado) return;
    estado.className = "nb-estado " + clase;
    estado.querySelector("span").textContent = texto;
  }

  /* ---------- arrancar Python en el navegador ---------- */
  var ARRANQUE = [
    "import os, sys, io, ast, json, base64, traceback, warnings, contextlib",
    "os.environ['MPLBACKEND'] = 'AGG'",
    "warnings.filterwarnings('ignore')",
    "_G = {'__name__': '__main__'}",
    "def _reiniciar():",
    "    _G.clear(); _G['__name__'] = '__main__'",
    "    if 'matplotlib.pyplot' in sys.modules:",
    "        sys.modules['matplotlib.pyplot'].close('all')",
    "def _mostrar(v):",
    "    if v is None: return None",
    "    f = getattr(v, '_repr_html_', None)",
    "    if f is not None and not isinstance(v, type):",
    "        try:",
    "            h = f()",
    "            if h: return ['html', h]",
    "        except Exception: pass",
    "    return ['text', repr(v)]",
    "def _figuras():",
    "    out = []",
    "    plt = sys.modules.get('matplotlib.pyplot')",
    "    if plt is None: return out",
    "    for n in plt.get_fignums():",
    "        b = io.BytesIO(); plt.figure(n).savefig(b, format='png', dpi=110, bbox_inches='tight', facecolor='white')",
    "        out.append(base64.b64encode(b.getvalue()).decode())",
    "    plt.close('all')",
    "    return out",
    "def _ejecutar(src):",
    "    buf = io.StringIO(); res = None; err = None",
    "    try:",
    "        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):",
    "            tree = ast.parse(src, '<celda>', 'exec')",
    "            last = None",
    "            if tree.body and isinstance(tree.body[-1], ast.Expr):",
    "                last = ast.Expression(tree.body.pop().value)",
    "            exec(compile(tree, '<celda>', 'exec'), _G)",
    "            if last is not None:",
    "                v = eval(compile(last, '<celda>', 'eval'), _G)",
    "                res = _mostrar(v)",
    "    except BaseException as e:",
    "        lineas = src.split('\\n'); partes = []",
    "        for fr in traceback.extract_tb(e.__traceback__):",
    "            if fr.filename == '<celda>' and fr.lineno and fr.lineno <= len(lineas):",
    "                partes.append('Línea %d:  %s' % (fr.lineno, lineas[fr.lineno - 1].strip()))",
    "        if isinstance(e, SyntaxError) and e.lineno:",
    "            partes.append('Línea %d:  %s' % (e.lineno, (e.text or '').strip()))",
    "        err = {'tipo': type(e).__name__, 'msg': str(e), 'donde': partes}",
    "    return json.dumps({'out': buf.getvalue(), 'res': res, 'figs': _figuras(), 'err': err})"
  ].join("\n");

  function cargarScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement("script"); s.src = src; s.onload = ok;
      s.onerror = function () { ko(new Error("No se pudo descargar Python (" + src + ")")); };
      document.head.appendChild(s);
    });
  }
  function arrancar() {
    if (cargando) return cargando;
    ponEstado("cargando", "Arrancando Python… (la primera vez tarda un poco: descarga unos 30–50 MB)");
    cargando = cargarScript(PYODIDE + "pyodide.js")
      .then(function () { return window.loadPyodide({ indexURL: PYODIDE }); })
      .then(function (p) {
        py = p; py.runPython(ARRANQUE);
        return Promise.all(ficheros.map(function (f) {
          return fetch(root + "datos/" + f).then(function (r) {
            if (!r.ok) throw new Error("No se encontró el fichero de datos " + f);
            return r.arrayBuffer();
          }).then(function (buf) { py.FS.writeFile(f, new Uint8Array(buf)); });
        }));
      })
      .then(function () { ponEstado("listo", "Python listo en tu navegador · las celdas comparten variables"); })
      .catch(function (e) { cargando = null; ponEstado("error", "No se pudo arrancar Python: " + e.message); throw e; });
    return cargando;
  }

  /* ---------- pintar resultados ---------- */
  var PISTAS = {
    NameError: "Esta celda usa algo que se crea en una celda de más arriba. Ejecuta antes las anteriores (o pulsa «Ejecutar todo»).",
    ModuleNotFoundError: "Esa librería no funciona dentro del navegador. Abre el cuaderno en Google Colab para ejecutarlo.",
    SyntaxError: "Python no entiende cómo está escrita una línea: revisa paréntesis, comillas, dos puntos y sangría.",
    IndentationError: "La sangría (los espacios al principio de la línea) no cuadra.",
    KeyError: "Esa columna o clave no existe. Revisa cómo está escrita (mayúsculas, tildes, guiones bajos).",
    ValueError: "Un dato no tiene la forma o el tipo que la función esperaba."
  };
  function pintar(cell, r) {
    var out = cell.querySelector(".nb-out"), h = "";
    if (r.out) h += '<pre class="nb-texto">' + esc(r.out.replace(/\n+$/, "")) + "</pre>";
    if (r.res) h += r.res[0] === "html" ? '<div class="nb-html">' + r.res[1] + "</div>" : '<pre class="nb-texto nb-valor">' + esc(r.res[1]) + "</pre>";
    (r.figs || []).forEach(function (b) { h += '<img class="nb-fig" alt="Gráfico generado por la celda" src="data:image/png;base64,' + b + '">'; });
    if (r.err) {
      h += '<div class="nb-error"><strong>' + esc(r.err.tipo) + "</strong>: " + esc(r.err.msg) +
        (r.err.donde.length ? '<pre class="nb-texto">' + esc(r.err.donde.join("\n")) + "</pre>" : "") +
        (PISTAS[r.err.tipo] ? '<p class="nb-pista">' + esc(PISTAS[r.err.tipo]) + "</p>" : "") + "</div>";
    }
    if (!h) h = '<p class="nb-vacio">Hecho. Esta celda no escribe nada en pantalla: solo prepara cosas para las siguientes.</p>';
    out.innerHTML = h; out.hidden = false;
  }
  function mostrarGuardado(cell, motivo) {
    var t = cell.querySelector("template.nb-guardada"), out = cell.querySelector(".nb-out");
    out.innerHTML = '<p class="nb-aviso">' + motivo + "</p>" + (t ? t.innerHTML : "");
    out.hidden = false;
  }
  function prompt(cell, txt) { var p = cell.querySelector(".nb-n"); if (p) p.textContent = "[" + txt + "]"; }

  /* ---------- ejecutar una celda ---------- */
  function ejecutar(cell) {
    var src = cell.querySelector("textarea").value;
    var btn = cell.querySelector(".nb-run");
    cell.classList.add("corriendo"); prompt(cell, "*"); btn.disabled = true;
    var t0 = 0;
    var fin = function () { cell.classList.remove("corriendo"); btn.disabled = false; };
    if (motor === "colab" || cell.getAttribute("data-motor") === "colab") {
      return new Promise(function (ok) { setTimeout(ok, 250); }).then(function () {
        contador++; prompt(cell, contador); fin();
        mostrarGuardado(cell, "Este código necesita librerías que no funcionan dentro del navegador. Aquí tienes el <strong>resultado guardado</strong> de cuando lo ejecuté. Para ejecutarlo tú de verdad, pulsa «Abrir en Google Colab».");
      });
    }
    return arrancar().then(function () {
      var codigo = src.split(DATOS_URL).join("");
      return py.loadPackagesFromImports(codigo).then(function () {
        t0 = performance.now();
        return JSON.parse(py.runPython("_ejecutar(" + JSON.stringify(codigo) + ")"));
      });
    }).then(function (r) {
      contador++; prompt(cell, contador); fin(); pintar(cell, r);
      var tt = cell.querySelector(".nb-tiempo"); if (tt) tt.textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s";
      cell.classList.toggle("con-error", !!r.err);
      return r;
    }, function () {
      prompt(cell, " "); fin();
      mostrarGuardado(cell, "No se pudo arrancar Python en este navegador (¿sin conexión?). Te enseño el <strong>resultado guardado</strong> de cuando lo ejecuté.");
    });
  }
  function encolar(cell) { cola = cola.then(function () { return ejecutar(cell); }); return cola; }

  /* ---------- montar cada celda: editor con resaltado ---------- */
  cells.forEach(function (cell) {
    var ta = cell.querySelector("textarea"), pre = cell.querySelector(".nb-hl"), original = ta.value;
    function refrescar() { pre.innerHTML = resaltar(ta.value); }
    refrescar();
    ta.addEventListener("input", refrescar);
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.shiftKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); encolar(cell); return; }
      if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        var s = ta.selectionStart, en = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(en);
        ta.selectionStart = ta.selectionEnd = s + 4; refrescar();
      }
    });
    cell.querySelector(".nb-run").addEventListener("click", function () { encolar(cell); });
    var deshacer = cell.querySelector(".nb-original");
    if (deshacer) deshacer.addEventListener("click", function () { ta.value = original; refrescar(); });
    var sol = cell.querySelector(".nb-usar-solucion");
    if (sol) sol.addEventListener("click", function () {
      ta.value = cell.querySelector(".nb-solucion code").textContent.replace(/\n$/, ""); refrescar();
      ta.setSelectionRange(0, 0); cell.querySelector(".nb-editor").scrollLeft = 0;
    });
  });

  /* ---------- barra: ejecutar todo / reiniciar ---------- */
  if (barra) {
    var todo = barra.querySelector(".nb-todo"), rein = barra.querySelector(".nb-reiniciar");
    if (todo) todo.addEventListener("click", function () {
      cells.forEach(function (c) { if (!c.classList.contains("nb-ejercicio")) encolar(c); });
    });
    if (rein) rein.addEventListener("click", function () {
      cola = cola.then(function () {
        if (py) py.runPython("_reiniciar()");
        contador = 0;
        cells.forEach(function (c) { prompt(c, " "); var o = c.querySelector(".nb-out"); o.hidden = true; o.innerHTML = ""; c.classList.remove("con-error"); });
        if (py) ponEstado("listo", "Python reiniciado: todo borrado, empieza otra vez por la primera celda");
      });
    });
    if (motor === "colab") ponEstado("colab", "Este cuaderno usa librerías que solo funcionan en Colab: aquí verás los resultados guardados");
  }
})();
