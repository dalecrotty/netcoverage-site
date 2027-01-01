/* Net Coverage: the two site-wide switches and the light/dark button.
   Pages are complete without this file; it only swaps in the other views. */
(function () {
  var h = document.documentElement, S = window.localStorage;
  var alt = null, base = null;
  function read() { try { var el = document.getElementById("alt"); alt = el ? JSON.parse(el.textContent) : {}; } catch (e) { alt = {}; } }
  function key() { return (h.classList.contains("est-off") ? "0" : "1") + (h.classList.contains("all-draws") ? "0" : "1"); }
  var dash = null;        /* set on player pages: recomputes every row from the page's own match list */
  function apply() {
    if (dash) { dash(); return; }
    if (alt === null) read();
    var rows = document.querySelectorAll("tr[data-r]");
    if (!base) { base = {}; rows.forEach(function (tr) { var c = [].map.call(tr.querySelectorAll("td.v"), function (td) { return td.textContent; }); c.push(tr.classList.contains("small") ? 1 : 0); base[tr.dataset.r] = c; }); }
    var a = alt[key()] || {};
    rows.forEach(function (tr) {
      var c = a[tr.dataset.r] || base[tr.dataset.r], tds = tr.querySelectorAll("td.v");
      for (var i = 0; i < tds.length; i++) tds[i].textContent = c[i];
      tr.classList.toggle("small", !!c[tds.length]);
      tr.classList.toggle("z", tds.length > 0 && c[0] === "\u2013");
    });
    groups();
  }
  /* a group heading with no visible rows under it is hidden too */
  function groups() {
    document.querySelectorAll("tr.grp").forEach(function (g) {
      var any = false, n = g.nextElementSibling;
      while (n && !n.classList.contains("grp")) { if (!n.classList.contains("z")) any = true; n = n.nextElementSibling; }
      g.hidden = !any;
    });
  }
  function bind(id, cls, store) {
    var el = document.getElementById(id); if (!el) return;
    el.checked = !h.classList.contains(cls);
    el.addEventListener("change", function () { h.classList.toggle(cls, !el.checked); try { S.setItem(store, el.checked ? "1" : "0"); } catch (e) {} apply(); });
  }
  /* ---- player dashboard: filters that work together, saved in the page link.
     The figures are worked out here exactly as the build works them out (netcov/pages.py); netcov/check_filters.py
     compares the two on every build. */
  /* number to text the way the build writes it: exact ties go to the even digit */
  function fx(x, d) {
    var y = x * [2, 4, 8][d];
    if (y === Math.floor(y) && Math.abs(y % 2) === 1) { var sc = x * Math.pow(10, d), lo = Math.floor(sc); return ((lo % 2 === 0 ? lo : lo + 1) / Math.pow(10, d)).toFixed(d); }
    return x.toFixed(d);
  }
  function total(xs) {   /* compensated sum, as the build's sum() does */
    var t = 0, c = 0, i, x, n;
    for (i = 0; i < xs.length; i++) { x = xs[i]; n = t + x; c += Math.abs(t) >= Math.abs(x) ? (t - n) + x : (x - n) + t; t = n; }
    return c ? t + c : t;
  }
  window.NC = { fx: fx, total: total };
  var pmEl = document.getElementById("pm");
  if (pmEl) (function () {
    var PD = JSON.parse(pmEl.textContent), K = PD.k, men = !!PD.men;
    var MS = PD.m.map(function (a, i) { var m = { i: i }; for (var j = 0; j < K.length; j++) m[K[j]] = a[j]; return m; });
    function sgroup(x) { x = x || ""; return x.indexOf("Hard (i)") === 0 ? "Indoor hard" : x.indexOf("Hard") === 0 ? "Hard" : x.indexOf("Clay") === 0 ? "Clay" : x.indexOf("Grass") === 0 ? "Grass" : x || "Unknown"; }
    function hcB(l, bo) { var a = Math.abs(l); if (bo === 5) return a <= 3.5 ? "up to 3.5" : a <= 5.5 ? "4.5\u20135.5" : "6.5+"; return a <= 2.5 ? "up to 2.5" : a === 3.5 ? "3.5" : a === 4.5 ? "4.5" : "5.5+"; }
    function totB(l, bo) { if (bo === 5) return l <= 36.5 ? "up to 36.5" : l <= 39.5 ? "37.5\u201339.5" : "40.5+"; if (men) return l <= 21.5 ? "up to 21.5" : l <= 22.5 ? "22.5" : "23.5+"; return l <= 19.5 ? "up to 19.5" : l <= 20.5 ? "20.5" : "21.5+"; }
    function rankB(r) { return !r ? null : r <= 10 ? "1\u201310" : r <= 30 ? "11\u201330" : r <= 100 ? "31\u2013100" : "101+"; }
    function skey(m, f) {
      return f === "sg" ? sgroup(m.sf) : f === "lg" ? m.lg : f === "side" ? (!m.hc ? null : m.hc < 0 ? "f" : "u") : f === "hb" ? (m.hc === null ? null : hcB(m.hc, m.bo))
        : f === "tb" ? (m.tot === null ? null : totB(m.tot, m.bo)) : rankB(m.orank);
    }
    function inCat(m, c) {
      return c === "qual" ? m.rd.indexOf("Q-") === 0 : c === "tour" ? (m.lg === "250" || m.lg === "500" || m.lg === "1000") : c === "majors" ? (m.lg === "Grand Slam" || m.lg === "Finals")
        : c === "chall" ? (m.lg === "Challenger" || m.lg === "WTA 125") : m.lg === "United Cup";
    }
    var MINUS = "\u2212", DASH = "\u2013";
    function signed(x) { var t = fx(x, 1); if (t === "0.0" || t === "-0.0") return "0.0"; return x > 0 ? "+" + t : MINUS + t.slice(1); }
    function frec(r) { return r.w + DASH + r.l + (r.p ? DASH + r.p : ""); }
    function fpct(r) { var d = r.w + r.l; return d ? fx(100 * r.w / d, 0) + "%" : DASH; }
    function fnn(r) { return r.n + (r.est ? " (" + r.est + " est.)" : ""); }
    function fsr(x) { return x === null ? DASH : fx(100 * x, 1); }
    function fsc(x) { return x === null ? DASH : signed(x); }
    function vf(ms, v) { return v.charAt(1) === "1" ? ms.filter(function (m) { return m.main; }) : ms; }
    function okH(m, v) { return !!m.hc_res && m.hc_res !== "V" && (v.charAt(0) === "1" || !m.hc_est); }
    function okT(m, v) { return !!m.tot_res && m.tot_res !== "V" && (v.charAt(0) === "1" || !m.tot_est); }
    function settled(ms, v, k) { return vf(ms, v).filter(function (m) { return k === "hc" ? okH(m, v) : okT(m, v); }); }
    function lined(ms, v) { return vf(ms, v).filter(function (m) { return okH(m, v) || okT(m, v); }); }
    function rec(ms, k) {
      var w = 0, l = 0, est = 0, sum = 0;
      ms.forEach(function (m) { var r = k === "hc" ? m.hc_res : m.tot_res; if (r === (k === "hc" ? "C" : "O")) w++; else if (r === (k === "hc" ? "N" : "U")) l++; if (k === "hc" ? m.hc_est : m.tot_est) est++; sum += k === "hc" ? m.hc_m : m.tot_m; });
      return { w: w, l: l, p: ms.length - w - l, n: ms.length, est: est, avg: ms.length ? sum / ms.length : null };
    }
    function srOf(ms) {
      ms = ms.filter(function (m) { return m.st && !m.ret; });
      if (!ms.length) return { n: 0, sr: null, dr: null, spw: null, rpw: null, scale: null, sn: 0 };
      var a = 0, b = 0, c = 0, d = 0, sc = [];
      ms.forEach(function (m) { a += m.sw; b += m.st; c += m.rw; d += m.rt; if (m.scale !== null) sc.push(m.scale); });
      var spw = a / b, rpw = c / d;
      return { n: ms.length, sr: spw + rpw, dr: spw < 1 ? rpw / (1 - spw) : null, spw: spw, rpw: rpw, scale: sc.length ? total(sc) / sc.length : null, sn: sc.length };
    }
    function firstIds(ms, n) { var o = {}; ms.slice(0, n).forEach(function (m) { o[m.i] = 1; }); return o; }
    function cells(sp, F, v, f, width) {
      var kind = sp[0], bo = sp[1], last = sp[2], fld = sp[3], val = sp[4], base = F, s, r, keep, l10;
      if (bo) base = base.filter(function (m) { return m.bo === bo; });
      if (sp[5]) base = base.filter(function (m) { return m.date > PD.cut52; });
      var pred = function (m) { return !fld || skey(m, fld) === val; };
      if (kind === "hc" || kind === "tot") {
        s = settled(base, v, kind).filter(pred);
        if (last) { keep = firstIds(lined(base, v), last); s = s.filter(function (m) { return keep[m.i]; }); }
        r = rec(s, kind);
        return r.n ? [frec(r), fpct(r), fnn(r), r.avg === null ? DASH : signed(r.avg)] : null;
      }
      if (kind === "sr") {
        s = vf(base, v).filter(function (m) { return m.st; }).filter(pred);
        if (last) { keep = firstIds(lined(base, v), last); s = s.filter(function (m) { return keep[m.i]; }); }
        r = srOf(s);
        return r.n ? [fsr(r.sr), fsc(r.scale), String(r.n), r.dr === null ? DASH : fx(r.dr, 2), fx(100 * r.spw, 1) + "%", fx(100 * r.rpw, 1) + "%"] : null;
      }
      if (kind === "wl" || kind === "t-wl") {
        s = vf(base, v).filter(pred); var w = s.filter(function (m) { return m.won; }).length;
        if (!s.length) return null;
        return kind === "wl" ? [w + DASH + (s.length - w), String(s.length), fx(100 * w / s.length, 0) + "%"] : [w + DASH + (s.length - w), fx(100 * w / s.length, 0) + "%", "n " + s.length];
      }
      if (kind === "t-hc" || kind === "t-tot") {
        var k = kind.slice(2); s = settled(base, v, k); r = rec(s, k);
        keep = firstIds(lined(base, v), 10); l10 = rec(s.filter(function (m) { return keep[m.i]; }), k);
        return r.n ? [frec(r), fpct(r), "n " + fnn(r), "last 10: " + (l10.n ? frec(l10) : DASH)] : null;
      }
      r = srOf(vf(base, v));
      if (kind === "t-sr") {
        if (!r.n) return null;
        var c = [fsr(r.sr), r.dr === null ? DASH : "DR " + fx(r.dr, 2), "n " + r.n];
        if (width > 3) c.push((PD.rank[f.per || "52"] || {})[f.sf || ""] || "");
        return c;
      }
      if (!r.sn) return null;
      keep = firstIds(lined(base, v), 10);
      l10 = vf(base, v).filter(function (m) { return keep[m.i] && m.scale !== null; }).map(function (m) { return m.scale; });
      return [fsc(r.scale), "vs expected", "n " + r.sn, "last 10 with a line: " + fsc(l10.length ? total(l10) / l10.length : null)];
    }
    /* ---- filters */
    var IDS = ["per", "b", "sf", "lv", "cat", "fav", "res", "omin", "omax", "pmin", "pmax", "d", "t"], el = {}, expanded = false, autoOff = false;
    IDS.forEach(function (k) { el[k] = document.getElementById("f-" + k); });
    function state() { var f = {}; IDS.forEach(function (k) { var x = el[k] && el[k].value.trim(); if (x) f[k] = x; }); return f; }
    function pass(m, f, cut) {
      if (f.per && (m.date < PD.per[f.per][0] || m.date > PD.per[f.per][1])) return false;
      if (f.b && PD.o[m.o] !== f.b) return false;
      if (f.sf && (m.sf || "").indexOf(f.sf) !== 0) return false;
      if (f.lv && m.lg !== f.lv) return false;
      if (f.cat && !inCat(m, f.cat)) return false;
      if (f.fav && m.fav !== f.fav) return false;
      if ((f.omin || f.omax) && (!m.orank || m.orank < (+f.omin || 1) || m.orank > (+f.omax || 1e6))) return false;
      if ((f.pmin || f.pmax) && (!m.rank || m.rank < (+f.pmin || 1) || m.rank > (+f.pmax || 1e6))) return false;
      if (cut && m.date < cut) return false;
      if (f.t && PD.t[m.t] !== f.t) return false;
      if (f.res && (!!m.won) !== (f.res === "W")) return false;
      return true;
    }
    function filtered(f) {
      var cut = f.d && +f.d > 0 ? new Date(Date.parse(PD.asof + "T00:00:00Z") - Math.floor(+f.d) * 864e5).toISOString().slice(0, 10) : null;
      return MS.filter(function (m) { return pass(m, f, cut); });
    }
    var logT = document.getElementById("logt"), logRows = logT ? logT.tBodies[0].rows : [], cap = document.getElementById("logcap"), capText = cap ? cap.textContent : "";
    var more = document.querySelector("p.logmore"), panel = document.getElementById("flt"), est = document.getElementById("t-est"), mainBox = document.getElementById("t-main");
    function link(f) {
      var q = IDS.filter(function (k) { return f[k]; }).map(function (k) { return k + "=" + encodeURIComponent(f[k]); });
      if (h.classList.contains("est-off")) q.push("est=0");
      if (h.classList.contains("all-draws")) q.push("all=1");
      try { history.replaceState(null, "", location.pathname + (q.length ? "?" + q.join("&") : "") + location.hash); } catch (e) {}
    }
    dash = function () {
      var f = state(), n = Object.keys(f).length;
      /* qualifying and the United Cup are outside the main draw: choosing either turns "Main draw only" off, and leaving it turns that back on */
      var out = f.cat === "qual" || f.cat === "team" || f.lv === "United Cup" || f.t === "united-cup";
      if (out && !h.classList.contains("all-draws")) { h.classList.add("all-draws"); if (mainBox) mainBox.checked = false; autoOff = true; }
      else if (!out && autoOff) { h.classList.remove("all-draws"); if (mainBox) mainBox.checked = true; autoOff = false; }
      var v = key(), F = filtered(f);
      document.querySelectorAll("tr[data-r]").forEach(function (tr) {
        var tds = tr.querySelectorAll("td.v"), sp = PD.specs[tr.dataset.r]; if (!sp) return;
        var c = cells(sp, F, v, f, tds.length);
        for (var i = 0; i < tds.length; i++) tds[i].textContent = c ? (c[i] === undefined ? "" : c[i]) : DASH;
        tr.classList.toggle("z", !c);
      });
      groups();
      /* the period every tile and table covers */
      var span = f.per ? el.per.options[el.per.selectedIndex].text : "All matches"; if (f.d) span = (f.per ? span + ", last " : "Last ") + f.d + " days";
      document.querySelectorAll(".per").forEach(function (x) { x.textContent = span; });
      var shown = {}, list = vf(F, v), limit = n || expanded ? 1e9 : 30;
      list.slice(0, limit).forEach(function (m) { shown[m.i] = 1; });
      if (logT) { logT.classList.add("live"); for (var i = 0; i < logRows.length; i++) logRows[i].hidden = !shown[i]; }
      if (cap) cap.textContent = n ? list.length + (list.length === 1 ? " match fits" : " matches fit") + " the filters" : list.length > limit ? capText : "All " + list.length + " matches";
      if (more) more.hidden = !!n || expanded || list.length <= 30;
      var all = vf(MS, v).length, sum = document.getElementById("f-sum"), cnt = document.getElementById("flt-n");
      if (sum) sum.textContent = n ? "Showing " + list.length + " of " + all + " matches." : "";
      if (cnt) cnt.textContent = n ? "(" + n + " on)" : "";
      /* what is on, as removable chips: seen even when the panel is closed */
      var chips = document.getElementById("f-chips");
      if (chips) {
        var txt = function (k) { var x = el[k]; return x.tagName === "SELECT" ? x.options[x.selectedIndex].text : x.value.trim(); };
        var rng = function (a, b, lab) { return (f[a] || f[b]) ? [[a, b], lab + " " + (f[a] || "1") + (f[b] ? DASH + f[b] : " and lower")] : null; };
        var items = [f.per && [["per"], txt("per")], f.b && [["b"], "v " + txt("b")], f.sf && [["sf"], txt("sf")], f.lv && [["lv"], txt("lv")], f.cat && [["cat"], txt("cat")], f.fav && [["fav"], txt("fav")],
          f.res && [["res"], txt("res")], rng("omin", "omax", "Opponent rank"), rng("pmin", "pmax", "Own rank"), f.d && [["d"], "Last " + f.d + " days"], f.t && [["t"], txt("t")]].filter(Boolean);
        chips.hidden = !items.length; chips.textContent = "";
        items.forEach(function (it) {
          var b = document.createElement("button"); b.type = "button"; b.textContent = it[1] + " \u00d7"; b.setAttribute("aria-label", "Remove filter: " + it[1]);
          b.addEventListener("click", function () { it[0].forEach(function (k) { el[k].value = ""; }); dash(); });
          chips.appendChild(b);
        });
        if (items.length) { var s2 = document.createElement("span"); s2.textContent = list.length + " of " + all + " matches"; chips.appendChild(s2); }
      }
      link(f);
    };
    /* the link's filters first, then the controls */
    var qs = {}; location.search.replace(/^\?/, "").split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) qs[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); });
    IDS.forEach(function (k) { if (qs[k] && el[k]) { el[k].value = qs[k]; if (el[k].value !== qs[k]) el[k].value = ""; } });
    if (qs.est === "0") h.classList.add("est-off");
    if (qs.all === "1") h.classList.add("all-draws");
    IDS.forEach(function (k) { if (el[k]) el[k].addEventListener(el[k].tagName === "SELECT" ? "change" : "input", function () { dash(); }); });
    var reset = document.getElementById("f-reset");
    if (reset) reset.addEventListener("click", function () { IDS.forEach(function (k) { if (el[k]) el[k].value = ""; }); dash(); });
    var showAll = document.getElementById("log-all");
    if (showAll) showAll.addEventListener("click", function () { expanded = true; dash(); });
    if (panel) { panel.hidden = false; panel.open = window.innerWidth > 820; }
  })();
  bind("t-est", "est-off", "nc.est"); bind("t-main", "all-draws", "nc.main");
  if (dash || key() !== "11") apply(); else groups();
  var m = document.getElementById("mode");
  if (m) m.addEventListener("click", function () {
    var dark = h.getAttribute("data-theme") ? h.getAttribute("data-theme") === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    h.setAttribute("data-theme", dark ? "light" : "dark"); try { S.setItem("nc.mode", dark ? "light" : "dark"); } catch (e) {}
  });
  /* times: the visitor's own time zone; the page is written in Melbourne time as the fallback */
  try {
    var tz = Intl.DateTimeFormat().resolvedOptions().timeZone, any = false;
    var T = new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit", hour12: true });
    var W = new Intl.DateTimeFormat("en-AU", { weekday: "short" });
    var MD = new Intl.DateTimeFormat("en-AU", { weekday: "short", timeZone: "Australia/Melbourne" });
    document.querySelectorAll("time[data-t]").forEach(function (el) {
      var d = new Date(el.getAttribute("datetime")); if (isNaN(d)) return;
      var t = T.format(d).replace(/\u202f|\u00a0/g, " ");
      /* show the weekday when asked for, or when the visitor's day differs from the day the page lists the match under */
      el.textContent = (el.getAttribute("data-t") === "dt" || W.format(d) !== MD.format(d)) ? W.format(d) + " " + t : t; any = true;
    });
    if (any && tz) document.querySelectorAll("#tz").forEach(function (n) {
      n.textContent = tz === "Australia/Melbourne" || tz === "Australia/Sydney" ? "Times are Melbourne time." : "Times are in your time zone (" + tz.replace(/_/g, " ") + ").";
    });
  } catch (e) {}
  /* home page: the period the S+R leaders cover */
  var hp = document.getElementById("hl-p");
  if (hp) { var leaders = function () {
    document.querySelectorAll("table.hl tbody").forEach(function (b) { b.hidden = b.dataset.per !== hp.value; });
    document.querySelectorAll(".hl-c").forEach(function (c) { c.textContent = hp.options[hp.selectedIndex].text; });
  }; hp.addEventListener("change", leaders); leaders(); }
  /* leaderboard: period, level, surface, opponent and player-rank views, sortable columns. Other periods are read when chosen. */
  var lbd = document.getElementById("lbdata");
  if (lbd) (function () {
    var data = JSON.parse(lbd.textContent), P = data.p, tb = document.querySelector("#lb tbody"), key = "2", dir = -1;
    var L = document.getElementById("lb-l"), S = document.getElementById("lb-s"), O = document.getElementById("lb-o"), R = document.getElementById("lb-r"), T = document.getElementById("lb-p"), cap = document.getElementById("lb-c"), store = {}, url = data.url, first = T.options[[].findIndex.call(T.options, function (o) { return o.defaultSelected; })].value, note = document.getElementById("lb-n");
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function sc(x) { if (x === null) return "\u2013"; var v = x.toFixed(1); return x > 0 ? "+" + v : x < 0 ? "\u2212" + v.slice(1) : "0.0"; }
    function val(r) { return key === "r" ? (P[r[0]][2] || 1e9) : r[+key]; }
    function draw() {
      var rows = (data.v[L.value + "|" + S.value + "|" + O.value] || []).slice(), top = +R.value;
      if (top) rows = rows.filter(function (r) { var k = P[r[0]][2]; return k && k <= top; });
      rows.sort(function (a, b) {
        var x = val(a), y = val(b);
        if (x === null) return 1; if (y === null) return -1;
        return (x - y) * dir || b[2] - a[2];
      });
      tb.innerHTML = rows.map(function (r, i) {
        var p = P[r[0]], nm = p[0] ? '<a href="/player/' + p[0] + '/">' + esc(p[1]) + "</a>" : esc(p[1]);
        return '<tr><td class="pos">' + (i + 1) + "</td><td>" + nm + '</td><td class="num">' + (p[2] || "\u2013") + '</td><td class="num">' + r[1] +
          '</td><td class="num">' + r[2].toFixed(1) + '</td><td class="num">' + sc(r[3]) + '</td><td class="num">' + r[4].toFixed(1) + '%</td><td class="num">' + r[5].toFixed(1) + "%</td></tr>";
      }).join("");
      note.textContent = rows.length + " players listed.";
      document.querySelectorAll("#lb th[data-k]").forEach(function (th) {
        if (th.getAttribute("data-k") === key) th.setAttribute("aria-sort", dir < 0 ? "descending" : "ascending"); else th.removeAttribute("aria-sort");
      });
    }
    document.querySelectorAll("#lb th[data-k]").forEach(function (th) {
      th.addEventListener("click", function () {
        var k = th.getAttribute("data-k");
        if (k === key) dir = -dir; else { key = k; dir = k === "r" ? 1 : -1; }
        draw();
      });
    });
    [L, S, O, R].forEach(function (el) { el.addEventListener("change", draw); });
    store[first] = data;
    function period() {
      var k = T.value, use = function (d) { if (T.value !== k) return; store[k] = data = d; P = d.p; cap.textContent = T.options[T.selectedIndex].text; draw(); };
      if (store[k]) return use(store[k]);
      note.textContent = "Loading\u2026";
      fetch(url.replace("*", k)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(use).catch(function () { if (T.value === k) note.textContent = "That period could not load. Choose it again to retry."; });
    }
    T.addEventListener("change", period);
    /* the choices made here go with you when you switch tour */
    var sel = [T, L, S, O, R];
    location.hash.slice(1).split(",").forEach(function (v, i) { v = decodeURIComponent(v); if (sel[i] && [].some.call(sel[i].options, function (o) { return o.value === v; })) sel[i].value = v; });
    document.querySelectorAll(".lbtabs a").forEach(function (a) { a.addEventListener("click", function () { a.hash = sel.map(function (s) { return encodeURIComponent(s.value); }).join(","); }); });
    period();
  })();
  /* names are matched without accents, hyphens or case: "auger aliassime" finds Felix Auger-Aliassime */
  function plain(x) { return x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-'\u2019.]/g, " ").replace(/\s+/g, " ").trim(); }
  var f = document.getElementById("find");
  if (f) {
    var narrow = function () { var q = plain(f.value); document.querySelectorAll(".plist li").forEach(function (li) { li.hidden = q && plain(li.textContent).indexOf(q) < 0; }); };
    f.addEventListener("input", narrow);
    var m0 = /[?&]q=([^&]*)/.exec(location.search); if (m0) { f.value = decodeURIComponent(m0[1].replace(/\+/g, " ")); narrow(); }
  }
  /* home page search: suggestions as you type, best-ranked first; Enter opens the first one */
  var hf = document.getElementById("hfind"), hl = document.getElementById("hlist");
  if (hf && hl) (function () {
    var P = null, asked = false, hits = [], at = -1;
    function load() { if (asked) return; asked = true; fetch("/data/players.json").then(function (r) { return r.json(); }).then(function (d) { P = d.map(function (p) { return { n: p[0], s: p[1], r: p[2], t: p[3], q: " " + plain(p[0]) }; }); show(); }).catch(function () { asked = false; }); }
    function mark() { [].forEach.call(hl.children, function (li, i) { li.setAttribute("aria-selected", i === at ? "true" : "false"); }); if (at >= 0) hf.setAttribute("aria-activedescendant", "h" + at); else hf.removeAttribute("aria-activedescendant"); }
    function show() {
      var q = plain(hf.value); at = -1; hl.textContent = "";
      /* every word typed must start a word of the name; part-word matches fill any space left */
      var w = q.split(" "), start = [], part = [];
      if (P && q) P.forEach(function (p) { if (w.every(function (x) { return p.q.indexOf(" " + x) >= 0; })) start.push(p); else if (p.q.indexOf(q) >= 0) part.push(p); });
      hits = start.concat(part).slice(0, 8);
      hits.forEach(function (p, i) { var li = document.createElement("li"), a = document.createElement("a"), s = document.createElement("span"); li.id = "h" + i; li.setAttribute("role", "option"); a.href = "/player/" + p.s + "/"; a.tabIndex = -1; a.textContent = p.n; s.textContent = p.t + (p.r ? " " + p.r : ""); a.appendChild(s); li.appendChild(a); hl.appendChild(li); });
      if (P && q && !hits.length) { var li = document.createElement("li"); li.className = "none"; li.textContent = "No player found"; hl.appendChild(li); }
      hl.hidden = !(P && q); hf.setAttribute("aria-expanded", String(!hl.hidden)); mark();
    }
    hf.addEventListener("focus", load); hf.addEventListener("input", function () { load(); show(); });
    hf.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!hits.length) return; e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + hits.length) % hits.length; mark(); }
      else if (e.key === "Escape") { hl.hidden = true; hf.setAttribute("aria-expanded", "false"); }
    });
    hf.form.addEventListener("submit", function (e) { var p = hits[at < 0 ? 0 : at]; if (p) { e.preventDefault(); location.href = "/player/" + p.s + "/"; } });
    document.addEventListener("click", function (e) { if (!hf.form.contains(e.target)) hl.hidden = true; });
  })();
})();
/* visit counting, on the real site only. Not loaded in European time zones (no consent banner here), for browsers that send Global Privacy Control, or for automated ones */
(function () {
  var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  if (location.hostname !== "thenetcoverage.com" || navigator.webdriver || navigator.globalPrivacyControl || !z || /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|GB|Eire|Etc\/|UTC)/.test(z)) return;
  var id = "G-53WJXFDEJ7", s = document.createElement("script"); window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  window.gtag("js", new Date()); window.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + id; document.head.appendChild(s);
})();
