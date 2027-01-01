/* Net Coverage: tournament pages. Tournament Rating (sorting, eliminated players), Group Compare and Tournament H2H.
   The group, its filters and the two H2H players are kept in the page link. */
(function () {
  var el = document.getElementById("ev"); if (!el) return;
  var E = JSON.parse(el.textContent), h = document.documentElement, NC = window.NC, fx = NC.fx, total = NC.total;
  var DASH = "\u2013", MINUS = "\u2212", $ = function (id) { return document.getElementById(id); };
  function signed(x) { var t = fx(x, 1); if (t === "0.0" || t === "-0.0") return "0.0"; return x > 0 ? "+" + t : MINUS + t.slice(1); }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var qs = {}; location.search.replace(/^\?/, "").split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) qs[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); });

  /* ---- sortable tables: numbers high to low first, text A to Z; blanks always last */
  function sortBy(t, k, dir) {
    var th = t.tHead.rows[0].cells, text = false, i;
    for (i = 0; i < th.length; i++) { if (th[i].dataset.k === String(k)) { text = th[i].dataset.t === "s"; th[i].setAttribute("aria-sort", dir < 0 ? "descending" : "ascending"); } else th[i].removeAttribute("aria-sort"); }
    var rows = [].slice.call(t.tBodies[0].rows).filter(function (r) { return r.cells.length > 1; });
    var val = function (r) { var v = r.cells[k].dataset.v; return v === undefined || v === "" ? null : text ? v.toLowerCase() : +v; };
    rows.sort(function (a, b) { var x = val(a), y = val(b); if (x === null || y === null) return (x === null) - (y === null); return x < y ? -dir : x > y ? dir : 0; });
    rows.forEach(function (r) { t.tBodies[0].appendChild(r); });
    t.dataset.sk = k; t.dataset.sd = dir;
  }
  document.querySelectorAll("table.sortable").forEach(function (t) {
    [].forEach.call(t.tHead.rows[0].cells, function (th) {
      if (th.dataset.k === undefined) return;
      th.tabIndex = 0; th.setAttribute("role", "button");
      var go = function () { var first = +(th.dataset.d || (th.dataset.t === "s" ? 1 : -1)); sortBy(t, +th.dataset.k, t.dataset.sk === th.dataset.k ? -(+t.dataset.sd) : first); };
      th.addEventListener("click", go); th.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  });

  var yr = $("t-year"); if (yr) yr.addEventListener("change", function () { location.href = yr.value; });
  /* ---- Tournament Rating: eliminated players */
  var trt = $("trt"), out = $("tr-out");
  if (out && trt) {
    if (qs.out === "1") out.checked = true; else if (qs.out === "0") out.checked = false;
    var showOut = function () { trt.classList.toggle("hide-out", !out.checked); };
    out.addEventListener("change", function () { showOut(); link(); }); showOut();
  }

  /* ---- Tournament H2H */
  var sa = $("th-a"), sb = $("th-b");
  function h2h() {
    [["a", sa], ["b", sb]].forEach(function (x) {
      if (!x[1]) return; var s = x[1].value;
      $("th-" + x[0] + "n").textContent = E.p[s] ? E.p[s][0] : "";
      $("th-" + x[0] + "t").innerHTML = (E.rows[s] || []).join("") + ((E.rows[s] || []).length && E.rows[s].every(function (r) { return r.indexOf("<tr class=q>") === 0; }) ? '<tr class="qonly"><td colspan="7" class="none">Played qualifying only. Switch off "Main draw only" to see those matches.</td></tr>' : "") || '<tr><td colspan="7" class="none">No matches at this tournament.</td></tr>';
    });
  }
  if (sa && sb) {
    if (qs.a && E.p[qs.a]) sa.value = qs.a;
    if (qs.b && E.p[qs.b]) sb.value = qs.b;
    sa.addEventListener("change", function () { h2h(); link(); }); sb.addEventListener("change", function () { h2h(); link(); });
    if (qs.a || qs.b) h2h();
  }

  /* ---- Group Compare */
  var G = null, here = -1, group = [], gct = $("gct"), F = ["per", "sf", "lv", "omin", "omax", "d"], fe = {}, hereBox = $("gc-here"), msg = $("gc-msg");
  F.forEach(function (k) { fe[k] = $("gc-" + k); if (qs["g" + k] && fe[k]) fe[k].value = qs["g" + k]; });
  if (fe.per && fe.per.selectedIndex < 0) fe.per.value = "52";
  if (hereBox && qs.here === "1") hereBox.checked = true;
  function preset(k) { return E.pre[k] ? E.pre[k].slice() : []; }
  group = qs.g === undefined ? preset(E.g) : E.pre[qs.g] ? preset(qs.g) : qs.g ? qs.g.split(".") : [];
  function presetOf() { for (var k in E.pre) if (E.pre[k].length === group.length && E.pre[k].every(function (s, i) { return s === group[i]; })) return k; return null; }
  function fstate() { var f = {}; F.forEach(function (k) { var v = fe[k] && fe[k].value.trim(); if (v) f[k] = v; }); if (hereBox && hereBox.checked) f.here = 1; return f; }
  function figures(slug, f) {
    var ms = G.m[slug] || [], mainOnly = !h.classList.contains("all-draws") && f.lv !== "United Cup", w = 0, l = 0, a = 0, b = 0, c = 0, d = 0, n = 0, sc = [];
    var cut = f.d && +f.d > 0 ? G.asof - Math.floor(+f.d) : null, ranged = f.omin || f.omax, lo = +f.omin || 1, hi = +f.omax || 1e6;
    /* the tournament's own matches are never cut by a period */
    var pr = f.here ? null : G.per.filter(function (x) { return x[0] === f.per; })[0];
    ms.forEach(function (m) {
      if (mainOnly && !m[12]) return;
      if (f.sf && G.sf[m[1]].indexOf(f.sf) !== 0) return;
      if (f.lv && G.lg[m[2]] !== f.lv) return;
      if (ranged && (!m[4] || m[4] < lo || m[4] > hi)) return;
      if (cut !== null && m[0] < cut) return;
      if (pr && ((pr[2] !== null && m[0] < pr[2]) || (pr[3] !== null && m[0] > pr[3]))) return;
      if (f.here && m[3] !== here) return;
      if (m[5]) w++; else l++;
      if (m[8] && !m[6]) { a += m[7]; b += m[8]; c += m[9]; d += m[10]; n++; if (m[11] !== null) sc.push(m[11]); }
    });
    return { slug: slug, w: w, l: l, n: n, sr: n ? 100 * (a / b + c / d) : null, scale: sc.length ? total(sc) / sc.length : null };
  }
  function render() {
    if (!G || !gct) return;
    var f = fstate(), rows = group.filter(function (s) { return G.p[s]; }).map(function (s) { return figures(s, f); });
    var ranked = rows.filter(function (r) { return r.sr !== null; }).sort(function (x, y) { return y.sr - x.sr; });
    ranked.forEach(function (r, i) { r.rank = i + 1; });
    var num = function (x) { return x === null || x === undefined ? "" : x; };
    gct.tBodies[0].innerHTML = rows.length ? rows.map(function (r) {
      var p = G.p[r.slug], name = p[1] ? '<a href="/player/' + r.slug + '/">' + esc(p[0]) + "</a>" : esc(p[0]), played = r.w + r.l;
      return '<tr data-s="' + r.slug + '"><td class="c-opp" data-v="' + esc(p[0]) + '">' + name + '</td><td class="num" data-v="' + r.w + '">' + r.w + DASH + r.l + '</td>' +
        '<td class="num" data-v="' + (played ? r.w / played : "") + '">' + (played ? fx(100 * r.w / played, 0) + "%" : DASH) + '</td>' +
        '<td class="num" data-v="' + num(r.sr) + '">' + (r.sr === null ? DASH : fx(r.sr, 1)) + '</td><td class="num" data-v="' + num(r.scale) + '">' + (r.scale === null ? DASH : signed(r.scale)) + '</td>' +
        '<td class="num" data-v="' + num(r.rank) + '">' + (r.rank || DASH) + '</td><td class="num" data-v="' + r.n + '">' + r.n + '</td>' +
        '<td><button type="button" class="x" data-x="' + r.slug + '" aria-label="Remove ' + esc(p[0]) + '">\u00d7</button></td></tr>';
    }).join("") : '<tr><td colspan="8" class="none">No players in the group. Pick a preset or add a player.</td></tr>';
    sortBy(gct, gct.dataset.sk === undefined ? 3 : +gct.dataset.sk, gct.dataset.sd === undefined ? -1 : +gct.dataset.sd);
    $("gc-c").textContent = (f.here ? "This tournament" : fe.per.options[fe.per.selectedIndex].text) + (f.d ? ", last " + f.d + " days" : ""); fe.per.disabled = !!f.here;
    var act = presetOf();
    document.querySelectorAll(".gcctl button[data-g]").forEach(function (b) { b.classList.toggle("on", b.dataset.g !== "" && b.dataset.g === act); });
  }
  function link() {
    var q = [], f = fstate(), act = presetOf();
    if (G || qs.g !== undefined) { if (act !== E.g) q.push("g=" + (act || group.join("."))); }
    F.forEach(function (k) { if (f[k] && !(k === "per" && f[k] === "52")) q.push("g" + k + "=" + encodeURIComponent(f[k])); });
    if (f.here) q.push("here=1");
    if (sa && sb && (sa.selectedIndex !== sa0 || sb.selectedIndex !== sb0)) q.push("a=" + sa.value, "b=" + sb.value);
    if (out && out.checked !== !!E.done) q.push("out=" + (out.checked ? 1 : 0));
    if (h.classList.contains("all-draws")) q.push("all=1");
    try { history.replaceState(null, "", location.pathname + (q.length ? "?" + q.join("&") : "") + location.hash); } catch (e) {}
  }
  var sa0 = sa ? [].findIndex.call(sa.options, function (o) { return o.defaultSelected; }) : -1, sb0 = sb ? [].findIndex.call(sb.options, function (o) { return o.defaultSelected; }) : -1;
  if (qs.all === "1") { h.classList.add("all-draws"); var mb = $("t-main"); if (mb) mb.checked = false; }
  if (gct) {
    gct.tBodies[0].innerHTML = '<tr><td colspan="8" class="none">Loading\u2026</td></tr>';
    fetch("/data/gc-" + (E.men ? "m" : "w") + ".json").then(function (r) { return r.json(); }).then(function (d) {
      G = d; here = G.ev.indexOf(E.slug);
      var names = Object.keys(G.p).map(function (s) { return G.p[s][0]; }).sort();
      $("gc-names").innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
      render(); link();
    }).catch(function () { gct.tBodies[0].innerHTML = '<tr><td colspan="8" class="none">Group Compare could not load. Reload the page to try again.</td></tr>'; });
    document.querySelectorAll(".gcctl button[data-g]").forEach(function (b) { b.addEventListener("click", function () { group = preset(b.dataset.g); render(); link(); }); });
    F.forEach(function (k) { if (fe[k]) fe[k].addEventListener(fe[k].tagName === "SELECT" ? "change" : "input", function () { render(); link(); }); });
    if (hereBox) hereBox.addEventListener("change", function () { render(); link(); });
    gct.addEventListener("click", function (e) { var s = e.target && e.target.dataset && e.target.dataset.x; if (s) { group = group.filter(function (x) { return x !== s; }); render(); link(); } });
    var add = $("gc-add"), addb = $("gc-addb");
    var doAdd = function () {
      if (!G) return; var v = add.value.trim().toLowerCase(); if (!v) return;
      var slugs = Object.keys(G.p), hit = slugs.filter(function (s) { return G.p[s][0].toLowerCase() === v; })[0] || slugs.filter(function (s) { return G.p[s][0].toLowerCase().indexOf(v) === 0; })[0]
        || slugs.filter(function (s) { return G.p[s][0].toLowerCase().indexOf(v) >= 0; })[0];
      if (!hit) { msg.textContent = "No player found for \u201c" + add.value.trim() + "\u201d."; return; }
      if (group.indexOf(hit) < 0) { group.push(hit); msg.textContent = G.p[hit][0] + " added."; } else msg.textContent = G.p[hit][0] + " is already in the group.";
      add.value = ""; render(); link();
    };
    addb.addEventListener("click", doAdd); add.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doAdd(); } });
    var mainBox = $("t-main"); if (mainBox) mainBox.addEventListener("change", function () { render(); link(); });
  }
})();
