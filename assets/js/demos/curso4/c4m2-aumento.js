/* Experimento: aumento de datos aleatorio. Un dígito 8x8 guardado NO cambia; cada vez que se pide (cada época) se le aplica
   un volteo, un giro y un desplazamiento sorteados. Calcula de verdad con interpolación bilineal. */
Lab.register("curso4/c4m2-aumento", function (root, api) {
  var D = api.d, M = api.math;
  var DIG = {
    "3": [[0,0,7,15,13,1,0,0],[0,8,13,6,15,4,0,0],[0,2,1,13,13,0,0,0],[0,0,2,15,11,1,0,0],[0,0,0,1,12,12,1,0],[0,0,0,0,1,10,8,0],[0,0,8,4,5,14,9,0],[0,0,7,13,13,9,0,0]],
    "7": [[0,0,7,8,13,16,15,1],[0,0,7,7,4,11,12,0],[0,0,0,0,8,13,1,0],[0,4,8,8,15,15,6,0],[0,2,11,15,15,4,0,0],[0,0,0,16,5,0,0,0],[0,0,9,15,1,0,0,0],[0,0,13,5,0,0,0,0]],
    "9": [[0,0,11,12,0,0,0,0],[0,2,16,16,16,13,0,0],[0,3,16,12,10,14,0,0],[0,1,16,1,12,15,0,0],[0,0,13,16,9,15,2,0],[0,0,0,3,0,9,11,0],[0,0,0,0,9,15,4,0],[0,0,9,12,13,3,0,0]]
  };
  var S = { dig: "7", p: 0.5, rot: 15, pad: 1, seed: 1, list: [], epochs: 0 };

  function sample(img, R, p, rot, pad) {
    var flip = R.next() < p, ang = rot ? R.range(-rot, rot) : 0, dx = pad ? R.int(-pad, pad) : 0, dy = pad ? R.int(-pad, pad) : 0;
    var out = [], r, c, cs = Math.cos(ang * Math.PI / 180), sn = Math.sin(ang * Math.PI / 180), cx = 3.5, cy = 3.5;
    for (r = 0; r < 8; r++) { var row = []; for (c = 0; c < 8; c++) {
      var x = c - dx, y = r - dy;
      var xr = cs * (x - cx) + sn * (y - cy) + cx, yr = -sn * (x - cx) + cs * (y - cy) + cy;
      if (flip) xr = 7 - xr;
      row.push(bil(img, xr, yr));
    } out.push(row); }
    return { px: out, flip: flip, ang: ang, dx: dx, dy: dy };
  }
  function bil(img, x, y) {
    if (x < -0.5 || y < -0.5 || x > 7.5 || y > 7.5) return 0;
    var x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
    function g(yy, xx) { return (yy < 0 || xx < 0 || yy > 7 || xx > 7) ? 0 : img[yy][xx]; }
    return (g(y0, x0) * (1 - tx) + g(y0, x0 + 1) * tx) * (1 - ty) + (g(y0 + 1, x0) * (1 - tx) + g(y0 + 1, x0 + 1) * tx) * ty;
  }
  var ui = api.controls(root);
  var R = api.rng(S.seed);
  ui.select({ label: "Imagen guardada (un dígito de 8×8)", options: [["3", "un 3"], ["7", "un 7"], ["9", "un 9"]], value: S.dig, onChange: function (v) { S.dig = v; reset(); } });
  ui.button("Otra época (pedir ds[0] otra vez)", function () { add(1); }, "primary");
  ui.button("Cinco épocas", function () { add(5); });
  ui.slider({ label: "1 · Probabilidad de voltear en espejo (RandomHorizontalFlip p)", min: 0, max: 1, step: 0.05, value: S.p, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.p = v; reset(); } });
  ui.slider({ label: "2 · Giro máximo (RandomRotation, ± grados)", min: 0, max: 45, step: 1, value: S.rot, onInput: function (v) { S.rot = v; reset(); } });
  ui.slider({ label: "3 · Desplazamiento máximo (píxeles)", min: 0, max: 2, step: 1, value: S.pad, onInput: function (v) { S.pad = v; reset(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.8, minH: 170, maxH: 220, label: "La imagen guardada y la versión que recibe el modelo en cada época" });

  function reset() { R = api.rng(S.seed); S.list = []; S.epochs = 0; add(6); }
  function add(n) {
    for (var k = 0; k < n; k++) { S.list.push(sample(DIG[S.dig], R, S.p, S.rot, S.pad)); S.epochs++; }
    if (S.list.length > 12) S.list = S.list.slice(S.list.length - 12);
    update();
  }
  function paint(ctx, px, x0, y0, size, C, mx) {
    var cell = size / 8, r, c;
    for (r = 0; r < 8; r++) for (c = 0; c < 8; c++) { ctx.fillStyle = C.ink; ctx.globalAlpha = M.clamp(px[r][c] / mx, 0, 1); ctx.fillRect(x0 + c * cell, y0 + r * cell, cell + 0.5, cell + 0.5); }
    ctx.globalAlpha = 1; D.rect(ctx, x0, y0, size, size, null, C.line, 1);
  }
  function draw(ctx, w, h, C) {
    var n = S.list.length, cols = Math.min(Math.max(n, 1), w < 520 ? 6 : 12), rows = Math.ceil(n / cols) || 1, gap = 6, lab = 15;
    var ow = Math.min(h * 0.5, w * 0.2), bw = (w - ow - 24 - gap * cols) / cols;
    var sz = Math.min(bw, (h - 24 - (gap + lab) * rows) / rows);
    D.text(ctx, "guardada", 10 + ow / 2, 13, { size: 11, color: C.ink2, align: "center", weight: 600 });
    paint(ctx, DIG[S.dig], 10, 20, ow, C, 16);
    D.line(ctx, 10 + ow + 7, 20, 10 + ow + 7, h - 6, C.line, 1);
    D.text(ctx, "lo que recibe el modelo, época a época →", 10 + ow + 14, 13, { size: 11, color: C.ink2, weight: 600 });
    S.list.forEach(function (it, k) {
      var cc = k % cols, rr = Math.floor(k / cols), x = 10 + ow + 14 + cc * (sz + gap), y = 20 + rr * (sz + gap + lab);
      paint(ctx, it.px, x, y, sz, C, 16);
      D.text(ctx, "ép. " + (S.epochs - n + k + 1), x + sz / 2, y + sz + 12, { size: 11, color: C.muted, align: "center" });
    });
  }
  view.draw(draw);

  function mov(dx, dy) {
    var p = [];
    if (dx) p.push(Math.abs(dx) + " px a la " + (dx > 0 ? "derecha" : "izquierda"));
    if (dy) p.push(Math.abs(dy) + " px hacia " + (dy > 0 ? "abajo" : "arriba"));
    return p.length ? p.join(" y ") : "sin mover";
  }
  function update() {
    var it = S.list[S.list.length - 1];
    var flips = S.list.filter(function (q) { return q.flip; }).length;
    var nada = S.p === 0 && S.rot === 0 && S.pad === 0;
    out.set("Llevas <b>" + S.epochs + "</b> épocas. En la última, el sorteo dio: " +
      "volteada <b>" + (it.flip ? "sí" : "no") + "</b>, girada <b>" + it.ang.toFixed(1).replace(".", ",").replace("-", "−") + "°</b>, " + "<b>" + mov(it.dx, it.dy) + "</b>." +
      "<br>De las " + S.list.length + " que ves, <b>" + flips + "</b> salieron volteadas." +
      "<br>" + (nada ? "<span class='bad'>⚠ Sin ninguna transformación aleatoria, todas las épocas reciben exactamente la misma imagen: ya no hay aumento.</span>"
                     : "<span class='good'>✓ La imagen guardada (izquierda) no ha cambiado: la variación se sortea de nuevo cada vez que se pide <code>ds[0]</code>.</span>"));
    view.redraw();
  }
  reset();
});
