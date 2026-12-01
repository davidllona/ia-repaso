/* Experimento: nn.Linear(in, out) con un lote de N muestras: formas y la cuenta X·Wᵀ + b celda a celda. */
Lab.register("curso4/c4m3-forma-linear", function (root, api) {
  var nin = 2, nout = 2, N = 3, sel = [0, 0];
  var r = api.rng(5), i, j;
  /* matrices máximas (4 muestras, 4 entradas, 3 salidas); las primeras celdas son las del ejemplo del texto */
  var Xf = [[1, 2, -1, 2], [0, 1, 2, -2], [3, 1, 0, 1], [-1, 2, 1, 3]];
  var Wf = [[1, 2, 0, -1], [3, -1, 1, 2], [-2, 1, 2, 0]];
  var bf = [0.5, -1, 1];
  var ui = api.controls(root);
  var sN = ui.slider({ label: "1 · Películas en el lote (N = filas de X)", min: 1, max: 4, step: 1, value: N, fmt: function (v) { return v; }, onInput: function (v) { N = v; fixSel(); render(); } });
  var sI = ui.slider({ label: "2 · Datos de cada película (in_features)", min: 1, max: 4, step: 1, value: nin, fmt: function (v) { return v; }, onInput: function (v) { nin = v; fixSel(); render(); } });
  var sO = ui.slider({ label: "3 · Cosas que se predicen (out_features)", min: 1, max: 3, step: 1, value: nout, fmt: function (v) { return v; }, onInput: function (v) { nout = v; fixSel(); render(); } });
  var out = api.readout(root);
  var host = api.el("div", { style: { display: "flex", flexWrap: "wrap", gap: "14px 10px", alignItems: "flex-start", justifyContent: "center", marginTop: "10px" } });
  root.appendChild(host);
  window.addEventListener("lab:theme", function () { if (host.isConnected) render(); });

  function fixSel() { sel[0] = Math.min(sel[0], N - 1); sel[1] = Math.min(sel[1], nout - 1); }
  function fmt(v) { return (Math.round(v * 100) / 100).toString().replace("-", "−"); }
  function block(title, shape, rows, cls) {
    var C = api.colors();
    var wrap = api.el("div", { style: { textAlign: "center" } });
    wrap.appendChild(api.el("div", { style: { font: "600 12px 'IBM Plex Mono',monospace", color: C.ink2 }, text: title }));
    wrap.appendChild(api.el("div", { style: { font: "11px 'IBM Plex Mono',monospace", color: C.muted, marginBottom: "4px" }, text: shape }));
    var g = api.el("div", { style: { display: "inline-grid", gridTemplateColumns: "repeat(" + rows[0].length + ", auto)", gap: "2px", padding: "4px 6px", borderLeft: "2px solid " + C.ink, borderRight: "2px solid " + C.ink } });
    rows.forEach(function (row, ri) {
      row.forEach(function (cell, ci) {
        var hi = cell.hi, st = { font: "13px 'IBM Plex Mono',monospace", minWidth: "32px", padding: "3px 4px", textAlign: "center", color: C.ink, background: hi ? (cell.c === "y" ? C.terracotaWash : C.cobaltoWash) : "transparent", border: "1px solid " + (hi ? (cell.c === "y" ? C.terracota : C.cobalto) : "transparent"), cursor: cell.click ? "pointer" : "default" };
        var c = api.el("div", { style: st, text: cell.t });
        if (cell.click) c.addEventListener("click", cell.click);
        g.appendChild(c);
      });
    });
    wrap.appendChild(g);
    return wrap;
  }
  function op(t) { return api.el("div", { style: { font: "700 20px 'IBM Plex Mono',monospace", alignSelf: "center", marginTop: "28px", color: api.colors().muted }, text: t }); }
  function yhat(a, c) { var s = bf[c], k; for (k = 0; k < nin; k++) s += Xf[a][k] * Wf[c][k]; return s; }

  function render() {
    var Xr = [], Wr = [], br = [[]], Yr = [], a, c, k, sa = sel[0], sc = sel[1];
    for (a = 0; a < N; a++) { Xr.push([]); for (k = 0; k < nin; k++) Xr[a].push({ t: fmt(Xf[a][k]), hi: a === sa }); }
    for (c = 0; c < nout; c++) { Wr.push([]); for (k = 0; k < nin; k++) Wr[c].push({ t: fmt(Wf[c][k]), hi: c === sc }); }
    for (c = 0; c < nout; c++) br[0].push({ t: fmt(bf[c]), hi: c === sc });
    for (a = 0; a < N; a++) { Yr.push([]); for (c = 0; c < nout; c++) (function (a, c) { Yr[a].push({ t: fmt(yhat(a, c)), hi: a === sa && c === sc, c: "y", click: function () { sel = [a, c]; render(); } }); })(a, c); }
    host.innerHTML = "";
    host.appendChild(block("X (datos)", "(" + N + ", " + nin + ") · una fila por película", Xr));
    host.appendChild(op("· Wᵀ"));
    host.appendChild(block("W (pesos)", "(" + nout + ", " + nin + ") · una fila por salida", Wr));
    host.appendChild(op("+"));
    host.appendChild(block("b (sesgos)", "(" + nout + ")", br));
    host.appendChild(op("="));
    host.appendChild(block("ŷ (resultado)", "(" + N + ", " + nout + ") · haz clic en una casilla", Yr));
    var terms = [], k2;
    for (k2 = 0; k2 < nin; k2++) terms.push(fmt(Xf[sa][k2]) + "·" + fmt(Wf[sc][k2]));
    var tot = nin * nout + nout;
    out.set("<code>nn.Linear(" + nin + ", " + nout + ")</code> con un lote de <b>" + N + "</b> película" + (N > 1 ? "s" : "") + ": X <b>(" + N + ", " + nin + ")</b> por Wᵀ <b>(" + nin + ", " + nout + ")</b>, más b, da ŷ de forma <b>(" + N + ", " + nout + ")</b>: una fila por película y una columna por cosa que se predice.<br>" +
      "La casilla naranja, ŷ[" + (sa + 1) + ", " + (sc + 1) + "] (película " + (sa + 1) + ", salida " + (sc + 1) + "), es la fila " + (sa + 1) + " de X por la fila " + (sc + 1) + " de W, número a número, más su sesgo: " + terms.join(" + ") + " + " + fmt(bf[sc]) + " = <b>" + fmt(yhat(sa, sc)) + "</b>.<br>" +
      "Números que aprende la capa: W tiene " + nout + " × " + nin + " = " + (nout * nin) + " y b tiene " + nout + " → <b>" + tot + " parámetros</b>. <span class='good'>✓ No dependen de cuántas películas haya en el lote.</span>");
  }
  render();
});
