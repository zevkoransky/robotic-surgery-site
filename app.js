(function () {
  "use strict";

  var S = window.SITE;
  var app = document.getElementById("app");
  var tooltip = document.getElementById("tooltip");
  var live = document.getElementById("live");
  var dialog = document.getElementById("primer-dialog");
  var dialogBody = document.getElementById("primer-dialog-body");
  var APPROACH_ORDER = ["robotic", "laparoscopic", "open"];
  var lastResult = null; // { id, approach } of the result screen shown last

  // ---------- small helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function opById(id) { for (var i = 0; i < S.operations.length; i++) if (S.operations[i].id === id) return S.operations[i]; return null; }
  function disabledReason(op, a) { return op.disabled && op.disabled[a] ? op.disabled[a] : null; }
  function available(op, a) { return !!op.results[a] && !disabledReason(op, a); }

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  var tried = store.get("rs-tried", []);
  var seenPrimer = store.get("rs-seen-primer", false);
  function markTried(id) { if (tried.indexOf(id) === -1) { tried.push(id); store.set("rs-tried", tried); } }

  // "Start over": forget every operation tried (and the first-time primer), as if the reader just arrived.
  function resetButton() {
    return '<button type="button" class="btn secondary reset-btn" data-reset' + (tried.length ? "" : " disabled") + ">↺ Start over</button>";
  }
  function wireReset() {
    $all("[data-reset]", app).forEach(function (b) {
      b.addEventListener("click", function () {
        tried = []; seenPrimer = false; lastResult = null;
        store.set("rs-tried", []); store.set("rs-seen-primer", false);
        if (location.hash === "#operate") route(); else location.hash = "#operate";
        announce("Started over. No operations tried yet.");
      });
    });
  }
  function unlocked() { return tried.length >= S.bigPictureUnlockAfter; }

  function announce(msg) { live.textContent = ""; setTimeout(function () { live.textContent = msg; }, 30); }

  function setTitle(t) { document.title = t ? t + " · " + S.title : S.title; }

  function nav(section) {
    $all("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === section) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function focusMain() { app.focus({ preventScroll: true }); window.scrollTo(0, 0); }

  function bigPictureButton() {
    var on = unlocked();
    return '<a class="btn" href="#big-picture"' + (on ? "" : ' aria-disabled="true" tabindex="-1" data-locked="1"') + '>See the big picture →</a>' +
      (on ? "" : '<span class="small">Unlocks after ' + S.bigPictureUnlockAfter + ' operations.</span>');
  }

  function swatch(a) { return '<span class="sw" aria-hidden="true"></span>'; }

  // Verdict icons, drawn on a 16x16 grid in the badge's own color.
  var VERDICT_ICONS = {
    check: '<path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    warn: '<path d="M8 1.8L15 14.2H1z" fill="currentColor"/><path d="M8 6.2v3.8" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><circle cx="8" cy="12.2" r="1.05" fill="#fff"/>',
    cost: '<path d="M1.8 6.3h4.4M1.8 9.7h4.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><text x="11.2" y="12.6" font-size="11.5" font-weight="800" text-anchor="middle" fill="currentColor" font-family="system-ui, sans-serif">$</text>',
    approx: '<path d="M2.5 6.2c1.8-2 3.6-2 5.5 0s3.7 2 5.5 0M2.5 10.8c1.8-2 3.6-2 5.5 0s3.7 2 5.5 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    half: '<circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 2.4a5.6 5.6 0 0 0 0 11.2z" fill="currentColor"/>',
    line: '<path d="M2.5 8h11M2.5 4.8v6.4M13.5 4.8v6.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'
  };

  function badge(v, note) {
    var d = S.verdicts[v];
    return '<span class="badge ' + d.tone + '"><span class="ic" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16">' + (VERDICT_ICONS[d.icon] || "") + "</svg></span>" +
      '<span class="lbl"><span class="visually-hidden">Verdict: </span>' + esc(d.label) + "</span>" +
      (note ? '<span class="note"><span class="visually-hidden">, </span>' + esc(note) + "</span>" : "") + "</span>";
  }

  function strengthChip(level) {
    var lv = S.strength[level];
    var bars = [0, 1, 2].map(function (i) {
      var h = 5 + i * 4;
      return '<rect x="' + (i * 5) + '" y="' + (14 - h) + '" width="3.4" height="' + h + '" rx="1" class="' + (i < lv.bars ? "on" : "off") + '"/>';
    }).join("");
    return '<span class="lvl' + (lv.disagree ? " disagree" : "") + '"><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">' + bars + "</svg>" + esc(lv.label) + "</span>";
  }

  function citeLinks(ids) {
    if (!ids || !ids.length) return '<span>General description; no study cited.</span>';
    return "Source: " + ids.map(function (id) {
      var s = S.sources[id];
      return '<a href="#sources-' + id + '">' + esc(s ? s.short : id) + "</a>";
    }).join("; ");
  }

  // ---------- operating room ----------
  var focusAfterPick = false;
  // One SVG scene, 1000 x 545. The patient lies head-left on the table, so the patient's right side is
  // toward the bottom of the drawing. Three surgeon stations pick the approach.
  var SCRUBS = "#5fa8a0", SCRUBS_DARK = "#4a8b84", GLOVE = "#9fd0f5", STEEL = "#7d8a97";
  var APPROACH_INK = { robotic: "#1b5fae", laparoscopic: "#b4491a", open: "#00785f" };
  var STATION_TIPS = {
    open: "Open surgery: one large incision, tools held in the surgeon's hands.",
    laparoscopic: "Laparoscopic surgery: a few small incisions and long, straight hand-held tools.",
    robotic: "Robotic surgery: the same small incisions, with the surgeon at a console controlling the robot's arms."
  };

  // A standing surgeon, front view. (0,0) is between the feet; the figure is about 200 units tall.
  function standingSurgeon(x, y, s, skin, cap, arms) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
      '<rect x="-20" y="-80" width="17" height="72" rx="6" fill="' + SCRUBS_DARK + '"/>' +
      '<rect x="3" y="-80" width="17" height="72" rx="6" fill="' + SCRUBS_DARK + '"/>' +
      '<ellipse cx="-12" cy="-6" rx="13" ry="6" fill="#e4eaef"/><ellipse cx="12" cy="-6" rx="13" ry="6" fill="#e4eaef"/>' +
      '<path d="M-31 -150 Q0 -160 31 -150 L27 -74 L-27 -74 Z" fill="' + SCRUBS + '"/>' +
      '<path d="M-9 -154 L0 -140 L9 -154" fill="none" stroke="' + SCRUBS_DARK + '" stroke-width="2"/>' +
      '<rect x="-6" y="-162" width="12" height="11" fill="' + skin + '"/>' +
      '<circle cx="0" cy="-178" r="18" fill="' + skin + '"/>' +
      '<path d="M-19 -180 Q-19 -200 0 -200 Q19 -200 19 -180 Z" fill="' + cap + '"/>' +
      '<path d="M-14 -174 L14 -174 L12 -162 Q0 -156 -12 -162 Z" fill="#d4eaf7"/>' +
      '<circle cx="-6" cy="-180" r="2" fill="#2d241e"/><circle cx="6" cy="-180" r="2" fill="#2d241e"/>' +
      arms + "</g>";
  }

  function arm(d) { return '<path d="' + d + '" fill="none" stroke="' + SCRUBS + '" stroke-width="11" stroke-linecap="round"/>'; }
  function glove(cx, cy) { return '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="' + GLOVE + '"/>'; }

  var roomStandard = null; // the picked operation's usual method, set by roomSVG
  function stationLabel(a, cx, cy, text) {
    var std = roomStandard === a;
    var tw = text.length * 9.4;
    var w = 34 + tw + (std ? 112 : 16);
    var x0 = cx - w / 2, px0 = x0 + 34 + tw + 10;
    return '<g class="st-label' + (std ? " standard" : "") + '"><rect x="' + x0 + '" y="' + (cy - 16) + '" width="' + w + '" height="32" rx="16" fill="#fff" stroke="' + APPROACH_INK[a] + '" stroke-width="2"/>' +
      '<rect x="' + (x0 + 14) + '" y="' + (cy - 6) + '" width="12" height="12" rx="3" fill="' + S.approaches[a].color + '"/>' +
      '<text x="' + (x0 + 34) + '" y="' + (cy + 5) + '" font-size="15" font-weight="700" fill="' + APPROACH_INK[a] + '">' + esc(text) + "</text>" +
      (std ? '<rect x="' + px0 + '" y="' + (cy - 12) + '" width="92" height="24" rx="12" fill="#1d2733"/>' +
        '<text x="' + (px0 + 46) + '" y="' + (cy + 5) + '" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">★ Standard</text>' : "") +
      "</g>";
  }

  function stationOpen() {
    var arms = arm("M-27 -144 Q-44 -118 -32 -102") + glove(-32, -100) +
      '<path d="M-32 -100 L-32 -132" stroke="' + STEEL + '" stroke-width="4" stroke-linecap="round"/><path d="M-32 -132 l-4 -12 l6 5 z" fill="#c9d3dc"/>' +
      arm("M27 -144 Q44 -118 34 -102") + glove(34, -100) +
      '<path d="M34 -100 L34 -72 L47 -72" fill="none" stroke="' + STEEL + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<ellipse class="spot" cx="200" cy="474" rx="74" ry="16"/>' +
      '<rect class="hit" x="128" y="228" width="146" height="262" rx="14"/>' +
      standingSurgeon(200, 474, 1.15, "#c68b5e", S.approaches.open.color, arms) +
      stationLabel("open", 200, 512, "Open");
  }

  function stationLap() {
    var arms = arm("M-27 -144 Q-34 -118 -22 -106") + glove(-22, -104) + arm("M27 -144 Q34 -118 22 -106") + glove(22, -104);
    // tower with the camera picture behind the surgeon
    var tower = '<rect x="286" y="196" width="46" height="80" rx="4" fill="#d5dde5" stroke="#a9b6c3"/>' +
      '<rect x="276" y="146" width="66" height="46" rx="4" fill="#1f2a36"/><circle cx="309" cy="169" r="14" fill="#e8a0a0"/><circle cx="304" cy="165" r="4" fill="#f6caca"/>';
    return '<ellipse class="spot" cx="420" cy="284" rx="62" ry="12"/>' +
      '<rect class="hit" x="268" y="104" width="196" height="176" rx="14"/>' + tower +
      standingSurgeon(420, 286, 0.82, "#f1c7a3", S.approaches.laparoscopic.color, arms) +
      stationLabel("laparoscopic", 420, 84, "Laparoscopic");
  }
  function lapTools() {
    // long straight instruments from the hands down to the belly (drawn over the patient)
    return '<g class="lap-tools" pointer-events="none"><path d="M402 201 L470 294" stroke="' + STEEL + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M438 201 L516 294" stroke="' + STEEL + '" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="402" cy="201" r="6" fill="' + GLOVE + '"/><circle cx="438" cy="201" r="6" fill="' + GLOVE + '"/></g>';
  }

  function robotCart() {
    var joint = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="#eef2f6" stroke="#8b99a7" stroke-width="2"/>'; };
    var armPath = function (d) { return '<path d="' + d + '" fill="none" stroke="#c9d3dd" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'; };
    return '<g class="robot-cart">' +
      '<rect x="604" y="250" width="92" height="34" rx="8" fill="#cfd8e1" stroke="#8b99a7"/>' +
      '<rect x="638" y="112" width="24" height="142" rx="6" fill="#e3e9ef" stroke="#8b99a7"/>' +
      '<rect x="566" y="98" width="140" height="22" rx="10" fill="#e3e9ef" stroke="#8b99a7"/>' +
      '<rect x="566" y="116" width="140" height="4" fill="' + S.approaches.robotic.color + '"/>' +
      armPath("M586 118 L570 190") + armPath("M676 118 L668 186") + armPath("M632 118 L622 182") +
      joint(570, 190) + joint(668, 186) + joint(622, 182) + "</g>";
  }
  function robotArmsOverPatient() {
    var tip = function (d) { return '<path d="' + d + '" fill="none" stroke="#c9d3dd" stroke-width="8" stroke-linecap="round"/>'; };
    var inst = function (d) { return '<path d="' + d + '" stroke="' + STEEL + '" stroke-width="3" stroke-linecap="round"/>'; };
    return '<g class="robot-arms" pointer-events="none">' +
      tip("M570 190 L540 258") + inst("M540 258 L528 292") +
      tip("M622 182 L600 254") + inst("M600 254 L590 292") +
      tip("M668 186 L650 256") + inst("M650 256 L640 290") + "</g>";
  }
  function robotConsole() {
    return '<g class="console">' +
      // stool and seated surgeon, side view, facing the console
      '<ellipse cx="808" cy="500" rx="30" ry="7" fill="#b8c4cf"/><rect x="805" y="448" width="6" height="52" fill="#8b99a7"/><rect x="782" y="440" width="54" height="10" rx="5" fill="#8b99a7"/>' +
      '<path d="M800 442 L852 446 L858 496" fill="none" stroke="' + SCRUBS_DARK + '" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<ellipse cx="866" cy="500" rx="14" ry="6" fill="#e4eaef"/>' +
      '<path d="M802 440 L842 372" stroke="' + SCRUBS + '" stroke-width="30" stroke-linecap="round"/>' +
      '<circle cx="858" cy="350" r="17" fill="#8d5a3b"/>' +
      '<path d="M842 352 Q838 330 858 332 L856 348 Z" fill="' + S.approaches.robotic.color + '"/>' +
      '<path d="M840 380 Q860 396 884 398" fill="none" stroke="' + SCRUBS + '" stroke-width="10" stroke-linecap="round"/>' + glove(886, 398) +
      // console
      '<path d="M896 504 L896 372 Q896 356 912 352 L962 336 Q976 334 976 350 L976 504 Z" fill="#e3e9ef" stroke="#8b99a7" stroke-width="2"/>' +
      '<rect x="866" y="332" width="50" height="22" rx="5" fill="#1f2a36" transform="rotate(-12 891 343)"/>' +
      '<rect x="882" y="394" width="30" height="8" rx="3" fill="#8b99a7"/>' +
      '<rect x="912" y="372" width="56" height="4" fill="' + S.approaches.robotic.color + '"/>' +
      '<rect x="910" y="482" width="40" height="10" rx="3" fill="#b8c4cf"/>' +
      "</g>";
  }
  function stationRobot() {
    return '<ellipse class="spot" cx="880" cy="500" rx="96" ry="16"/>' +
      '<rect class="hit" x="770" y="300" width="216" height="210" rx="14"/>' + robotConsole() +
      stationLabel("robotic", 880, 528, "Robotic");
  }

  function roomSVG(activeId) {
    var op = activeId ? opById(activeId) : null;
    roomStandard = op ? op.standard : null;
    function stationClass(a) {
      if (!op) return "station waiting";
      return "station " + (available(op, a) ? "ready" : "off");
    }
    function stationAttrs(a, label, secondary) {
      var why = op && !available(op, a) ? (disabledReason(op, a) || "Not used for this operation.") : null;
      var aria = op ? (why ? label + " surgeon. Not offered for " + op.name + ": " + why : "Operate with " + label.toLowerCase() + " surgery" + (op.standard === a ? ", the standard method" : "")) : label + " surgeon. Pick an operation on the patient first.";
      var role = secondary ? ' aria-hidden="true"' : ' role="button" tabindex="0" aria-label="' + esc(aria) + '"';
      return ' class="' + stationClass(a) + '" data-approach="' + a + '"' + role +
        (op && !available(op, a) ? ' aria-disabled="true"' : "") + ' data-tip="' + esc(why ? label + ": " + why : STATION_TIPS[a]) + '"';
    }

    // floor tiles in perspective
    var tiles = [-500, -150, 150, 350, 650, 850, 1150, 1500].map(function (xb) {
      var t = (232 - 170) / (545 - 170), xs = 500 + (xb - 500) * t;
      return '<line x1="' + xs.toFixed(1) + '" y1="232" x2="' + xb + '" y2="545"/>';
    }).join("") + [262, 310, 380, 470].map(function (y) { return '<line x1="0" y1="' + y + '" x2="1000" y2="' + y + '"/>'; }).join("");

    var room =
      '<rect x="0" y="0" width="1000" height="232" fill="#e6eef4"/>' +
      '<rect x="0" y="232" width="1000" height="313" fill="#f4f7f9"/>' +
      '<g stroke="#e1e8ee" stroke-width="1.5">' + tiles + "</g>" +
      '<rect x="0" y="226" width="1000" height="8" fill="#d3dde6"/>' +
      // wall monitor with heartbeat
      '<rect x="40" y="38" width="150" height="88" rx="8" fill="#1f2a36"/>' +
      '<polyline points="52,92 80,92 88,70 96,108 104,82 110,92 140,92 148,74 156,104 162,92 178,92" fill="none" stroke="#4fd1a5" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<text x="56" y="62" font-size="13" fill="#4fd1a5" font-family="ui-monospace, monospace">HR 72</text>' +
      // cabinets and clock
      '<rect x="790" y="70" width="170" height="130" rx="6" fill="#f6f9fb" stroke="#c3ced8"/><line x1="875" y1="70" x2="875" y2="200" stroke="#c3ced8"/>' +
      '<rect x="800" y="82" width="64" height="106" rx="3" fill="#dbe7f0"/><rect x="886" y="82" width="64" height="106" rx="3" fill="#dbe7f0"/>' +
      '<circle cx="740" cy="62" r="20" fill="#fff" stroke="#c3ced8" stroke-width="3"/><path d="M740 62 L740 50 M740 62 L749 66" stroke="#586473" stroke-width="2.5" stroke-linecap="round"/>' +
      // overhead surgical light
      '<path d="M470 0 L470 26 L500 44" fill="none" stroke="#b5c2ce" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<polygon points="452,58 548,58 640,300 360,300" fill="#fff8d8" opacity=".45"/>' +
      '<ellipse cx="500" cy="52" rx="62" ry="16" fill="#e9eef2" stroke="#b5c2ce" stroke-width="2"/><ellipse cx="500" cy="56" rx="44" ry="8" fill="#fff6c9"/>';

    var bed =
      '<rect x="420" y="452" width="160" height="16" rx="6" fill="#9aa8b6"/><rect x="474" y="394" width="52" height="62" fill="#aeb9c5"/>' +
      '<rect x="262" y="380" width="476" height="18" rx="6" fill="#c3cfda"/>' +
      '<rect x="262" y="268" width="476" height="116" rx="16" fill="#d9e2ea" stroke="#b5c2ce" stroke-width="2"/>' +
      '<rect x="272" y="276" width="456" height="100" rx="12" fill="#f8fafc"/>';

    var patient =
      '<ellipse cx="318" cy="326" rx="30" ry="40" fill="#ffffff" stroke="#d5dde5"/>' +
      // arms along the body
      '<rect x="384" y="279" width="176" height="14" rx="7" fill="#f1c7a3" stroke="#d9a982"/>' +
      '<rect x="384" y="359" width="176" height="14" rx="7" fill="#f1c7a3" stroke="#d9a982"/>' +
      // gown over the chest, belly visible for the operation
      '<rect x="368" y="290" width="236" height="72" rx="24" fill="#f3cfae" stroke="#d9a982" stroke-width="1.5"/>' +
      '<path d="M380 290 L452 290 Q462 326 452 362 L380 362 Q366 326 380 290 Z" fill="#cfe3f7" stroke="#9fbfdf" stroke-width="1.5"/>' +
      '<circle cx="500" cy="326" r="2.5" fill="#c98f68"/>' +
      // sheet over legs
      '<path d="M586 286 Q650 280 716 288 L716 364 Q650 372 586 366 Z" fill="#ffffff" stroke="#c9d3dd" stroke-width="1.5"/>' +
      '<path d="M620 296 L620 356 M670 294 L670 360" stroke="#e3e8ee" stroke-width="2"/>' +
      // neck and head (head to the left, face up)
      '<rect x="352" y="317" width="20" height="18" fill="#f1c7a3"/>' +
      '<circle cx="330" cy="326" r="27" fill="#f6d2b2" stroke="#d9a982" stroke-width="1.5"/>' +
      '<path d="M306 312 Q300 326 306 340 Q312 326 322 320 Q314 316 306 312 Z" fill="#6b4a36"/>' +
      '<circle cx="338" cy="316" r="2.6" fill="#3a2a20"/><circle cx="338" cy="336" r="2.6" fill="#3a2a20"/>' +
      '<path d="M348 320 Q353 326 348 332" stroke="#a0624a" stroke-width="2.2" fill="none" stroke-linecap="round"/>';

    var spots = S.operations.map(function (o) {
      var cx = o.hotspot.x, cy = o.hotspot.y;
      var done = tried.indexOf(o.id) > -1;
      var below = cy >= 330;
      var w = o.name.length * 7.6 + 22;
      var ty = below ? cy + 22 : cy - 52;
      return '<g class="hotspot' + (done ? " tried" : "") + (o.id === activeId ? " active" : "") + '" data-op="' + o.id + '" role="button" tabindex="0" aria-label="' + esc(o.name + (done ? " (tried)" : "")) + '">' +
        '<circle class="glow" cx="' + cx + '" cy="' + cy + '" r="15"/>' +
        '<circle class="focus-ring" cx="' + cx + '" cy="' + cy + '" r="15"/>' +
        '<circle class="dot" cx="' + cx + '" cy="' + cy + '" r="9"/>' +
        '<path class="check" d="M' + (cx - 4.5) + " " + cy + " l3 3 l6 -6.5" + '"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="14" fill="transparent"/>' +
        '<g class="tag" pointer-events="none"><rect x="' + (cx - w / 2) + '" y="' + ty + '" width="' + w + '" height="28" rx="14"/>' +
        '<text x="' + cx + '" y="' + (ty + 19) + '" text-anchor="middle">' + esc(o.name) + "</text></g></g>";
    }).join("");

    return '<svg viewBox="0 0 1000 545" role="group" aria-label="An operating room. The patient lies on the table in the middle. Around the table: a surgeon with open-surgery tools, a surgeon with laparoscopic tools, and a robot with its surgeon at the console.">' +
      room +
      '<g' + stationAttrs("laparoscopic", "Laparoscopic") + ">" + stationLap() + "</g>" +
      '<g' + stationAttrs("robotic", "Robotic", true) + ">" + robotCart() + "</g>" +
      bed + patient + robotArmsOverPatient() + lapTools() +
      '<g' + stationAttrs("open", "Open") + ">" + stationOpen() + "</g>" +
      '<g' + stationAttrs("robotic", "Robotic") + ">" + stationRobot() + "</g>" +
      spots + "</svg>";
  }

  // ---------- pages ----------
  function renderOperate(activeId) {
    nav("operate");
    var op = activeId ? opById(activeId) : null;
    if (activeId && !op) op = null;
    setTitle(op ? op.name : "");

    var chips = S.operations.map(function (o) {
      var done = tried.indexOf(o.id) > -1;
      return '<li><button type="button" class="chip" data-op="' + o.id + '" aria-pressed="' + (op && o.id === op.id) + '">' +
        (done ? '<span class="tick" aria-hidden="true">✓</span>' : "") + esc(o.name) +
        (done ? '<span class="visually-hidden"> (tried)</span>' : "") + "</button></li>";
    }).join("");

    var step;
    if (!op) {
      step = '<p class="step"><span class="step-n">Step 1 of 2</span> Click a glowing spot on the patient, or pick an operation from the list below the room.</p>' +
        '<ul class="meet" aria-label="The three surgeons in the room">' + METHODS.map(function (x) {
          return '<li class="' + x.key + '">' + swatch(x.key) + "<span><strong>" + esc(x.title) + ".</strong> " + esc(x.desc) + "</span></li>";
        }).join("") + "</ul>";
    } else {
      var btns = APPROACH_ORDER.map(function (a) {
        var label = S.approaches[a].label;
        if (!available(op, a)) {
          var why = disabledReason(op, a) || "Not used for this operation.";
          return '<button type="button" class="approach-btn ' + a + '" aria-disabled="true" data-tip="' + esc(why) + '"><span>' + swatch(a) + esc(label) + '</span><span class="why">Not offered: ' + esc(why) + "</span></button>";
        }
        return '<button type="button" class="approach-btn ' + a + '" data-approach="' + a + '"><span>' + swatch(a) + esc(label) + "</span>" +
          (op.standard === a ? '<span class="std-pill">★ Standard<span class="visually-hidden"> method</span></span>' : "") + '<span aria-hidden="true">→</span></button>';
      }).join("");
      var note = op.approachNote ? Object.keys(op.approachNote).map(function (k) { return " " + esc(op.approachNote[k]); }).join("") : "";
      step = '<div class="picked"><p class="step"><span class="step-n">Step 2 of 2</span> <strong>' + esc(op.name) + ".</strong> " + esc(op.treats) + note +
        (op.standard ? " The standard method is <strong>" + esc(S.approaches[op.standard].label.toLowerCase()) + "</strong>." : "") +
        " Now click a surgeon to choose how to operate.</p>" +
        '<div class="approach-row" role="group" aria-label="Choose how to operate">' + btns + "</div></div>";
    }

    app.innerHTML =
      '<div class="wrap operate-page">' +
      '<div class="center"><h1>' + esc(S.title) + '</h1><p class="lead">' + esc(S.subtitle) + "</p></div>" +
      '<div class="op-grid"><div class="room">' + roomSVG(op ? op.id : null) + "</div>" +
      '<div class="op-side">' + step + '<a class="how-link" href="#how">New to this? See the 3 ways surgeons operate →</a></div></div>' +
      '<ul class="chips" aria-label="Operations">' + chips + "</ul>" +
      // The fact-and-question line shows only once an operation is picked (gallbladder uses S.hook).
      (op ? '<p class="hook">' + esc(op.hook || S.hook) +
        (op.hook && op.hookSrc && S.sources[op.hookSrc] ? ' <a class="hook-src" href="#sources-' + op.hookSrc + '">(' + esc(S.sources[op.hookSrc].short) + ")</a>" : "") + "</p>" : "") +
      '<div class="progress-row"><span class="count">Operations tried: ' + tried.length + " of " + S.operations.length + "</span>" +
      '<div class="btn-row" style="margin:0">' + bigPictureButton() + resetButton() + "</div></div>" +
      "</div>";

    wireReset();
    fitRoom();

    // picking the operation
    $all(".hotspot, .chips .chip", app).forEach(function (el) {
      var go = function (byKey) { focusAfterPick = byKey; location.hash = "#operate-" + el.getAttribute("data-op"); };
      el.addEventListener("click", function (e) { go(e.detail === 0); });
      if (el.tagName !== "BUTTON") el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(true); } });
    });

    // picking the surgeon (in the drawing or with the text buttons)
    $all(".station, .approach-row .approach-btn", app).forEach(function (el) {
      var a = el.getAttribute("data-approach");
      var tip = el.getAttribute("data-tip");
      var pick = function () {
        if (!op) { showTip(el, "First pick an operation: click a glowing spot on the patient."); return; }
        if (el.getAttribute("aria-disabled") === "true" || !a) { showTip(el, tip || "Not offered for this operation."); return; }
        hideTip();
        chooseApproach(op.id, a);
      };
      el.addEventListener("click", pick);
      if (el.tagName !== "BUTTON") el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      if (tip) {
        el.addEventListener("mouseenter", function () { showTip(el, tip); });
        el.addEventListener("focus", function () { showTip(el, tip); });
        el.addEventListener("mouseleave", hideTip);
        el.addEventListener("blur", hideTip);
      }
    });
    wireLocked();
    if (op) {
      var first = $(".approach-row .approach-btn:not([aria-disabled])", app);
      var picked = $(".picked", app);
      if (picked && window.matchMedia("(max-width: 700px)").matches) picked.scrollIntoView({ behavior: "smooth", block: "nearest" });
      if (first && focusAfterPick) first.focus({ preventScroll: true });
      focusAfterPick = false;
    }
  }

  function chooseApproach(id, a) {
    var target = "#result-" + id + "-" + a;
    if (!seenPrimer) {
      seenPrimer = true; store.set("rs-seen-primer", true);
      openPrimerDialog(target);
    } else {
      location.hash = target;
    }
  }

  // ---------- primer ----------
  var METHODS = [
    { key: "open", title: "Open", desc: "One large incision. The surgeon works directly with their hands." },
    { key: "laparoscopic", title: "Laparoscopic", desc: "A few small incisions. The surgeon holds long, straight tools and watches a camera on a screen." },
    { key: "robotic", title: "Robotic", desc: "The same small incisions, but the surgeon sits at a console a few feet away and controls wristed instruments. The robot does not act on its own." }
  ];

  function bellySVG(key) {
    var c = { open: "var(--open)", laparoscopic: "var(--lap)", robotic: "var(--robotic)" }[key];
    var inc;
    if (key === "open") {
      inc = '<line x1="100" y1="60" x2="100" y2="160" stroke="' + c + '" stroke-width="6" stroke-linecap="round"/>';
    } else {
      var ports = '<line x1="96" y1="112" x2="104" y2="112" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="56" y1="96" x2="64" y2="96" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="136" y1="96" x2="144" y2="96" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>';
      if (key === "laparoscopic") {
        inc = ports +
          '<line x1="60" y1="96" x2="22" y2="20" stroke="#55606c" stroke-width="3"/>' +
          '<line x1="140" y1="96" x2="178" y2="20" stroke="#55606c" stroke-width="3"/>' +
          '<line x1="100" y1="112" x2="100" y2="18" stroke="#55606c" stroke-width="3"/>';
      } else {
        inc = ports +
          '<path d="M60 96 L40 40 L58 22" stroke="#55606c" stroke-width="4" fill="none" stroke-linejoin="round"/>' +
          '<path d="M140 96 L160 40 L142 22" stroke="#55606c" stroke-width="4" fill="none" stroke-linejoin="round"/>' +
          '<path d="M100 112 L100 30" stroke="#55606c" stroke-width="4"/>' +
          '<rect x="150" y="160" width="42" height="26" rx="4" fill="#dfe7ef" stroke="#55606c" stroke-width="2"/>' +
          '<text x="171" y="177" font-size="10" text-anchor="middle" fill="#33404d">console</text>';
      }
    }
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<rect x="30" y="40" width="140" height="140" rx="46" fill="#f6d2b2" stroke="#d9a982" stroke-width="2"/>' +
      '<circle cx="100" cy="125" r="3" fill="#d9a982"/>' +
      '<g class="incisions">' + inc + "</g></svg>";
  }

  function primerHTML(headingId, continueTarget) {
    var m = METHODS.map(function (x) {
      return '<button type="button" class="method" data-method="' + x.key + '" aria-pressed="false" aria-describedby="desc-' + headingId + "-" + x.key + '">' +
        bellySVG(x.key) + "<h3>" + esc(x.title) + '</h3><p class="desc" id="desc-' + headingId + "-" + x.key + '">' + esc(x.desc) + "</p></button>";
    }).join("");
    var buttons = continueTarget
      ? '<a class="btn" href="' + continueTarget + '" data-dialog-continue>Got it, show my result →</a><a class="btn secondary" href="#operate" data-dialog-close>Back to the patient</a>'
      : '<a class="btn" href="#operate">Back to the patient</a>';
    return '<div class="wrap primer fit-page"><h2 id="' + headingId + '">A robot doesn\'t operate on its own, and it isn\'t the only small-incision option.</h2>' +
      '<p class="lead">Hover over or tap each belly to see where the surgeon cuts.</p>' +
      '<div class="methods">' + m + '</div><div class="btn-row">' + buttons + "</div></div>";
  }

  function wireMethods(root) {
    $all(".method", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var on = !b.classList.contains("on");
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
    });
  }

  function renderHow() {
    nav("how"); setTitle("How surgery is done");
    app.innerHTML = primerHTML("how-title").replace("<h2 ", "<h1 ").replace("</h2>", "</h1>");
    wireMethods(app);
    fitPage($all(".method svg", app), 80);
  }

  function openPrimerDialog(target) {
    dialogBody.innerHTML = primerHTML("primer-dialog-title", target);
    wireMethods(dialogBody);
    $all("[data-dialog-continue], [data-dialog-close]", dialogBody).forEach(function (a) {
      a.addEventListener("click", function () { dialog.close(); });
    });
    if (typeof dialog.showModal === "function") dialog.showModal();
    else location.hash = target;
  }

  // ---------- result ----------
  var ICONS = {
    patient: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4" fill="#257de0"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z" fill="#257de0"/></svg>',
    hospital: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="15" rx="2" fill="#586473"/><path d="M10.5 9h3v3h3v3h-3v3h-3v-3h-3v-3h3z" fill="#fff"/></svg>',
    surgeon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="#00785f"/><path d="M7 5.5C8 3 16 3 17 5.5z" fill="#00785f"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z" fill="#00785f"/></svg>'
  };

  function renderResult(id, a) {
    var op = opById(id);
    if (!op) return renderOperate();
    if (!available(op, a)) { location.replace("#operate-" + id); return; }
    nav("operate");
    var r = op.results[a];
    var prev = lastResult && lastResult.id === id && lastResult.approach !== a ? opById(id).results[lastResult.approach] : null;
    var wasUnlocked = unlocked();
    markTried(id);
    lastResult = { id: id, approach: a };
    setTitle(r.headline);

    var sure = op.strength.map(function (s) {
      return "<li>" + strengthChip(s.level) + " " + esc(s.note) + "</li>";
    }).join("");

    var cards = ["patient", "hospital", "surgeon"].map(function (k) {
      var changed = prev && prev[k].text !== r[k].text;
      return '<article class="card' + (changed ? " changed" : "") + '"><div class="who">' + ICONS[k] + "<h2>" + k.charAt(0).toUpperCase() + k.slice(1) + "</h2>" +
        (changed ? '<span class="changed-flag">Changed</span>' : "") + '</div><div class="card-body"><p>' + esc(r[k].text) + '</p><div class="cite">' + citeLinks(r[k].src) + "</div></div></article>";
    }).join("");

    var others = APPROACH_ORDER.filter(function (x) { return x !== a; }).map(function (x) {
      var why = disabledReason(op, x) || (!op.results[x] ? "Not used for this operation." : null);
      if (why) return '<button type="button" class="approach-btn ' + x + '" aria-disabled="true" title="' + esc(why) + '"><span>' + swatch(x) + esc(S.approaches[x].label) + '</span><span class="why">&nbsp;Not offered</span></button>';
      return '<a class="approach-btn ' + x + '" href="#result-' + id + "-" + x + '" style="text-decoration:none"><span>' + swatch(x) + esc(S.approaches[x].label) + "</span></a>";
    }).join("");

    var chartSrc = op.charts ? op.charts[a] : null;
    var showChart = !!chartSrc;
    var chartClaim = (op.chartClaims && op.chartClaims[a]) || op.chartClaim;
    var std = op.standard;
    var stdTag = !std ? "" : std === a
      ? '<span class="std-pill">★ Standard method</span>'
      : '<span class="std-note">Standard method: <a href="#result-' + id + "-" + std + '">' + esc(S.approaches[std].label) + "</a></span>";
    var figure = showChart
      ? '<figure class="chart"><img src="' + esc(chartSrc) + '" alt="' + esc(op.chartAlt) + '" width="1200" height="750">' +
        (chartClaim ? '<figcaption><p><strong>What it shows:</strong> ' + esc(chartClaim) + "</p>" +
          (op.chartLimit ? '<p><strong>Limits:</strong> ' + esc(op.chartLimit) + "</p>" : "") + "</figcaption>" : "") + "</figure>"
      : "";
    app.innerHTML =
      '<div class="wrap result-page">' +
      '<div class="result-head"><a class="back small" href="#operate-' + id + '">← Operating room</a>' +
      '<span class="tag approach-tag ' + a + '">' + swatch(a) + esc(S.approaches[a].label) + "</span>" + stdTag + badge(r.verdict, r.verdictNote) + "</div>" +
      '<h1 id="result-title">' + esc(r.headline) + "</h1>" +
      '<div class="sure"><strong>How sure are we?</strong><ul>' + sure + "</ul></div>" +
      '<div class="result-grid' + (showChart ? "" : " no-chart") + '">' +
      figure +
      '<div class="result-side">' +
      '<div class="cards">' + cards + "</div>" +
      '<section class="switch" aria-labelledby="switch-title"><h2 id="switch-title">Try this operation another way</h2>' +
      '<div class="switcher">' + others + "</div></section>" +
      '<div class="btn-row"><a class="btn secondary" href="#operate">Pick another operation</a>' +
      (unlocked() ? '<a class="btn" href="#big-picture">See the big picture →</a>' : '<span class="small">Operations tried: ' + tried.length + " of " + S.operations.length + ". Try " + (S.bigPictureUnlockAfter - tried.length) + " more to unlock the big picture.</span>") + "</div>" +
      "</div></div></div>";

    fitResult();
    var img = $(".result-page .chart img", app);
    if (img && !img.complete) img.addEventListener("load", fitResult);
    if (!wasUnlocked && unlocked()) announce("The big picture is now unlocked.");
    if (prev) announce("Switched to " + S.approaches[a].label + ". Changed cards are highlighted.");
  }

  // On a laptop-sized window, shrink the chart just enough that the whole result screen fits without scrolling.
  function fitResult() {
    var img = $(".result-page .chart img", app);
    if (!img) return;
    img.style.maxHeight = "";
    if (window.innerWidth <= 900) return;
    var over = document.documentElement.scrollHeight - window.innerHeight;
    if (over > 0) img.style.maxHeight = Math.max(200, img.getBoundingClientRect().height - over - 2) + "px";
  }
  window.addEventListener("resize", fitResult);

  // The operating room page fits one laptop screen: if the page would scroll, the drawing
  // gets narrower (and so shorter). It picks the widest drawing that still fits.
  function fitRoom() {
    var room = $(".operate-page .room", app);
    if (!room) return;
    room.style.width = "";
    if (window.innerWidth <= 900) return;
    var fits = function () { return document.documentElement.scrollHeight <= window.innerHeight; };
    if (fits()) return;
    var hi = Math.floor(room.getBoundingClientRect().width), lo = 440;
    room.style.width = lo + "px";
    if (!fits()) return;
    while (hi - lo > 4) {
      var mid = Math.floor((lo + hi) / 2);
      room.style.width = mid + "px";
      if (fits()) lo = mid; else hi = mid;
    }
    room.style.width = lo + "px";
  }
  window.addEventListener("resize", fitRoom);

  // The same idea for the other pages: the given pictures get shorter until the page fits.
  var fitTargets = null, fitMin = 0;
  function fitPage(els, min) {
    fitTargets = els; fitMin = min;
    refit();
  }
  function refit() {
    var els = (fitTargets || []).filter(function (el) { return app.contains(el); });
    if (!els.length) return;
    var set = function (h) { els.forEach(function (el) { el.style.maxHeight = h; }); };
    set("");
    if (window.innerWidth <= 900) return;
    var fits = function () { return document.documentElement.scrollHeight <= window.innerHeight; };
    if (fits()) return;
    var hi = Math.floor(els[0].getBoundingClientRect().height), lo = fitMin;
    set(lo + "px");
    if (!fits()) return;
    while (hi - lo > 4) {
      var mid = Math.floor((lo + hi) / 2);
      set(mid + "px");
      if (fits()) lo = mid; else hi = mid;
    }
    set(lo + "px");
  }
  window.addEventListener("resize", refit);

  // ---------- big picture ----------
  function renderBigPicture() {
    nav("big-picture"); setTitle("The big picture");
    var W = 680, H = 500, L = 100, R = 640, T = 30, B = 420;
    function px(b) { return L + b * (R - L); }
    function py(c) { return B - c * (B - T); }
    var mx = px(0.5), my = py(0.5);
    var labelSide = { gallbladder: "below", ventral: "right", groin: "left", prostate: "right", bladder: "left", rectal: "left" };

    var colorFor = { open: "var(--open)", laparoscopic: "var(--lap)" };
    var dots = S.operations.map(function (op) {
      var x = px(op.map.benefit), y = py(op.map.cost);
      var done = tried.indexOf(op.id) > -1;
      var col = colorFor[op.replaces];
      var shape = op.replaces === "open"
        ? '<circle class="mark" cx="' + x + '" cy="' + y + '" r="11" stroke="' + col + '" fill="' + (done ? col : "#fff") + '"/>'
        : '<rect class="mark" x="' + (x - 10) + '" y="' + (y - 10) + '" width="20" height="20" transform="rotate(45 ' + x + " " + y + ')" stroke="' + col + '" fill="' + (done ? col : "#fff") + '"/>';
      var side = labelSide[op.id] || "right";
      var tx = side === "right" ? x + 18 : side === "left" ? x - 18 : x;
      var ty = side === "below" ? y + 34 : y + 5;
      var anchor = side === "right" ? "start" : side === "left" ? "end" : "middle";
      var src = S.sources[op.map.source];
      var tip = "<strong>" + esc(op.name) + "</strong><br>" + esc(op.map.key) + "<br><em>" + esc(src ? src.short : "") + "</em><br>Click to open.";
      return '<g class="map-dot" role="link" tabindex="0" data-op="' + op.id + '" data-tip="' + esc(tip) + '" aria-label="' + esc(op.name + ". Robot replaces " + (op.replaces === "open" ? "open surgery" : "laparoscopy") + ". " + op.map.key + ". Source: " + (src ? src.short : "") + (done ? ". Tried." : ". Not tried yet.")) + '">' +
        '<circle class="ring" cx="' + x + '" cy="' + y + '" r="18"/>' + shape +
        '<text x="' + tx + '" y="' + ty + '" text-anchor="' + anchor + '">' + esc(op.name) + "</text>" +
        '<circle cx="' + x + '" cy="' + y + '" r="22" fill="transparent"/></g>';
    }).join("");

    var svg =
      '<svg viewBox="0 0 ' + W + " " + H + '" role="group" aria-labelledby="map-title map-alt">' +
      '<title id="map-title">Evidence map</title><desc id="map-alt">Evidence map. Operations where the robot replaces open surgery fall in the \'worth it\' corner. Operations where it replaces laparoscopy fall in the \'costs more, no gain\' corner.</desc>' +
      '<rect x="' + L + '" y="' + T + '" width="' + (mx - L) + '" height="' + (my - T) + '" fill="#fdecea"/>' +
      '<rect x="' + mx + '" y="' + my + '" width="' + (R - mx) + '" height="' + (B - my) + '" fill="#e6f6ef"/>' +
      '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="none" stroke="#c9d3dd"/>' +
      '<line x1="' + mx + '" y1="' + T + '" x2="' + mx + '" y2="' + B + '" stroke="#c9d3dd" stroke-dasharray="4 4"/>' +
      '<line x1="' + L + '" y1="' + my + '" x2="' + R + '" y2="' + my + '" stroke="#c9d3dd" stroke-dasharray="4 4"/>' +
      '<g font-size="13" font-weight="700">' +
      '<text x="' + (L + 10) + '" y="' + (T + 20) + '" fill="#a12a1e">Costs more, no gain:</text><text x="' + (L + 10) + '" y="' + (T + 37) + '" fill="#a12a1e">keep laparoscopic</text>' +
      '<text x="' + (R - 10) + '" y="' + (B - 30) + '" text-anchor="end" fill="#0a6b44">Worth it:</text><text x="' + (R - 10) + '" y="' + (B - 13) + '" text-anchor="end" fill="#0a6b44">robot replaces open surgery</text>' +
      '<text x="' + (R - 10) + '" y="' + (T + 20) + '" text-anchor="end" fill="#586473">Helps patients, costs more</text>' +
      '<text x="' + (L + 10) + '" y="' + (B - 13) + '" fill="#586473">Costs less, no gain</text>' +
      "</g>" +
      // axes
      '<g font-size="13" fill="#586473">' +
      '<text x="' + L + '" y="' + (B + 22) + '">No better, or worse</text>' +
      '<text x="' + R + '" y="' + (B + 22) + '" text-anchor="end">Better</text>' +
      '<text x="' + ((L + R) / 2) + '" y="' + (B + 50) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#1d2733">Benefit to patients compared with the usual approach →</text>' +
      '<text x="' + (L - 10) + '" y="' + (B - 4) + '" text-anchor="end">Lower</text>' +
      '<text x="' + (L - 10) + '" y="' + (T + 12) + '" text-anchor="end">Higher</text>' +
      '<text transform="translate(' + (L - 30) + "," + ((T + B) / 2) + ') rotate(-90)" text-anchor="middle" font-size="15" font-weight="700" fill="#1d2733">Added cost to the hospital →</text>' +
      "</g>" + dots + "</svg>";

    app.innerHTML =
      '<div class="wrap fit-page bp-page">' +
      '<h1>The robot pays off where it replaces open surgery.</h1>' +
      '<p class="lead">Each mark is one operation done robotically. Hover over or tap a mark for its key number, and click it to open that operation.</p>' +
      '<div class="bp-grid"><div class="map-wrap">' + svg + "</div>" +
      '<div class="bp-side"><div class="legend" aria-label="Legend">' +
      '<span><svg width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="8" fill="var(--open)" stroke="var(--open)" stroke-width="3"/></svg>Circle: robot replaces open surgery</span>' +
      '<span><svg width="22" height="22" aria-hidden="true"><rect x="4" y="4" width="14" height="14" transform="rotate(45 11 11)" fill="var(--lap)" stroke="var(--lap)" stroke-width="3"/></svg>Diamond: robot replaces laparoscopy</span>' +
      '<span><svg width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="8" fill="#fff" stroke="#586473" stroke-width="3"/></svg>Outline: not tried yet · Filled: tried</span>' +
      "</div>" +
      '<p class="caption">Dot positions are ratings based on published studies, not a single measured number. Bladder surgery\'s cost position is the least certain, because it rests on fewer readmissions rather than a full cost study.</p>' +
      '<div class="btn-row"><a class="btn" href="#why">Next: Why use robots for routine surgery? →</a><a class="btn secondary" href="#operate">Back to the patient</a>' + resetButton() + "</div>" +
      "</div></div></div>";

    wireReset();
    fitPage($all(".bp-page .map-wrap svg", app), 260);
    $all(".map-dot", app).forEach(function (g) {
      var open = function () { hideTip(); location.hash = "#result-" + g.getAttribute("data-op") + "-robotic"; };
      var show = function () { showTip(g, g.getAttribute("data-tip"), true); };
      g.addEventListener("mouseenter", show);
      g.addEventListener("focus", show);
      g.addEventListener("mouseleave", hideTip);
      g.addEventListener("blur", hideTip);
      g.addEventListener("click", function (e) {
        // On touch screens the first tap shows the number; a second tap opens the operation.
        if (e.pointerType === "touch" && tooltip.getAttribute("data-for") !== g.getAttribute("data-op")) { show(); tooltip.setAttribute("data-for", g.getAttribute("data-op")); return; }
        open();
      });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  // ---------- why ----------
  function renderWhy() {
    nav("big-picture"); setTitle("Why use robots for routine surgery?");
    app.innerHTML =
      '<div class="wrap narrow fit-page why-page">' +
      "<h1>A robot is expensive to own, so hospitals keep it busy.</h1>" +
      '<p>Each robotic operation carries about $1,701 in equipment costs (<a href="#sources-childers2018">Childers &amp; Maggard-Gibbons, 2018</a>), so hospitals fill the robot\'s schedule with common operations.</p>' +
      '<div class="bignum" role="img" aria-label="Robotic groin hernia repair went from 0.7% of cases in 2012 to 28.8% in 2018, in 73 Michigan hospitals.">' +
      '<div><span class="n before">0.7%</span><span class="lbl">2012</span></div><span class="arrow" aria-hidden="true">→</span>' +
      '<div><span class="n">28.8%</span><span class="lbl">2018</span></div></div>' +
      '<p>In 73 Michigan hospitals, robotic groin hernia repair went from 0.7% to 28.8% of cases between 2012 and 2018 (<a href="#sources-sheetz2020">Sheetz et al., 2020</a>). Hospitals also buy robots to compete for patients (<a href="#sources-horn2022">Horn et al., 2022</a>).</p>' +
      '<div class="btn-row"><a class="btn" href="#ask">Next: what to ask your surgeon →</a></div></div>';
  }

  // ---------- ask ----------
  var QUESTIONS = [
    "Which approaches can be used for my operation?",
    "What does the evidence show for each?",
    "How many of these have you done robotically?"
  ];

  function renderAsk() {
    nav("ask"); setTitle("Ask your surgeon");
    app.innerHTML =
      '<div class="wrap narrow fit-page ask-page">' +
      "<h1>Before surgery, ask what the robot is replacing.</h1>" +
      "<p class=\"lead\">\"Robotic\" doesn't automatically mean better. The useful question is whether it beats the other small-incision option for your operation.</p>" +
      '<ol class="questions">' + QUESTIONS.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ol>" +
      '<div class="btn-row"><button type="button" class="btn" id="copy-q">Copy these questions</button>' +
      '<a class="btn secondary" href="#operate">Try another operation</a><a class="btn secondary" href="#sources">See the sources</a></div>' +
      '<p class="takeaway">' + esc(S.takeaway) + "</p></div>";

    var btn = $("#copy-q", app);
    btn.addEventListener("click", function () {
      var text = "Questions to ask my surgeon:\n" + QUESTIONS.map(function (q, i) { return (i + 1) + ". " + q; }).join("\n");
      var done = function (ok) {
        btn.textContent = ok ? "Copied ✓" : "Select and copy the questions above";
        announce(ok ? "Questions copied." : "Copy failed. Select the questions above to copy them.");
        setTimeout(function () { btn.textContent = "Copy these questions"; }, 2500);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else done(fallbackCopy(text));
    });
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  // ---------- sources ----------
  function renderSources(focusId) {
    nav("sources"); setTitle("Sources");
    var groups = S.sourceGroups.map(function (g) {
      return '<section class="src-group"><h2>' + esc(g.title) + '</h2><ul class="src-list">' + g.ids.map(function (id) {
        var s = S.sources[id]; if (!s) return "";
        return '<li id="src-' + id + '">' + (S.strength[s.strength] ? strengthChip(s.strength) : "") + s.apa +
          (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url) + "</a>" : "") + "</li>";
      }).join("") + "</ul></section>";
    }).join("");
    app.innerHTML =
      '<div class="wrap narrow"><h1>Sources</h1>' +
      '<p class="lead">Every study used on this site, grouped by operation. Labels show how sure we can be: <strong>Strong</strong> means randomized trials, <strong>Moderate</strong> means large hospital-record studies or reviews, and <strong>Limited</strong> means one hospital\'s records.</p>' +
      groups + '<div class="btn-row"><a class="btn" href="#operate">Back to the patient</a></div></div>';
    if (focusId) {
      var el = document.getElementById("src-" + focusId);
      if (el) { el.setAttribute("tabindex", "-1"); setTimeout(function () { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); el.style.background = "#fff8e1"; }, 50); }
    }
  }

  // ---------- tooltips ----------
  function showTip(el, html, isHtml) {
    if (isHtml) tooltip.innerHTML = html; else tooltip.textContent = html;
    tooltip.hidden = false;
    var r = el.getBoundingClientRect();
    var tw = tooltip.offsetWidth, th = tooltip.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), window.innerWidth - tw - 8);
    var top = r.top - th - 10;
    if (top < 8) top = r.bottom + 10;
    tooltip.style.left = left + "px"; tooltip.style.top = top + "px";
  }
  function hideTip() { tooltip.hidden = true; tooltip.removeAttribute("data-for"); }

  function wireLocked() {
    $all("[data-locked]", app).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); }); });
  }

  // ---------- router ----------
  // Views are plain hash names (#operate, #result-bladder-robotic, #sources-catto2022) so links
  // work the same on GitHub Pages, from a local file and inside a claude.ai artifact.
  function route() {
    hideTip();
    var h = location.hash.replace(/^#\/?/, "").replace(/\//g, "-") || "operate";
    if (dialog.open && !/^result-/.test(h)) dialog.close();
    var m, keepScroll = false;
    if ((m = h.match(/^operate-([a-z]+)$/))) { renderOperate(m[1]); keepScroll = true; }
    else if ((m = h.match(/^result-([a-z]+)-([a-z]+)$/))) renderResult(m[1], m[2]);
    else if ((m = h.match(/^sources-([a-z0-9]+)$/))) { renderSources(m[1]); keepScroll = true; }
    else if (h === "how") renderHow();
    else if (h === "big-picture") renderBigPicture();
    else if (h === "why") renderWhy();
    else if (h === "ask") renderAsk();
    else if (h === "sources") renderSources();
    else renderOperate();
    if (!keepScroll) focusMain();
  }

  // The skip link focuses the content without changing the view.
  $(".skip").addEventListener("click", function (e) { e.preventDefault(); focusMain(); });
  window.addEventListener("hashchange", route);
  window.addEventListener("scroll", hideTip, { passive: true });
  dialog.addEventListener("close", function () { dialogBody.innerHTML = ""; });
  route();
})();
