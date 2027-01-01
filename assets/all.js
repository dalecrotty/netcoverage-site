/* Net Coverage: the all-players page. The player dashboard's filters with no player chosen, plus tour and round.
   Definitions are the build's (netcov/apage.py); netcov/check_all.py compares the two. Filters are kept in the page link. */
(function () {
  var el = document.getElementById("ad"); if (!el) return;
  var A = JSON.parse(el.textContent), h = document.documentElement, fx = window.NC.fx, $ = function (id) { return document.getElementById(id); }, DASH = "\u2013";
  var IDS = ["per", "sf", "lv", "cat", "rd", "fav", "res", "pmin", "pmax", "omin", "omax", "d", "t", "b"], fe = {}, tour = $("a-tour"), D = {}, autoOff = false, fmt = 3, names = {}, slugs = {}, want = 0;
  IDS.forEach(function (k) { fe[k] = $("a-" + k); });
  var qs = {}; location.search.replace(/^\?/, "").split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) { try { qs[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); } catch (e) {} } });
  var TN = { ATP: "ATP matches", WTA: "WTA matches", CH: "Challenger matches", W125: "WTA 125 matches", all: "Matches, all tours" };
  var FLIP = { F: "U", U: "F", E: "E", "": "" };

  /* one row a match on file -> both players' sides */
  function unpack(d) {
    var out = [];
    d.m.forEach(function (r, i) {
      var sf = d.sf[r[1]], lg = d.lg[r[2]], rd = d.rd[r[3]], base = { id: 0, day: r[0], sf: sf, lg: lg, rd: rd, t: d.t[r[4]], ret: r[10], tot: r[14], totE: r[15], tg: r[16], bo: r[22] ? 5 : 3, main: rd.indexOf("Q-") !== 0 && lg !== "United Cup" };
      base.sg = sf.indexOf("Hard (i)") === 0 ? "Indoor hard" : sf.indexOf("Hard") === 0 ? "Hard" : sf.indexOf("Clay") === 0 ? "Clay" : sf.indexOf("Grass") === 0 ? "Grass" : sf || "Unknown";
      base.tr = r[14] === null ? "" : r[10] ? (r[16] > r[14] ? "O" : "V") : r[16] > r[14] ? "O" : r[16] < r[14] ? "U" : "P";
      var o = r[23] || [r[11] === null ? null : -r[11], FLIP[r[21]]];
      var a = Object.create(base), b = Object.create(base);
      a.m = b.m = base; a.opp = d.p[r[6]]; b.opp = d.p[r[5]]; a.rk = r[7]; a.ork = r[8]; b.rk = r[8]; b.ork = r[7]; a.won = r[9]; b.won = r[9] ? 0 : 1;
      a.hc = r[11]; b.hc = o[0]; a.hcE = b.hcE = r[12]; a.fav = r[21]; b.fav = o[1];
      a.hr = res(a.hc, r[13], r[10]); b.hr = res(b.hc, -r[13], r[10]);
      a.sw = r[17]; a.st = r[18]; a.rw = r[19]; a.rt = r[20]; b.sw = r[20] - r[19]; b.st = r[20]; b.rw = r[18] - r[17]; b.rt = r[18];
      out.push(a, b);
    });
    return out;
  }
  function res(hc, g, ret) { return hc === null ? "" : ret ? "V" : g + hc > 0 ? "C" : g + hc < 0 ? "N" : "P"; }
  function bucket(r) { return !r ? "" : r <= 10 ? "1\u201310" : r <= 30 ? "11\u201330" : r <= 100 ? "31\u2013100" : "101+"; }
  function inCat(m, c) {
    return c === "qual" ? m.rd.indexOf("Q-") === 0 : c === "tour" ? m.lg === "250" || m.lg === "500" || m.lg === "1000" : c === "majors" ? m.lg === "Grand Slam" || m.lg === "Finals"
      : c === "chall" ? m.lg === "Challenger" || m.lg === "WTA 125" : m.lg === "United Cup";
  }
  function state() { var f = {}; IDS.forEach(function (k) { var v = fe[k].value.trim(); if (v) f[k] = v; }); if (f.b) { if (slugs[f.b.toLowerCase()]) f.b = slugs[f.b.toLowerCase()]; else { f.bad = f.b; delete f.b; } } return f; }
  function filter(ms, f) {
    var pr = f.per && A.per.filter(function (x) { return x[0] === f.per; })[0], cut = +f.d > 0 ? A.asof - Math.floor(+f.d) : null, all = h.classList.contains("all-draws"), or = f.omin || f.omax, own = f.pmin || f.pmax, ol = +f.omin || 1, oh = +f.omax || 1e6, pl = +f.pmin || 1, ph = +f.pmax || 1e6;
    return ms.filter(function (m) {
      return (all || m.main) && (!pr || ((pr[2] === null || m.day >= pr[2]) && (pr[3] === null || m.day <= pr[3]))) && (!f.b || m.opp === f.b) && (!f.sf || m.sf.indexOf(f.sf) === 0) && (!f.lv || m.lg === f.lv) && (!f.cat || inCat(m, f.cat)) && (!f.rd || m.rd === f.rd) && (!f.fav || m.fav === f.fav) &&
        (!or || (m.ork && m.ork >= ol && m.ork <= oh)) && (!own || (m.rk && m.rk >= pl && m.rk <= ph)) && (cut === null || m.day >= cut) && (!f.t || m.t === f.t) && (!f.res || !!m.won === (f.res === "W"));
    });
  }
  /* favSide: cover and S+R from the favourites only, used while no filter picks one of the two players */
  function neutral(f) { return !["fav", "res", "pmin", "pmax", "omin", "omax", "b"].some(function (k) { return f[k]; }); }
  function figures(ms, favSide) {
    if (!ms.length) return null;
    var est = !h.classList.contains("est-off"), c = 0, n = 0, p = 0, o = 0, u = 0, q = 0, k = 0, a = 0, b = 0, x = 0, y = 0, seen = new Set();
    ms.forEach(function (m) {
      var own = !favSide || m.fav === "F";
      if (own && m.hr && m.hr !== "V" && (est || !m.hcE)) { if (m.hr === "C") c++; else if (m.hr === "N") n++; else p++; }
      if (own && m.st && !m.ret) { a += m.sw; b += m.st; x += m.rw; y += m.rt; }
      if (seen.has(m.m)) return; seen.add(m.m); k++;
      if (m.tr && m.tr !== "V" && (est || !m.totE)) { if (m.tr === "O") o++; else if (m.tr === "U") u++; else q++; }
    });
    var pc = function (w, l) { return w + l ? fx(100 * w / (w + l), 1) + "%" : DASH; }, rec = function (w, l, z) { return w + l + z ? w + DASH + l + (z ? DASH + z : "") : ""; };
    return [String(k).replace(/\B(?=(\d{3})+$)/g, ","), pc(c, n), rec(c, n, p), pc(o, u), rec(o, u, q), b ? fx(100 * (a / b + x / y), 1) : DASH];
  }
  var KEY = { fav: function (m) { return m.fav; }, sg: function (m) { return m.sg; }, lg: function (m) { return m.lg; }, rd: function (m) { return m.rd; }, pb: function (m) { return bucket(m.rk); }, ob: function (m) { return bucket(m.ork); } };
  function draw() {
    var need = tour.value === "all" ? Object.keys(A.files) : [tour.value]; if (need.some(function (t) { return !D[t]; })) return;
    var f = state(), mb = $("t-main"), out = f.cat === "qual" || f.cat === "team" || f.lv === "United Cup" || f.t === "United Cup" || (f.rd || "").indexOf("Q-") === 0;
    /* qualifying and the United Cup are outside the main draw: choosing either turns "Main draw only" off, and leaving it turns that back on */
    if (out && !h.classList.contains("all-draws")) { h.classList.add("all-draws"); mb.checked = false; autoOff = true; }
    else if (!out && autoOff) { h.classList.remove("all-draws"); mb.checked = true; autoOff = false; }
    var ms = filter([].concat.apply([], need.map(function (t) { return D[t]; })), f), nt = neutral(f), NONE = ["0", DASH, "", DASH, "", DASH];
    /* best of 3 and best of 5 are never pooled: a tile for each, and one at a time in the breakdown */
    var B = { 3: ms.filter(function (m) { return m.bo === 3; }), 5: ms.filter(function (m) { return m.bo === 5; }) }, both = !!(B[3].length && B[5].length), bo = B[fmt].length ? fmt : B[3].length ? 3 : B[5].length ? 5 : 3;
    var all = figures(ms, nt) || NONE, F = { 3: figures(B[3], nt) || NONE, 5: figures(B[5], nt) || NONE };
    var span = (f.per ? fe.per.options[fe.per.selectedIndex].text : "All matches"); if (f.d) span = (f.per ? span + ", last " : "Last ") + f.d + " days";
    $("a-cap").textContent = span;
    [].forEach.call($("a-top").tBodies[0].rows, function (r) {
      var k = r.dataset.k, b = k.charAt(1), hc = k.charAt(0) === "h", c = k === "n" ? [all[0], ""] : k === "sr" ? [all[5], ""] : hc ? [F[b][1], F[b][2]] : [F[b][3], F[b][4]];
      r.cells[0].textContent = k === "n" ? TN[tour.value] : k === "sr" ? (nt ? "Favourites' S+R" : "S+R") : (hc ? (nt ? "Favourites covered" : "Covered") : "Over") + (both ? ", best of " + b : "");
      var sp = document.createElement("span"); sp.className = "per"; sp.textContent = span; r.cells[0].appendChild(sp);
      r.cells[1].textContent = c[0]; r.cells[2].textContent = c[1]; r.hidden = k !== "n" && k !== "sr" && !(B[b].length || (b === "3" && !ms.length));
    });
    var ids = new Set(), lined = new Set(), est = !h.classList.contains("est-off"), cm = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); };
    ms.forEach(function (m) { ids.add(m.m); if (m.hc !== null && (est || !m.hcE)) lined.add(m.m); });
    $("a-ln").textContent = cm(lined.size) + " of " + cm(ids.size) + " matches here have a handicap line.";
    $("a-top").className = "strip " + (both ? "n6" : "n4"); $("a-nt").hidden = !nt; $("a-fmt").hidden = !both;
    [].forEach.call($("a-fmt").children, function (x) { x.classList.toggle("on", +x.dataset.b === bo); x.setAttribute("aria-pressed", String(+x.dataset.b === bo)); });
    var by = {}; Object.keys(KEY).forEach(function (k) { by[k] = {}; });
    B[bo].forEach(function (m) { for (var k in KEY) { var v = KEY[k](m); (by[k][v] = by[k][v] || []).push(m); } });
    var head = null, any = false;
    [].forEach.call($("a-tab").tBodies[0].rows, function (r) {
      if (r.classList.contains("ag")) { if (head) head.hidden = !any; head = r; any = false; if (r.dataset.m !== undefined) r.querySelector("span").textContent = nt ? ": favourites' cover and S+R" : ""; return; }
      var i = r.dataset.g.indexOf(":"), c = figures(by[r.dataset.g.slice(0, i)][r.dataset.g.slice(i + 1)] || [], nt && head && head.dataset.m !== undefined); r.hidden = !c; if (!c) return; any = true;
      [[0, 0], [1, 2], [3, 4], [5, 0]].forEach(function (x, j) { var td = r.cells[j + 1]; td.textContent = c[x[0]]; if (x[1]) { var s = document.createElement("small"); s.textContent = c[x[1]]; td.appendChild(s); } });
    });
    if (head) head.hidden = !any;
    $("a-msg").textContent = f.bad ? "No player called \u201c" + f.bad + "\u201d on this tour, so that filter is off." : ms.length ? "" : (f.cat === "qual" || (f.rd || "").indexOf("Q-") === 0) && (tour.value === "CH" || tour.value === "W125") ? "Challenger and WTA 125 qualifying is not on the site." : "No matches fit these filters.";
    chips(f); link(f); $("a-top").dataset.ready = ++want;
  }
  function chips(f) {
    var box = $("a-chips"), t = function (k) { var x = fe[k]; return x.tagName === "SELECT" ? x.options[x.selectedIndex].text : x.value.trim(); };
    var rng = function (a, b, l) { return f[a] || f[b] ? [[a, b], l + " " + (f[a] || "1") + (f[b] ? DASH + f[b] : " and lower")] : null; };
    var its = ["per", "sf", "lv", "cat", "rd", "fav", "res"].map(function (k) { return f[k] && [[k], t(k)]; }).concat([rng("pmin", "pmax", "Player's rank"), rng("omin", "omax", "Opponent rank"), f.d && [["d"], "Last " + f.d + " days"], f.t && [["t"], t("t")], f.b && [["b"], "Against " + names[f.b]]]).filter(Boolean);
    box.hidden = !its.length; box.textContent = ""; $("a-cnt").textContent = its.length ? "(" + its.length + " on)" : "";
    its.forEach(function (it) { var b = document.createElement("button"); b.type = "button"; b.textContent = it[1] + " \u00d7"; b.setAttribute("aria-label", "Remove filter: " + it[1]); b.addEventListener("click", function () { it[0].forEach(function (k) { fe[k].value = ""; }); draw(); }); box.appendChild(b); });
  }
  function link(f) {
    var q = tour.value === "ATP" ? [] : ["tour=" + tour.value]; IDS.forEach(function (k) { if (f[k]) q.push(k + "=" + encodeURIComponent(f[k])); });
    if (fmt === 5) q.push("bf=5"); if (h.classList.contains("est-off")) q.push("est=0"); if (h.classList.contains("all-draws")) q.push("all=1");
    try { history.replaceState(null, "", location.pathname + (q.length ? "?" + q.join("&") : "")); } catch (e) {}
  }
  function load(first) {
    var need = tour.value === "all" ? Object.keys(A.files) : [tour.value], asked = tour.value; if (!first) $("a-msg").textContent = "Loading\u2026";
    Promise.all(need.map(function (t) { return D[t] ? 0 : fetch(A.files[t]).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { D[t] = unpack(d); D[t].d = { t: d.t, p: d.p, n: d.n }; }); })).then(function () {
      if (tour.value !== asked) return;
      var ts = {}, ps = {}, keepT = first ? qs.t : fe.t.value, keepB = first ? qs.b : slugs[fe.b.value.trim().toLowerCase()];
      need.forEach(function (t) { D[t].d.t.forEach(function (x) { ts[x] = 1; }); D[t].d.p.forEach(function (s, i) { if (s) ps[s] = D[t].d.n[i]; }); });
      fe.t.length = 1; Object.keys(ts).sort().forEach(function (x) { fe.t.add(new Option(x, x)); }); fe.t.value = keepT && ts[keepT] ? keepT : "";
      names = ps; slugs = {}; var twice = {}; Object.keys(ps).forEach(function (s) { var n = ps[s].toLowerCase(); twice[n] = (twice[n] || 0) + 1; });
      Object.keys(ps).forEach(function (s) { if (twice[ps[s].toLowerCase()] > 1) ps[s] += " (" + s + ")"; slugs[ps[s].toLowerCase()] = s; });
      $("a-names").textContent = ""; Object.keys(ps).map(function (s) { return ps[s]; }).sort().forEach(function (n) { var o = document.createElement("option"); o.value = n; $("a-names").appendChild(o); });
      if (keepB) fe.b.value = ps[keepB] || "";
      draw();
    }).catch(function () { $("a-msg").textContent = "The match data could not load. Reload the page to try again."; });
  }
  IDS.forEach(function (k) { if (k !== "t" && k !== "b" && qs[k]) { fe[k].value = qs[k]; if (fe[k].value !== qs[k]) fe[k].value = ""; } });
  if (qs.tour) { tour.value = qs.tour; if (tour.selectedIndex < 0) tour.value = "ATP"; }
  if (qs.bf === "5") fmt = 5;
  if (qs.est === "0") { h.classList.add("est-off"); $("t-est").checked = false; } if (qs.all === "1") { h.classList.add("all-draws"); $("t-main").checked = false; }
  tour.addEventListener("change", function () { load(false); });
  IDS.forEach(function (k) { fe[k].addEventListener(fe[k].tagName === "SELECT" || k === "b" ? "change" : "input", draw); });
  $("a-fmt").addEventListener("click", function (e) { var b = e.target.getAttribute("data-b"); if (b) { fmt = +b; draw(); } });
  $("t-est").addEventListener("change", draw); $("t-main").addEventListener("change", function () { autoOff = false; draw(); });
  $("a-reset").addEventListener("click", function () { IDS.forEach(function (k) { fe[k].value = ""; }); draw(); });
  if (window.innerWidth <= 820) $("aflt").open = false;
  load(true);
})();
