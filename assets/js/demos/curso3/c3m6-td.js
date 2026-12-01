/* Experimento: la corrección de Q-learning (regla TD). Q(s,a) ← Q(s,a) + α·(objetivo − Q(s,a)),
   con objetivo = r + γ·máx Q(s′,·) (o solo r si s′ es final). Cada pulsación aplica una corrección
   y el punto nuevo se desliza hacia el objetivo; la gráfica guarda el historial de valores. */
Lab.register("curso3/c3m6-td", function (root, api) {
  var D = api.d;
  var G = 0.9;
  var S = { alpha: 0.1, r: 0, maxq: 0.9, fin: false, hist: [0.4], anim: null };
  function f(v, k) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(k === undefined ? 3 : k).replace(".", ","); }
  function objetivo() { return S.fin ? S.r : S.r + G * S.maxq; }

  var ui = api.controls(root);
  ui.button("Aplicar una corrección", function () { paso(); }, "primary");
  ui.button("Diez correcciones", function () { var k = 0; (function una() { if (k++ < 10 && paso(una)) {} })(); });
  ui.button("Volver a Q = 0,40", function () { reiniciar(); });
  ui.toggle({ label: "s′ es el final (sin futuro)", value: false, onChange: function (v) { S.fin = v; reiniciar(); } });
  ui.slider({ label: "1 · Tasa de aprendizaje α (qué parte del error corrige)", min: 0.05, max: 1, step: 0.05, value: S.alpha, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.alpha = v; reiniciar(); } });
  ui.slider({ label: "Premio r de este paso", min: -1, max: 1, step: 0.1, value: S.r, fmt: function (v) { return f(v, 1); }, onInput: function (v) { S.r = v; reiniciar(); } });
  ui.slider({ label: "Lo mejor de después, máx Q(s′,·)", min: -1, max: 1, step: 0.1, value: S.maxq, fmt: function (v) { return f(v, 1); }, onInput: function (v) { S.maxq = v; reiniciar(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.7, minH: 240, maxH: 340, label: "Valor de Q(s,a) tras cada corrección: los puntos se acercan a la línea del objetivo una fracción α del camino cada vez" });
  var p = api.plot(view, { xr: [0, 12], yr: [-2, 2], xticks: 6, yticks: 4, xlabel: "nº de correcciones", ylabel: "Q(s,a)", pad: { l: 46, r: 12, t: 14, b: 40 },
    xfmt: function (v) { return Math.round(v); }, yfmt: function (v) { return String(Math.round(v * 10) / 10).replace(".", ",").replace("-", "−"); } });

  var loop = null;
  function reiniciar() { if (loop) loop.stop(); S.anim = null; S.hist = [0.4]; update(); }
  function paso(siguiente) {
    if (S.anim) { S.hist.push(S.anim.a); S.anim = null; }
    if (S.hist.length > 12) { update(); return false; }
    var q = S.hist[S.hist.length - 1], nuevo = q + S.alpha * (objetivo() - q);
    if (api.reduceMotion) { S.hist.push(nuevo); update(); if (siguiente) siguiente(); return true; }
    S.anim = { de: q, a: nuevo, t: 0 };
    if (loop) loop.stop();
    loop = api.loop(function (dt) {
      S.anim.t += dt / 0.45;
      if (S.anim.t >= 1) { S.hist.push(S.anim.a); S.anim = null; update(); if (siguiente) setTimeout(siguiente, 60); return false; }
      view.redraw();
    });
    loop.start();
    return true;
  }

  function draw(ctx, w, h, C) {
    p.axes(ctx);
    var b = p.box, y = objetivo(), estrecho = w < 420;
    ctx.save(); p.clip(ctx);
    D.line(ctx, b.x, p.y(y), b.x + b.w, p.y(y), C.terracota, 2.2, [7, 5]);
    var pts = S.hist.map(function (v, i) { return [p.x(i), p.y(v)]; });
    D.path(ctx, pts, C.cobalto, 1.6);
    pts.forEach(function (q, i) { D.circle(ctx, q[0], q[1], i === pts.length - 1 && !S.anim ? 6 : 4.5, C.cobalto, C.paper, 1.5); });
    if (S.anim) {
      var i = S.hist.length, e = S.anim.t < 0.5 ? 2 * S.anim.t * S.anim.t : 1 - Math.pow(-2 * S.anim.t + 2, 2) / 2;
      var x0 = p.x(i - 1), y0 = p.y(S.anim.de), x1 = p.x(i), y1 = p.y(S.anim.a);
      D.line(ctx, x0, y0, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, C.cobalto, 1.6, [3, 3]);
      D.circle(ctx, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, 6, C.cobalto, C.paper, 1.5);
    }
    ctx.restore();
    var last = S.hist[S.hist.length - 1];
    var ty = p.y(y) + (p.y(y) < b.y + 22 ? 18 : -8);
    D.text(ctx, "objetivo " + f(y), b.x + b.w - 4, ty, { align: "right", size: 12, color: C.terracotaInk, weight: 600, mono: true });
    if (!S.anim) {
      var lx = p.x(S.hist.length - 1), ly = p.y(last);
      var abajo = Math.abs(ly - p.y(y)) < 22 ? (ly > p.y(y) ? 20 : -12) : -12;
      var etiqueta = estrecho ? f(last) : "Q = " + f(last);
      D.text(ctx, etiqueta, Math.min(lx + 8, b.x + b.w - 60), ly + abajo, { align: "left", size: 12, color: C.cobaltoInk, weight: 600, mono: true });
    }
  }
  function update() {
    var q = S.hist[S.hist.length - 1], prev = S.hist.length > 1 ? S.hist[S.hist.length - 2] : null, y = objetivo();
    var linea = S.fin ? "Como s′ es el final, no hay futuro: el objetivo (lo que debería valer Q según esta experiencia) es solo el premio, <b>" + f(y) + "</b>."
      : "El objetivo (lo que debería valer Q según esta experiencia) es premio + 0,9 × lo mejor de después = " + f(S.r, 1) + " + 0,9 · " + f(S.maxq, 1) + " = <b>" + f(y) + "</b>.";
    var txt = linea + "<br>";
    if (prev === null) txt += "Ahora Q vale <b>" + f(q) + "</b>. La distancia al objetivo (el error TD) es " + f(y - q) + ". Pulsa <b>Aplicar una corrección</b>.";
    else {
      txt += "Corrección " + (S.hist.length - 1) + ": Q pasa de " + f(prev) + " a <b>" + f(q) + "</b>: recorre la fracción α = " + f(S.alpha, 2) + " de la distancia que había (" + f(y - prev) + "). Distancia que queda: <b>" + f(y - q) + "</b>.";
      if (Math.abs(y - q) < 0.0005) txt += " <span class='good'>✓ Ha llegado al objetivo.</span>";
      if (S.hist.length > 12) txt += "<br><span class='bad'>La gráfica está llena: pulsa «Volver a Q = 0,40» para seguir.</span>";
    }
    out.set(txt);
    view.redraw();
  }
  view.draw(draw); update();
  return { destroy: function () { if (loop) loop.stop(); } };
});
