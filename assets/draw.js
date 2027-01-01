/* Net Coverage: the interactive draw. Sets of figures, quarter and round tabs on a phone, and the visitor's own picks,
   kept in their browser and in the link they choose to copy. Nothing is sent anywhere. */
(function () {
  var el = document.getElementById("dd"); if (!el) return;
  var E = JSON.parse(el.textContent), $ = function (id) { return document.getElementById(id); }, root = $("draw"), N = E.size, R = E.m.length, KEY = "nc.draw." + E.slug;
  var A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var qs = {}; location.search.replace(/^\?/, "").split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) { try { qs[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) {} } });

  /* ---- who is on each side of a match. picks: false = the real results, true = the visitor's picks */
  var P = [];                                                  /* P[round][match] = picked draw position, or null */
  function blank() { var o = []; for (var r = 0; r < R; r++) { o.push([]); for (var i = 0; i < E.m[r].length; i++) o[r].push(null); } return o; }
  function bye(i) { return E.s[2 * i][5] ? 2 * i + 1 : E.s[2 * i + 1][5] ? 2 * i : null; }      /* the player with a bye in first-round match i */
  function through(r, i, picks) { if (r === 0) { var b = bye(i); if (b !== null) return b; } return picks ? P[r][i] : E.m[r][i][2]; }
  function side(r, i, k, picks) { return r === 0 ? 2 * i + k : through(r - 1, 2 * i + k, picks); }
  function each(fn) { for (var r = 0; r < R; r++) for (var i = 0; i < E.m[r].length; i++) fn(r, i); }
  function open(r, i) { return !(r === 0 && bye(i) !== null); }
  /* a pick only stands while that player is still picked to reach the match */
  function tidy() { each(function (r, i) { if (P[r][i] !== null && P[r][i] !== side(r, i, 0, true) && P[r][i] !== side(r, i, 1, true)) P[r][i] = null; }); }

  /* ---- picks as text: two bits a match (0 none, 1 top, 2 bottom), then a check on who is in the draw */
  function encode() {
    var bits = [], out = ""; each(function (r, i) { var v = P[r][i] === null ? 0 : P[r][i] === side(r, i, 0, true) ? 1 : 2; bits.push(v); });
    while (bits.length % 3) bits.push(0);
    for (var j = 0; j < bits.length; j += 3) out += A64.charAt(bits[j] * 16 + bits[j + 1] * 4 + bits[j + 2]);
    return out.replace(/A+$/, "") || "A";
  }
  function decode(t) {
    var v = [], j; if (!/^[A-Za-z0-9_-]{1,100}$/.test(t)) return false;
    for (j = 0; j < t.length; j++) { var x = A64.indexOf(t.charAt(j)); v.push(x >> 4, (x >> 2) & 3, x & 3); }
    P = blank(); j = 0; each(function (r, i) { var x = v[j++] || 0; if ((x === 1 || x === 2) && open(r, i)) P[r][i] = side(r, i, x - 1, true); }); tidy(); return true;
  }
  function key() { return fig === "here" ? fig : fig + "|" + per; }
  function field() { var h = 7, t = E.s.map(function (s) { return s[6] ? s[1] || s[0] : ""; }).join("|"); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 16777213; return h.toString(36); }

  var picking = false, shared = false, fig = "sf", per = "52", pe = $("d-per"), q = 1, rd = 0, note = "";
  P = blank();
  function load() {
    P = blank(); note = ""; var o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!o || typeof o.p !== "string" || !decode(o.p)) return;
    /* someone picked has been replaced in the draw since: those picks go, and the page says so */
    var gone = [];
    (o.s || []).forEach(function (s, pos) { var now = E.s[pos] && E.s[pos][6] ? E.s[pos][1] || E.s[pos][0] : ""; if (s && s !== now) { var hit = false; each(function (r, i) { if (P[r][i] === pos) { P[r][i] = null; hit = true; } }); if (hit) gone.push(E.s[pos][0]); } });
    if (gone.length) { tidy(); note = " Since you last looked, " + gone.join(", ") + " came into the draw for someone you picked, so those picks are cleared."; save(); }
  }
  function count() { var n = 0; each(function (r, i) { if (P[r][i] !== null) n++; }); return n; }
  function save() { try { if (count()) localStorage.setItem(KEY, JSON.stringify({ p: encode(), s: E.s.map(function (s) { return s[6] ? s[1] || s[0] : ""; }) })); else localStorage.removeItem(KEY); } catch (e) {} }

  /* ---- drawing the page */
  function met(a, b) { var c = E.h[a].charAt(b >> 2); return !!c && !!(parseInt(c, 16) & (1 << (b & 3))); }
  function h2h(a, b) { var x = [E.s[a][1], E.s[b][1]].sort(); return "/h2h/" + x[0] + "-vs-" + x[1] + "/"; }
  function score(m, pos) {
    if (m[2] === null || !m[5]) return ""; if (m[5] === "walkover") return "";
    var n = pos === m[0] ? m[3] : pos === m[1] ? m[4] : null; return n === null ? "" : n;
  }
  function how(m, pos) { var t = { retired: "ret.", walkover: "w/o", awarded: "def." }[m[5]]; return m[2] === null || pos === null || pos === m[2] || !t ? "" : " <small>" + t + "</small>"; }
  function named(s) { return s[7] && s[7] !== s[0] ? '<span class="ful">' + esc(s[0]) + '</span><span class="sho">' + esc(s[7]) + "</span>" : esc(s[0]); }
  /* full names wherever they fit on one line; on a narrower screen the short form stands in for one that doesn't */
  function fit() {
    var all = [].slice.call(root.querySelectorAll(".nm")); all.forEach(function (n) { n.classList.remove("s"); });
    if (window.innerWidth >= 1100) return;
    all.filter(function (n) { var f = n.firstElementChild; return n.offsetParent && f && f.className === "ful" && f.getClientRects().length > 1; }).forEach(function (n) { n.classList.add("s"); });
  }
  function line(r, i, k) {
    var pos = side(r, i, k, picking), m = E.m[r][i], s = pos === null ? null : E.s[pos], w = m[2], cls = "ln2", x = "", f = s && s[6] ? E.f[key()][pos] : 0, mark = "";
    if (!picking && w !== null && pos !== null) cls += pos === w ? " w" : " o";
    var t = s && s[6] ? s[2] || s[3] : "";
    var nm = s ? (t ? '<i class="sd">' + esc(t) + "</i>" : "") + '<span class="nm" title="' + esc(s[0]) + '">' + named(s) + (picking ? "" : how(m, pos)) + "</span>" : '<span class="nm tbd">\u2013</span>';
    if (f) x = '<b class="f rk">' + (s[4] || "\u2013") + '</b><b class="f n">' + f[2] + '</b><b class="f sr">' + f[0] + '</b><b class="f sc">' + f[1] + '</b><b class="f pl">' + f[3] + "</b>";
    if (!picking) return '<div class="' + cls + '">' + nm + x + "<em>" + score(m, pos) + "</em></div>";
    var on = pos !== null && P[r][i] === pos;
    if (on) { cls += " on"; if (w !== null) { mark = pos === w ? "\u2713" : "\u2717"; cls += pos === w ? " yes" : " no"; } }
    if (!s || s[5] || !open(r, i)) return '<div class="' + cls + '">' + nm + x + "<em></em></div>";
    return '<button type="button" class="' + cls + '" data-p="' + r + "." + i + "." + pos + '" aria-pressed="' + on + '"' + (shared ? " disabled" : "") + ">" + nm + x + "<em>" + mark + "</em></button>";
  }
  function card(r, i) {
    var a = side(r, i, 0, picking), b = side(r, i, 1, picking), rows = line(r, i, 0) + line(r, i, 1), link = a !== null && b !== null && met(a, b);
    if (picking) return '<div class="mt">' + rows + (link ? '<a class="hh" href="' + h2h(a, b) + '" aria-label="Match-up: ' + esc(E.s[a][0]) + " and " + esc(E.s[b][0]) + '">Match-up</a>' : "") + "</div>";
    return link ? '<a class="mt" href="' + h2h(a, b) + '">' + rows + "</a>" : '<div class="mt">' + rows + "</div>";
  }
  function render() {
    root.querySelectorAll(".rd").forEach(function (d) {
      var r = +d.dataset.r, qn = +d.closest(".qd").dataset.q, per = E.m[r].length, from = 0, out = "";
      if (qn < 5) { per = per / 4; from = (qn - 1) * per; }
      for (var i = from; i < from + per; i++) out += card(r, i);
      d.querySelector(".ms").innerHTML = out;
    });
    root.classList.toggle("picking", picking);
    document.querySelectorAll("#d-fig button").forEach(function (b) { b.classList.toggle("on", b.dataset.f === fig); b.setAttribute("aria-pressed", b.dataset.f === fig); });
    document.querySelectorAll("#d-mode button").forEach(function (b) { var on = (b.dataset.m === "pick") === picking; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    pe.disabled = fig === "here"; $("d-lab").textContent = "Figures: " + document.querySelector("#d-fig button.on").textContent.toLowerCase() + (fig === "here" ? "" : ", " + pe.options[pe.selectedIndex].text.replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }));
    $("d-pick").hidden = !picking; if (picking) say();
    tabs();
  }
  function say(extra) {
    var n = count(), all = 0, right = 0, dec = 0, ch = P[R - 1][0];
    each(function (r, i) { if (open(r, i)) all++; if (P[r][i] !== null && E.m[r][i][2] !== null) { dec++; if (P[r][i] === E.m[r][i][2]) right++; } });
    var t = shared ? "Picks from a shared link. " : n ? "" : "Select a player in each match to send them through. ";
    t += n + " of " + all + " matches picked." + (ch === null ? "" : (shared ? " Champion: " : " Your champion: ") + E.s[ch][0] + ".") + (dec ? " " + right + " of " + dec + " right so far." : "");
    $("d-say").textContent = t + note + (extra ? " " + extra : "");
    $("d-own").hidden = !shared; $("d-clear").hidden = shared || !n; $("d-share").hidden = !n;
  }
  function tabs() {
    root.dataset.q = q; root.dataset.r = rd;
    document.querySelectorAll("#d-q a").forEach(function (a) { var on = +a.dataset.q === q; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    root.querySelectorAll(".qd").forEach(function (s) { s.classList.toggle("now", +s.dataset.q === q); });
    root.querySelectorAll(".rd").forEach(function (d) { d.classList.toggle("now", q === 5 || +d.dataset.r === rd); });
    $("d-r").innerHTML = q === 5 ? "" : E.rounds.slice(0, R - 2).map(function (n, r) { return '<button type="button" data-r="' + r + '" aria-pressed="' + (r === rd) + '"' + (r === rd ? ' class="on"' : "") + ">" + n.replace("Round of ", "R").replace("Quarter-finals", "QF") + "</button>"; }).join("");
    fit();
  }
  function link() {
    var o = []; if (fig !== "sf") o.push("f=" + fig); if (per !== "52") o.push("per=" + per); if (picking) o.push("v=picks"); if (shared) o.push("p=" + qs.p, "d=" + (qs.d || "")); if (q !== q0) o.push("q=" + q); if (rd !== r0) o.push("r=" + rd);
    try { history.replaceState(null, "", location.pathname + (o.length ? "?" + o.join("&") : "")); } catch (e) {}
  }

  /* open where the play is: the first round with a match to come, or the final once it is over */
  var q0 = 1, r0 = 0, r1;
  for (r1 = 0; r1 < R; r1++) if (E.m[r1].some(function (m, i) { return m[2] === null && open(r1, i); })) break;
  if (r1 >= R - 2) q0 = 5; else r0 = r1;
  q = q0; rd = r0;
  if (qs.f === "all" || qs.f === "here") fig = qs.f; if (E.f["sf|" + qs.per]) per = qs.per; pe.value = per;
  if (/^[1-5]$/.test(qs.q || "")) q = +qs.q; if (/^\d$/.test(qs.r || "") && +qs.r < R - 2) rd = +qs.r;
  var hq = /^#q([1-5])$/.exec(location.hash); if (hq) q = +hq[1];
  load();
  if (qs.p && decode(qs.p)) { picking = shared = true; note = qs.d && qs.d !== field() ? " The draw has changed since this link was made, so a replacement may be standing in for a player who was picked." : ""; }
  else if (qs.v === "picks") picking = true;
  /* picks belong to an event being played; afterwards they show only to someone who made some or was sent some */
  if (!E.live && !picking && !count()) $("d-mode").hidden = true;

  $("d-fig").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { fig = b.dataset.f; render(); link(); } });
  pe.addEventListener("change", function () { per = pe.value; render(); link(); });
  $("d-mode").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; picking = b.dataset.m === "pick"; if (shared) { shared = false; load(); } render(); link(); });
  $("d-q").addEventListener("click", function (e) { var a = e.target.closest("a"); if (!a) return; if (getComputedStyle($("d-r")).display !== "none") e.preventDefault(); q = +a.dataset.q; tabs(); link(); });
  $("d-r").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { rd = +b.dataset.r; tabs(); link(); } });
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-p]"); if (!b || shared) return;
    var a = b.dataset.p.split("."), r = +a[0], i = +a[1], pos = +a[2]; note = "";
    P[r][i] = P[r][i] === pos ? null : pos; tidy(); save(); render();
    var again = root.querySelector('button[data-p="' + b.dataset.p + '"]'); if (again) again.focus({ preventScroll: true });
  });
  $("d-share").addEventListener("click", function () {
    var u = location.origin + location.pathname + "?p=" + encode() + "&d=" + field();
    var ok = function () { say("Link copied."); }, no = function () { say("Copy this link: " + u); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, no); else no();
  });
  $("d-own").addEventListener("click", function () {
    var mine = null; try { mine = localStorage.getItem(KEY); } catch (e) {}
    if (mine && !window.confirm("This replaces the picks you already have for this draw. Carry on?")) return;
    shared = false; note = ""; save(); render(); link();
  });
  $("d-clear").addEventListener("click", function () { if (!window.confirm("Clear all your picks for this draw?")) return; P = blank(); note = ""; save(); render(); });
  render();
  var wait; window.addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(fit, 120); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.NCdraw = { encode: encode, field: field };
})();
