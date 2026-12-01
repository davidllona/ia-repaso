/* Experimento: la matriz de confusión. Tú cambias las decisiones del modelo y ves qué casilla cambia y qué TIPO de error cometes. */
Lab.register("curso1/c1m1-confusion", function (root, api) {
  var CORREOS = ["Gana un iPhone gratis", "Herencia millonaria", "Tu cuenta está bloqueada", "Pastillas milagro", "Último día: premio", "Reunión a las 10", "Factura de la luz", "Tu pedido ha salido", "Entrega de la tesis", "Acta del equipo", "Fotos de las vacaciones", "Cita del dentista", "Informe trimestral", "Cumple de Marta", "Billete de tren", "Contrato firmado"];
  var PELIS = ["Titanic", "Matrix", "Toy Story", "El Rey León", "Shrek", "Los Vengadores", "Harry Potter", "Frozen", "Avatar", "Joker", "Up", "Coco", "Gladiator", "Jurassic Park", "Cars", "Buscando a Nemo"];
  var N = CORREOS.length, dominio = "spam";
  var orden = api.rng(9).shuffle(CORREOS.map(function (c, i) { return i; }));
  var real = orden.map(function (i) { return i < 5; });           /* los 5 primeros textos son spam */
  var txt = orden.map(function (i) { return CORREOS[i]; });
  var pred = [];
  var D = {
    spam: { pos: "Spam", neg: "No spam", item: function (i) { return txt[i]; }, fp: "correo bueno mandado a la carpeta de spam: lo pierdes", fn: "spam que cuela en tu bandeja: molesta, pero no es grave" },
    estrenos: { pos: "Te interesa", neg: "No te interesa", item: function (i) { return PELIS[orden[i]]; }, fp: "aviso de una película que no te interesa: una notificación de más", fn: "película que esperabas y no te avisan: te la pierdes (el error grave)" }
  };

  function preset(kind) {
    var i, sp = 0, no = 0;
    for (i = 0; i < N; i++) {
      if (kind === "perfecto") pred[i] = real[i];
      else if (kind === "todo") pred[i] = true;
      else if (kind === "nada") pred[i] = false;
      else { /* modelo de ejemplo: acierta 3 de 5 spam y falla 1 de 11 normales */
        if (real[i]) { pred[i] = sp < 3; sp++; } else { pred[i] = no === 4; no++; }
      }
    }
  }
  preset("ejemplo");

  var ui = api.controls(root);
  ui.segmented({ label: "4 · ¿Dónde se usa el modelo?", options: [["spam", "Filtro de spam"], ["estrenos", "Aviso de estrenos"]], value: dominio, onChange: function (v) { dominio = v; render(); } });
  ui.button("Modelo de ejemplo", function () { preset("ejemplo"); render(); });
  ui.button("2 · Modelo perfecto", function () { preset("perfecto"); render(); });
  ui.button("3 · Todo es positivo", function () { preset("todo"); render(); });
  ui.button("3 · Nada es positivo", function () { preset("nada"); render(); });

  var mat = api.el("div", { style: { display: "grid", gridTemplateColumns: "minmax(4.5rem,auto) 1fr 1fr", gap: "0.3rem", alignItems: "stretch", fontSize: "0.82rem" } });
  root.appendChild(mat);
  var out = api.readout(root);
  root.appendChild(api.el("p", { style: { margin: "0", fontSize: "0.85rem", color: "var(--ink)", lineHeight: "1.45" }, html: "<b>1 · Haz clic en un caso</b> para cambiar lo que dice el modelo. Borde verde = acierta; borde naranja = se equivoca." }));
  var grid = api.el("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(8.5rem,1fr))", gap: "0.4rem" } });
  root.appendChild(grid);

  function cell(kind, titulo, n) {
    var good = kind === "TP" || kind === "TN";
    return api.el("div", { style: { padding: "0.4rem 0.5rem", textAlign: "center", background: good ? "var(--oliva-wash)" : "var(--terracota-wash)", border: "1.5px solid " + (good ? "var(--oliva)" : "var(--terracota)") } },
      api.el("div", { text: String(n), style: { fontSize: "1.5rem", fontFamily: "var(--font-serif)", fontWeight: "600", lineHeight: "1.1" } }),
      api.el("div", { text: kind + " · " + titulo, style: { fontSize: "0.68rem", color: "var(--ink-2)" } }));
  }
  function render() {
    var d = D[dominio], tp = 0, tn = 0, fp = 0, fn = 0, i;
    grid.innerHTML = "";
    for (i = 0; i < N; i++) (function (k) {
      var r = real[k], p = pred[k], ok = r === p, code = r && p ? "TP" : !r && !p ? "TN" : !r && p ? "FP" : "FN";
      if (code === "TP") tp++; else if (code === "TN") tn++; else if (code === "FP") fp++; else fn++;
      var b = api.el("button", { type: "button", "aria-label": d.item(k) + ": real " + (r ? d.pos : d.neg) + ", el modelo dice " + (p ? d.pos : d.neg) + " (" + code + "). Clic para cambiar.",
        style: { textAlign: "left", padding: "0.35rem 0.5rem", background: ok ? "var(--surface)" : "var(--terracota-wash)", color: "var(--ink)", border: "2.5px solid " + (ok ? "var(--oliva)" : "var(--terracota)"), cursor: "pointer", font: "inherit", lineHeight: "1.3", minWidth: "0" } },
        api.el("div", { text: d.item(k), style: { fontSize: "0.78rem", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }),
        api.el("div", { html: "Real: <b>" + (r ? d.pos : d.neg) + "</b>", style: { fontSize: "0.68rem", color: "var(--ink-2)" } }),
        api.el("div", { html: "Modelo: <b>" + (p ? d.pos : d.neg) + "</b> <span style='font-family:var(--font-mono);font-size:0.62rem'>" + code + "</span>", style: { fontSize: "0.68rem", color: "var(--ink-2)" } }));
      b.addEventListener("click", function () { pred[k] = !pred[k]; render(); });
      grid.appendChild(b);
    })(i);
    mat.innerHTML = "";
    mat.appendChild(api.el("div")); mat.appendChild(api.el("div", { text: "Predice: " + d.pos, style: { textAlign: "center", fontWeight: "600", fontSize: "0.75rem" } })); mat.appendChild(api.el("div", { text: "Predice: " + d.neg, style: { textAlign: "center", fontWeight: "600", fontSize: "0.75rem" } }));
    mat.appendChild(api.el("div", { text: "Real: " + d.pos, style: { fontWeight: "600", fontSize: "0.75rem", alignSelf: "center" } })); mat.appendChild(cell("TP", "acierto", tp)); mat.appendChild(cell("FN", "se escapó", fn));
    mat.appendChild(api.el("div", { text: "Real: " + d.neg, style: { fontWeight: "600", fontSize: "0.75rem", alignSelf: "center" } })); mat.appendChild(cell("FP", "falsa alarma", fp)); mat.appendChild(cell("TN", "acierto", tn));
    var acc = (tp + tn) / N, rec = tp + fn ? tp / (tp + fn) : 0, prec = tp + fp ? tp / (tp + fp) : 0, P = tp + fn;
    var t = "Acierta en <b>" + (tp + tn) + " de " + N + "</b> casos: accuracy <b>" + (acc * 100).toFixed(0) + " %</b>.<br>" +
      "De los <b>" + P + "</b> que de verdad son «" + d.pos + "», detecta <b>" + tp + "</b> (recall " + (P ? (rec * 100).toFixed(0) + " %" : "—") + "). " +
      "De los <b>" + (tp + fp) + "</b> que marca como «" + d.pos + "», aciertan <b>" + tp + "</b> (precision " + (tp + fp ? (prec * 100).toFixed(0) + " %" : "—") + ").<br>";
    t += fp ? "<span class='bad'>⚠ " + fp + " falsa" + (fp > 1 ? "s alarmas" : " alarma") + " (FP): " + d.fp + ".</span><br>" : "<span class='good'>✓ 0 falsas alarmas (FP).</span><br>";
    t += fn ? "<span class='bad'>⚠ " + fn + " se " + (fn > 1 ? "escapan" : "escapa") + " (FN): " + d.fn + ".</span>" : "<span class='good'>✓ No se escapa ninguno (0 FN).</span>";
    if (tp === 0 && tn > 0 && fn > 0) t += "<br><b>Trampa:</b> sin detectar ni uno, el accuracy sigue siendo " + (acc * 100).toFixed(0) + " %, porque hay pocos positivos.";
    out.set(t);
  }
  render();
});
