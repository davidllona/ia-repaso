#!/usr/bin/env python3
"""Prueba un laboratorio-cuaderno en un Chromium de verdad, con Python (Pyodide) dentro del navegador.

Uso:  python3 tools/probar_cuaderno.py curso-1/modulo-2/laboratorio.html [ancho=375] [carpeta_capturas]

- Pulsa «Ejecutar todo» y espera a que todas las celdas (menos los ejercicios) tengan resultado.
- Ejecuta también la solución de cada ejercicio.
- Informa de errores por celda, de celdas que enseñan el resultado guardado y de scroll lateral.
- Guarda una captura de cada celda en la carpeta indicada (por defecto /home/claude/shots/cuaderno/).
Pyodide se sirve desde la copia local /home/claude/pyodide/pyodide (el CDN no es accesible desde aquí).
"""
import sys, os, threading, http.server, socketserver, functools, mimetypes, time
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PYO = "/home/claude/pyodide/pyodide/"
url = sys.argv[1]
ancho = int(sys.argv[2]) if len(sys.argv) > 2 else 375
carpeta = sys.argv[3] if len(sys.argv) > 3 else "/home/claude/shots/cuaderno"
os.makedirs(carpeta, exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(H, directory=RAIZ))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def ruta(route):
    f = PYO + route.request.url.split("/full/")[1].split("?")[0]
    if os.path.exists(f):
        ct = "application/wasm" if f.endswith(".wasm") else (mimetypes.guess_type(f)[0] or "application/octet-stream")
        route.fulfill(status=200, body=open(f, "rb").read(), headers={"content-type": ct, "access-control-allow-origin": "*"})
    else:
        route.fulfill(status=404, body="no")

malo = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": ancho, "height": 900}, color_scheme="dark")
    ctx.route("https://cdn.jsdelivr.net/pyodide/**", ruta)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:{port}/{url}", wait_until="networkidle")
    sw = pg.evaluate("document.documentElement.scrollWidth")
    print("scroll lateral:", "NO" if sw <= ancho + 1 else f"SÍ ({sw}px)")
    malo += sw > ancho + 1
    t = time.time(); pg.click(".nb-todo")
    n = pg.evaluate("document.querySelectorAll('.nb-cell:not(.nb-ejercicio)').length")
    pg.wait_for_function(f"[...document.querySelectorAll('.nb-cell:not(.nb-ejercicio) .nb-out')].filter(o=>!o.hidden).length>={n}", timeout=900000)
    print(f"{n} celdas ejecutadas en {time.time()-t:.0f} s · estado: {pg.inner_text('.nb-estado')}")
    ne = pg.evaluate("document.querySelectorAll('.nb-ejercicio').length")
    for i in range(ne):
        c = pg.locator(".nb-ejercicio").nth(i)
        if c.locator(".nb-usar-solucion").count():
            c.locator("details.nb-solucion").evaluate("d=>d.open=true")
            c.locator(".nb-usar-solucion").click(); c.locator(".nb-run").click()
            pg.wait_for_function(f"!document.querySelectorAll('.nb-ejercicio')[{i}].querySelector('.nb-out').hidden", timeout=300000)
    res = pg.evaluate("""[...document.querySelectorAll('.nb-cell')].map(c=>({id:c.id,
        err:(c.querySelector('.nb-error')||{}).innerText||'', guardado:!!c.querySelector('.nb-aviso'),
        primera:c.querySelector('textarea').value.split('\\n')[0].slice(0,60)}))""")
    for r in res:
        if r["err"]:
            malo += 1; print("ERROR en", r["id"], "·", r["primera"], "\n   ", r["err"].replace("\n", "\n    "))
    g = [r["id"] for r in res if r["guardado"]]
    if g:
        print("Enseñan el resultado guardado (motor colab):", len(g), "celdas")
    for r in res:
        el = pg.locator("#" + r["id"])
        el.scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,-130)"); time.sleep(.15)
        pg.screenshot(path=f"{carpeta}/{r['id']}.png")
    sw = pg.evaluate("document.documentElement.scrollWidth")
    if sw > ancho + 1:
        malo += 1; print("scroll lateral DESPUÉS de ejecutar:", sw)
    if errs:
        malo += 1; print("errores de JavaScript:", errs[:5])
    b.close()
srv.shutdown()
print("RESULTADO:", "todo bien" if not malo else f"{malo} problema(s)", "· capturas en", carpeta)
sys.exit(1 if malo else 0)
