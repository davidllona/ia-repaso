/* Experimento: ciclo de vida de una capa personalizada. __init__ no conoce la entrada; build(input_shape) crea los pesos
   la primera vez que se llama a la capa; las llamadas siguientes reutilizan esos pesos (y fallan si las formas no encajan). */
Lab.register("curso3/c3m1-ciclo-capa", function (root, api) {
  var D = api.d;
  var S = { u: 3, n1: 2, n2: 5, bt: 4, bt2: 7, ph: 0 };
  var ui = api.controls(root);
  ui.button("◀ Atrás", function () { if (S.ph > 0) S.ph--; update(); });
  ui.button("Paso ▶", function () { if (S.ph < 3) S.ph++; update(); }, "primary");
  ui.button("Volver al paso 0", function () { S.ph = 0; update(); }, "warm");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.4, minH: 210, maxH: 280, label: "Tensor de entrada, pesos de la capa y tensor de salida, con sus formas" });
  var ui2 = api.controls(root);
  ui2.slider({ label: "Unidades de la capa (lo que pides en __init__)", min: 1, max: 6, step: 1, value: S.u, onInput: function (v) { S.u = v; update(); } });
  ui2.slider({ label: "Notas por usuario en la 1.ª llamada", min: 1, max: 6, step: 1, value: S.n1, onInput: function (v) { S.n1 = v; update(); } });
  ui2.slider({ label: "Notas por usuario en la 2.ª llamada", min: 1, max: 6, step: 1, value: S.n2, onInput: function (v) { S.n2 = v; update(); } });

  var CALL = ["capa = CapaDensa(%u)", "y = capa(x)        # x: (%b, %n1)", "y = capa(x2)       # x2: (%b, %n2)", "y = capa(x3)       # x3: (%b2, %n1)"];
  function fill(t) { return t.replace("%u", S.u).replace("%b2", S.bt2).replace("%b", S.bt).replace("%n1", S.n1).replace("%n2", S.n2); }
  function shp(a) { return "(" + a.join(", ") + ")"; }
  function box(ctx, x, y, w, h, fill, bd, lines, C) {
    D.rect(ctx, x, y, w, h, fill, bd, 2);
    lines.forEach(function (l, i) { D.text(ctx, l[0], x + w / 2, y + 18 + i * 16, { align: "center", size: l[1] || 11, mono: true, weight: l[2] ? 700 : 400, color: l[3] || C.ink }); });
  }
  function draw(ctx, w, h, C) {
    var ph = S.ph, built = ph >= 1, err = ph === 2 && S.n2 !== S.n1, bw = Math.max(72, Math.min(130, w * 0.24)), bh = 82, y = h / 2 - bh / 2 - 6, gap = (w - 3 * bw) / 4;
    var x1 = gap, x2 = 2 * gap + bw, x3 = 3 * gap + 2 * bw;
    var nin = ph === 2 ? S.n2 : S.n1, bt = ph === 3 ? S.bt2 : S.bt;
    if (ph === 0) {
      D.text(ctx, "Aún no hay datos: __init__ solo guarda", w / 2, y + 10, { align: "center", size: 12, color: C.ink2 });
      D.text(ctx, "unidades = " + S.u + ". La forma de la entrada es desconocida.", w / 2, y + 28, { align: "center", size: 12, color: C.ink2 });
      box(ctx, w / 2 - bw / 2 - 10, y + 44, bw + 20, 60, C.cobaltoWash, C.ink, [["CapaDensa", 12, true], ["built = False", 11], ["pesos: []", 11]], C);
      return;
    }
    box(ctx, x1, y, bw, bh, C.paper, C.ink, [["x" + (ph === 2 ? "2" : ph === 3 ? "3" : ""), 12, true], [shp([bt, nin]), 11], [bw >= 118 ? "usuarios × notas" : "", 11, false, C.muted]], C);
    box(ctx, x2, y, bw, bh + 18, built ? C.cobaltoWash : C.surface, err ? "#E5484D" : C.ink, [["CapaDensa", 12, true], [bw >= 100 ? "built = True" : "built=True", 11], ["W " + shp([S.n1, S.u]), 11, true], ["b " + shp([S.u]), 11, true]], C);
    box(ctx, x3, y, bw, bh, err ? "rgba(229,72,77,.16)" : C.olivaWash, err ? "#E5484D" : C.ink, err ? [["ERROR", 12, true, "#E5484D"], ["llegan " + nin, 11], ["W espera " + S.n1, 11]] : [["y", 12, true], [shp([bt, S.u]), 11], [bw >= 118 ? "usuarios × unidades" : "", 11, false, C.muted]], C);
    D.arrow(ctx, x1 + bw, y + bh / 2, x2 - 2, y + bh / 2, C.ink, 2);
    D.arrow(ctx, x2 + bw, y + bh / 2, x3 - 2, y + bh / 2, err ? "#E5484D" : C.ink, 2);
    D.text(ctx, "ENTRADA", x1 + bw / 2, y - 8, { align: "center", size: 11, weight: 700, color: C.muted });
    D.text(ctx, "LA CAPA", x2 + bw / 2, y - 8, { align: "center", size: 11, weight: 700, color: C.cobaltoInk });
    D.text(ctx, "SALIDA", x3 + bw / 2, y - 8, { align: "center", size: 11, weight: 700, color: err ? "#E5484D" : C.olivaInk });
    D.text(ctx, "y = x·W + b", (x2 + x3 + bw) / 2 - bw / 2 + 0, y + bh + 36, { align: "center", size: 11.5, mono: true, color: C.ink2, weight: 600 });
  }
  function update() {
    var ph = S.ph, s = "<b>Paso " + ph + " de 3</b> · <code>" + fill(CALL[ph]).replace(/\s{2,}/g, "  ") + "</code><br>";
    if (ph === 0) s += "Se crea la capa: Keras ejecuta <code>__init__</code> y solo apunta que quieres <b>" + S.u + "</b> unidades. Aún <b>no tiene pesos</b>, porque no sabe cuántas notas traerá cada usuario.";
    if (ph === 1) s += "Primera llamada: llegan " + S.bt + " usuarios con <b>" + S.n1 + "</b> notas cada uno. Como es la primera vez, Keras ejecuta <code>build</code>: mira ese " + S.n1 + " y crea <b>W " + shp([S.n1, S.u]) + "</b> y <b>b " + shp([S.u]) + "</b> = " + (S.n1 * S.u + S.u) + " parámetros. Luego calcula y = x·W + b → " + shp([S.bt, S.u]) + ".";
    if (ph === 2) {
      s += "Segunda llamada: llegan usuarios con <b>" + S.n2 + "</b> notas. <code>build</code> <b>no</b> se vuelve a ejecutar: se reutiliza la W de " + S.n1 + " filas. ";
      s += S.n2 === S.n1 ? "<span class='good'>✓ Las notas coinciden (" + S.n1 + "), así que funciona.</span>" : "<span class='bad'>⚠ Error: x2 tiene " + S.n2 + " columnas y W " + S.n1 + " filas, y no se pueden multiplicar (<code>Matrix size-incompatible: In[0]: [" + S.bt + "," + S.n2 + "], In[1]: [" + S.n1 + "," + S.u + "]</code>).</span>";
    }
    if (ph === 3) s += "Tercera llamada: ahora llegan <b>" + S.bt2 + "</b> usuarios en vez de " + S.bt + ", con " + S.n1 + " notas. <span class='good'>✓ Funciona: W no depende de cuántos usuarios lleguen, solo de cuántas notas trae cada uno.</span> Salida " + shp([S.bt2, S.u]) + "; la capa sigue con " + (S.n1 * S.u + S.u) + " parámetros.";
    out.set(s); view.redraw();
  }
  view.draw(draw); update();
});
