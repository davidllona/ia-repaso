/* Experimento: recomendador content-based vs collaborative vs híbrido, con similitud del coseno sobre una matriz usuario x película. */
Lab.register("curso1/c1m1-recomendador", function (root, api) {
  var PROD = ["Matrix", "E.T.", "Indiana Jones", "Iron Man", "Thor", "Shrek"];
  var CORTO = ["Matrix", "E.T.", "Indiana", "Iron Man", "Thor", "Shrek"];
  var RASGOS = ["Acción", "Ciencia ficción", "Aventura", "Superhéroes", "Comedia"];
  var F = [[1, 1, 0, 0, 0], [0, 1, 0, 0, 0], [1, 0, 1, 0, 0], [1, 1, 0, 1, 0], [1, 1, 0, 1, 0], [0, 0, 0, 0, 1]];
  var USERS = ["David", "B", "C", "D"];
  var M0 = [[1, 1, 1, 0, 0, 0], [1, 1, 1, 0, 1, 0], [0, 0, 0, 0, 0, 1], [1, 1, 0, 1, 0, 0]];
  var M = M0.map(function (r) { return r.slice(); }), metodo = "hibrido", alfa = 0.5;

  var ui = api.controls(root);
  ui.segmented({ label: "1 · ¿Qué método recomienda?", options: [["content", "Content-based"], ["collab", "Collaborative"], ["hibrido", "Híbrido"]], value: metodo,
    onChange: function (v) { metodo = v; render(); } });
  ui.slider({ label: "Solo en híbrido: cuánto pesa el content-based (el resto, collaborative)", min: 0, max: 1, step: 0.1, value: alfa,
    fmt: function (v) { return Math.round(v * 100) + " %"; }, onInput: function (v) { alfa = v; render(); } });

  root.appendChild(api.el("p", { style: { margin: "0", fontSize: "0.85rem", fontWeight: "600" }, text: "2 · Quién ha visto qué (✓ = la ha visto). Haz clic en una casilla para cambiarla:" }));
  var tabM = api.el("div", { style: { display: "grid", gridTemplateColumns: "3.2rem repeat(6, minmax(0, 1fr))", gap: "0.2rem", alignItems: "center" } });
  root.appendChild(tabM);
  root.appendChild(api.el("p", { style: { margin: "0", fontSize: "0.78rem", color: "var(--muted)", lineHeight: "1.45" },
    html: "<b>De qué va cada película:</b> Matrix = Acción + Ciencia ficción · E.T. = Ciencia ficción · Indiana Jones = Acción + Aventura · Iron Man y Thor = Acción + Ciencia ficción + Superhéroes · Shrek = Comedia." }));
  var out = api.readout(root);
  root.appendChild(api.el("p", { style: { margin: "0", fontSize: "0.85rem", fontWeight: "600" }, text: "Puntuación de cada película que David aún no ha visto (de 0 a 1; en naranja, el método elegido):" }));
  var res = api.el("div", { style: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) repeat(3, 3.6rem)", gap: "0.15rem 0.5rem", alignItems: "end", fontSize: "0.82rem" } });
  root.appendChild(res);

  function cos(a, b) {
    var d = api.math.dot(a, b), na = Math.sqrt(api.math.dot(a, a)), nb = Math.sqrt(api.math.dot(b, b));
    return na && nb ? d / (na * nb) : 0;
  }
  function calc() {
    var yo = M[0], n = PROD.length, i, j, k, comp = yo.reduce(function (a, b) { return a + b; }, 0);
    var perfil = RASGOS.map(function () { return 0; });
    if (comp) for (i = 0; i < n; i++) if (yo[i]) for (k = 0; k < RASGOS.length; k++) perfil[k] += F[i][k] / comp;
    var sim = [0], content = [], collab = [], quienes = [];
    for (j = 1; j < M.length; j++) sim.push(cos(yo, M[j]));
    for (i = 0; i < n; i++) {
      content.push(comp ? cos(perfil, F[i]) : 0);
      var s = 0, q = [];
      for (j = 1; j < M.length; j++) if (M[j][i] && sim[j] > 0) { s += sim[j]; q.push(USERS[j] + " (" + sim[j].toFixed(2) + ")"); }
      collab.push(s); quienes.push(q);
    }
    var libres = []; for (i = 0; i < n; i++) if (!yo[i]) libres.push(i);
    var mx = 0; libres.forEach(function (p) { if (collab[p] > mx) mx = collab[p]; });
    var filas = libres.map(function (p) {
      var cn = mx ? collab[p] / mx : 0;
      return { p: p, c: content[p], k: collab[p], kn: cn, h: alfa * content[p] + (1 - alfa) * cn, q: quienes[p] };
    });
    return { comp: comp, sim: sim, perfil: perfil, filas: filas };
  }
  function bar(v, on) {
    var w = Math.max(0, Math.min(1, v)) * 100;
    return "<div style='font-weight:" + (on ? 600 : 400) + "'>" + v.toFixed(2).replace(".", ",") + "</div><div style='margin-left:auto;height:" + (on ? 7 : 4) + "px;width:" + w + "%;background:" + (on ? "var(--terracota)" : "var(--cobalto)") + ";opacity:" + (on ? 1 : 0.55) + "'></div>";
  }
  function render() {
    var R = calc(), i, j, key = metodo === "content" ? "c" : metodo === "collab" ? "kn" : "h";
    /* matriz */
    tabM.innerHTML = "";
    tabM.appendChild(api.el("div"));
    CORTO.forEach(function (c, i2) { tabM.appendChild(api.el("div", { text: c, title: PROD[i2], style: { fontSize: "0.62rem", textAlign: "center", color: "var(--ink-2)", fontWeight: "500" } })); });
    USERS.forEach(function (u, r) {
      tabM.appendChild(api.el("div", { text: u, style: { fontWeight: r === 0 ? "700" : "400", fontSize: "0.85rem" } }));
      for (j = 0; j < PROD.length; j++) (function (r2, j2) {
        var on = M[r2][j2] === 1;
        var b = api.el("button", { type: "button", "aria-pressed": String(on), "aria-label": USERS[r2] + " ha visto " + PROD[j2] + ": " + (on ? "sí" : "no"), text: on ? "✓" : "·",
          style: { width: "100%", minHeight: "1.9rem", padding: "0", border: "1px solid var(--line)", background: on ? (r2 === 0 ? "var(--marker-wash)" : "var(--cobalto-wash)") : "transparent", color: "var(--ink)", cursor: "pointer", font: "inherit", fontWeight: "600" } });
        b.addEventListener("click", function () { M[r2][j2] = M[r2][j2] ? 0 : 1; render(); });
        tabM.appendChild(b);
      })(r, j);
    });
    /* resultados */
    var filas = R.filas.slice().sort(function (a, b) { return b[key] - a[key]; });
    res.innerHTML = "";
    ["Película", "Content", "Collab.", "Híbrido"].forEach(function (h, k) {
      res.appendChild(api.el("div", { text: h, style: { fontSize: "0.7rem", fontWeight: "600", color: "var(--ink-2)", textAlign: k ? "right" : "left", borderBottom: "1px solid var(--line)", paddingBottom: "0.2rem" } }));
    });
    filas.forEach(function (f) {
      res.appendChild(api.el("div", { text: PROD[f.p], style: { fontFamily: "var(--font-mono)", paddingTop: "0.35rem" } }));
      [[f.c, "content"], [f.kn, "collab"], [f.h, "hibrido"]].forEach(function (c) {
        res.appendChild(api.el("div", { html: bar(c[0], metodo === c[1]), style: { textAlign: "right", fontFamily: "var(--font-mono)", paddingTop: "0.35rem" } }));
      });
    });
    /* explicación */
    var f2 = function (v) { return v.toFixed(2).replace(".", ","); };
    var NOM = { content: "content-based (películas parecidas a las que ya viste)", collab: "collaborative (lo que vio gente con gustos parecidos)", hibrido: "híbrido (" + Math.round(alfa * 100) + " % content-based + " + Math.round((1 - alfa) * 100) + " % collaborative)" };
    var sims = USERS.slice(1).map(function (u, k) { return u + " <b>" + f2(R.sim[k + 1]) + "</b>"; }).join(", ");
    if (!R.comp) {
      out.set("<span class='bad'>⚠ David no ha visto nada: no hay historial.</span> Ningún método sabe qué le gusta: todas las puntuaciones salen 0. Es el <b>arranque en frío</b> (<em>cold start</em>). Un sistema real recomendaría lo más popular: <b>" + popular() + "</b>.");
      return;
    }
    if (!filas.length) { out.set("David ya ha visto todas las películas: no queda nada que recomendar."); return; }
    var top = filas[0], why;
    var cab = "Cuánto se parecen los gustos de David a los de los demás (coseno: 1 = idénticos, 0 = nada en común): " + sims + ".<br>";
    if (!(top[key] > 0)) { out.set(cab + "<span class='bad'>⚠ Con el método " + NOM[metodo] + " ninguna película puntúa: no hay nada que recomendar.</span>"); return; }
    var emp = filas.length > 1 && Math.abs(filas[1][key] - top[key]) < 1e-9;
    var comp2 = RASGOS.filter(function (r, k) { return R.perfil[k] > 0 && F[top.p][k]; }).join(", ");
    if (metodo === "content") why = (emp ? "comparten" : "comparte") + " <b>" + (comp2 || "—") + "</b> con lo que David ya vio";
    else if (metodo === "collab") why = top.q.length ? "la vieron personas con gustos parecidos: <b>" + top.q.join(", ").replace(/\./g, ",") + "</b>" : "—";
    else why = "suma el parecido de la película (" + (comp2 || "ninguno") + ") y la gente parecida que la vio (" + (top.q.join(", ").replace(/\./g, ",") || "nadie") + ")";

    out.set(cab + "Con el método " + NOM[metodo] + ", " + (emp ? "las mejores son <b>" + PROD[top.p] + "</b> y <b>" + PROD[filas[1].p] + "</b>" : "la recomendación es <b>" + PROD[top.p] + "</b>") + " (<b>" + f2(top[key]) + "</b>), porque " + why + "." +
      (emp ? "<br><span class='bad'>⚠ Empate: las dos tienen la misma puntuación y este método no puede decidir cuál va primero.</span>" : ""));
  }
  function popular() {
    var cnt = PROD.map(function (p, i) { return [p, M.reduce(function (a, r) { return a + r[i]; }, 0)]; }).sort(function (a, b) { return b[1] - a[1]; });
    return cnt[0][0] + " (vista " + cnt[0][1] + " veces)";
  }
  render();
});
