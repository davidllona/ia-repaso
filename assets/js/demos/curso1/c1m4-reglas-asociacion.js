/* Experimento: Reglas de asociación: soporte, confianza y lift (10 usuarios y 5 títulos de una plataforma de streaming; datos inventados) */
Lab.register("curso1/c1m4-reglas-asociacion", function (root, api) {
//NOPRELUDE
var ITEMS = ["Toy Story", "Shrek", "Stranger Things", "Breaking Bad", "El juego del calamar"];
var BASK = [["Toy Story", "Shrek", "Stranger Things"], ["Toy Story", "Shrek"], ["Toy Story", "Shrek", "Breaking Bad", "Stranger Things"], ["Stranger Things", "Breaking Bad"], ["Toy Story", "Stranger Things"],
  ["Breaking Bad", "Stranger Things", "El juego del calamar"], ["Toy Story", "Shrek", "El juego del calamar", "Stranger Things"], ["Stranger Things", "Breaking Bad"], ["El juego del calamar", "Breaking Bad", "Stranger Things"], ["Shrek", "Stranger Things"]];
var A = "Toy Story", B = "Shrek";
var ui = api.controls(root);
var sa = ui.select({ label: "1 · Si un usuario ve… (A)", options: ITEMS.map(function (x) { return [x, x]; }), value: A, onChange: function (v) { A = v; update(); } });
var sb = ui.select({ label: "2 · …¿ve también? (B)", options: ITEMS.map(function (x) { return [x, x]; }), value: B, onChange: function (v) { B = v; update(); } });
var wrap = api.el("div", { style: { overflowX: "auto" } }), tbl = api.el("table", { class: "lab-table" }), thead = api.el("thead"), tbody = api.el("tbody");
var hr = api.el("tr"); hr.appendChild(api.el("th", { text: "Nº" })); var SHORT = { "Toy Story": "Toy Story", "Shrek": "Shrek", "Stranger Things": "S. Things", "Breaking Bad": "B. Bad", "El juego del calamar": "Calamar" };
var narrow = (root.clientWidth || window.innerWidth) < 480;
ITEMS.forEach(function (it) { var th = api.el("th", { text: narrow ? SHORT[it] : it, title: it }); th.style.textAlign = "center"; th.style.whiteSpace = "normal"; th.style.setProperty("font-size", narrow ? "0.6rem" : "0.62rem", "important"); th.style.setProperty("padding", "0.3rem 0.12rem", "important"); th.style.letterSpacing = "0"; hr.appendChild(th); }); thead.appendChild(hr);
var out = api.readout(root);
tbl.style.width = "100%"; tbl.appendChild(thead); tbl.appendChild(tbody); wrap.appendChild(tbl); root.appendChild(wrap);
function has(b, it) { return b.indexOf(it) >= 0; }
function update() {
  var C = api.colors(), nA = 0, nB = 0, nAB = 0, N = BASK.length;
  tbody.innerHTML = "";
  BASK.forEach(function (b, i) {
    var a = has(b, A), bb = has(b, B), both = a && bb && A !== B;
    if (a) nA++; if (bb) nB++; if (both) nAB++;
    var tr = api.el("tr"); tr.style.background = both ? C.olivaWash : a ? C.cobaltoWash : bb ? C.terracotaWash : "transparent";
    var tn = api.el("td", { text: "#" + (i + 1) }); tn.style.setProperty("padding", "0.35rem 0.3rem", "important"); tr.appendChild(tn);
    ITEMS.forEach(function (it) { var td = api.el("td", { text: has(b, it) ? "●" : "·" }); td.style.textAlign = "center"; td.style.setProperty("padding", "0.35rem 0.12rem", "important"); if (it === A || it === B) td.style.fontWeight = "700"; tr.appendChild(td); });
    tbody.appendChild(tr);
  });
  if (A === B) { out.set("Elige dos títulos distintos: una regla relaciona A con otro título B."); return; }
  var c = function (v) { return v.toFixed(2).replace(".", ","); };
  var sA = nA / N, sB = nB / N, sAB = nAB / N, conf = nA ? nAB / nA : 0, lift = sB ? conf / sB : 0;
  var msg = lift > 1.05 ? "<span class='good'>✓ Lift mayor que 1: quien ve " + A + " ve " + B + " <b>más</b> que un usuario cualquiera. La regla aporta algo.</span>" :
    lift < 0.95 ? "<span class='bad'>⚠ Lift menor que 1: quien ve " + A + " ve " + B + " <b>menos</b> que un usuario cualquiera. Aunque la confianza parezca alta, recomendarlo por esta regla no tiene sentido.</span>" :
      "<span class='bad'>⚠ Lift casi 1: ver " + A + " no cambia nada. Las dos cosas van por libre.</span>";
  out.set("Regla: <b>quien ve " + A + " ⇒ ve " + B + "</b>.<br>" +
    "· <b>Soporte</b>: vieron las dos <b>" + nAB + " de " + N + "</b> usuarios = <b>" + c(sAB) + "</b> (filas verdes).<br>" +
    "· <b>Confianza</b>: de los " + nA + " que vieron " + A + ", vieron " + B + " <b>" + nAB + "</b> = <b>" + c(conf) + "</b> (verdes entre verdes + azules).<br>" +
    "· <b>Lo normal</b>: " + B + " la ve <b>" + nB + " de " + N + "</b> = " + c(sB) + ", vea lo que vea.<br>" +
    "· <b>Lift</b> = confianza ÷ lo normal = " + c(conf) + " ÷ " + c(sB) + " = <b>" + c(lift) + "</b><br>" + msg);
}
update();

});
