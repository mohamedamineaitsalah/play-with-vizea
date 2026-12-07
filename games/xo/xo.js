/* =========================================================
   ViZea XO — morpion contre l'IA (Facile / Difficile / Impossible)
   X = logo ViZea vert (carré), O = logo ViZea jaune (rond)
   ========================================================= */
(function () {
  "use strict";
  const A = window.VZAudio, st = A.store;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  // ---------- langues (même choix que ViZea Jump) ----------
  const L10N = {
    fr: {
      sub: "Aligne 3 logos ViZea avant l'IA.", easy: "Facile", hard: "Difficile", impossible: "Impossible",
      you: "Toi", ai: "IA", draws: "Égalités", yourTurn: "À toi de jouer", aiTurn: "L'IA réfléchit",
      win: "Tu as gagné ! 🎉", lose: "L'IA a gagné", draw: "Égalité !",
      winSub: "Bien joué, essaie le niveau au-dessus.", loseSub: "Pas de panique, prends ta revanche !", drawSub: "Personne ne lâche rien.",
      impSub: "En Impossible, l'IA ne perd jamais : une égalité est déjà une victoire.",
      again: "REJOUER", reset: "Remettre le score à zéro", streak: "🔥 Série : {n} victoire(s)", resetDone: "Score remis à zéro",
    },
    en: {
      sub: "Line up 3 ViZea logos before the AI does.", easy: "Easy", hard: "Hard", impossible: "Impossible",
      you: "You", ai: "AI", draws: "Draws", yourTurn: "Your turn", aiTurn: "The AI is thinking",
      win: "You win! 🎉", lose: "The AI wins", draw: "It's a draw!",
      winSub: "Nice one, try the next level up.", loseSub: "No worries, take your revenge!", drawSub: "Nobody gives an inch.",
      impSub: "In Impossible mode the AI never loses: a draw is already a win.",
      again: "PLAY AGAIN", reset: "Reset the score", streak: "🔥 Streak: {n} win(s)", resetDone: "Score reset",
    },
    ar: {
      sub: "صفّف 3 ديال اللوغوات ديال ViZea قبل الماكينة.", easy: "ساهل", hard: "صعيب", impossible: "مستحيل",
      you: "نتا", ai: "الماكينة", draws: "تعادل", yourTurn: "دورك نتا", aiTurn: "الماكينة كتفكر",
      win: "ربحتي! 🎉", lose: "الماكينة ربحات", draw: "تعادل!",
      winSub: "واعر، جرّب المستوى اللي فوق.", loseSub: "ما كاين مشكل، خود الثأر ديالك!", drawSub: "حتى واحد ما بغا يطيح.",
      impSub: "فـ مستحيل، الماكينة ما كتخسرش أبدا: التعادل راه ربح.",
      again: "عاود لعب", reset: "صفّر النتيجة", streak: "🔥 سلسلة: {n} ربح", resetDone: "النتيجة تصفّرات",
    },
  };
  let lang = st.get("vzj_lang", null);
  if (!L10N[lang]) { const nl = (navigator.language || "fr").toLowerCase(); lang = nl.startsWith("ar") ? "ar" : nl.startsWith("en") ? "en" : "fr"; }
  const t = (k, v) => { let s = L10N[lang][k] || ""; if (v) Object.keys(v).forEach((x) => (s = s.split("{" + x + "}").join(v[x]))); return s; };

  // ---------- pièces : logo ViZea vert (X) et jaune (O) ----------
  const logo = new Image();
  logo.src = "../../assets/img/logo-vizea.png";
  let pieceX = "", pieceO = "";
  function makePieces() {
    const S = 256;
    const cx = document.createElement("canvas"); cx.width = cx.height = S;
    cx.getContext("2d").drawImage(logo, 0, 0, 338, 338, 0, 0, S, S);
    pieceX = cx.toDataURL("image/png");

    const co = document.createElement("canvas"); co.width = co.height = S;
    const g = co.getContext("2d");
    g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.clip();
    g.fillStyle = "#121212"; g.fillRect(0, 0, S, S);
    g.drawImage(logo, 0, 0, 338, 338, S * 0.12, S * 0.12, S * 0.76, S * 0.76);
    g.restore();
    // le vert du logo devient jaune ViZea
    const id = g.getImageData(0, 0, S, S), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (gr > 60 && gr > r + 30 && gr > b + 30) { const k = gr / 215; d[i] = Math.min(255, 252 * k); d[i + 1] = Math.min(255, 255 * k); d[i + 2] = Math.min(255, 69 * k); }
    }
    g.putImageData(id, 0, 0);
    g.lineWidth = 10; g.strokeStyle = "#fcff45"; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); g.stroke();
    pieceO = co.toDataURL("image/png");
    $("#sc-x").src = pieceX; $("#sc-o").src = pieceO;
    render();
  }

  // ---------- état ----------
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  let board = Array(9).fill(null), turn = "X", over = false, starter = "X", busy = false;
  let level = st.get("vzx_level", "hard");
  if (!["easy", "hard", "impossible"].includes(level)) level = "hard";
  let scores = st.get("vzx_scores", {});
  let streak = 0;
  const sc = () => (scores[level] = scores[level] || { you: 0, ai: 0, draw: 0 });

  function winner(b) {
    for (const l of LINES) { const [a, c, d] = l; if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], line: l }; }
    return b.every(Boolean) ? { p: "draw" } : null;
  }

  // ---------- IA ----------
  function minimax(b, player, depth) {
    const w = winner(b);
    if (w) return w.p === "O" ? 10 - depth : w.p === "X" ? depth - 10 : 0;
    let best = player === "O" ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) if (!b[i]) {
      b[i] = player;
      const s = minimax(b, player === "O" ? "X" : "O", depth + 1);
      b[i] = null;
      best = player === "O" ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }
  function bestMove(b) {
    let best = -Infinity, moves = [];
    for (let i = 0; i < 9; i++) if (!b[i]) {
      b[i] = "O"; const s = minimax(b, "X", 1); b[i] = null;
      if (s > best) { best = s; moves = [i]; } else if (s === best) moves.push(i);
    }
    return moves[(Math.random() * moves.length) | 0];
  }
  function lineMove(b, who) { // case qui gagne (ou bloque) tout de suite
    for (const l of LINES) {
      const vals = l.map((i) => b[i]);
      if (vals.filter((v) => v === who).length === 2 && vals.includes(null)) return l[vals.indexOf(null)];
    }
    return null;
  }
  function aiPick() {
    const empty = board.map((v, i) => (v ? null : i)).filter((v) => v !== null);
    const rnd = () => empty[(Math.random() * empty.length) | 0];
    if (level === "impossible") return bestMove(board);
    if (level === "hard") {
      if (Math.random() < 0.55) return bestMove(board);
      const w = lineMove(board, "O"); if (w !== null) return w;
      const bl = lineMove(board, "X"); if (bl !== null) return bl;
      return rnd();
    }
    // facile : surtout au hasard, gagne parfois si c'est évident
    if (Math.random() < 0.35) { const w = lineMove(board, "O"); if (w !== null) return w; }
    return rnd();
  }

  // ---------- rendu ----------
  const cells = $$(".cell");
  function render() {
    cells.forEach((c, i) => {
      const v = board[i];
      const has = c.firstChild && c.firstChild.dataset && c.firstChild.dataset.v;
      if (v && has !== v) {
        c.innerHTML = "";
        const img = document.createElement("img");
        img.src = v === "X" ? pieceX : pieceO; img.alt = v; img.dataset.v = v; img.className = v === "X" ? "x" : "o";
        c.appendChild(img);
      } else if (!v && c.firstChild) c.innerHTML = "";
      c.disabled = over || busy || turn !== "X" || !!v;
    });
    const s = sc();
    $("#s-you").textContent = s.you; $("#s-ai").textContent = s.ai; $("#s-draw").textContent = s.draw;
    $(".sc-you").classList.toggle("turn", !over && turn === "X");
    $(".sc-ai").classList.toggle("turn", !over && turn === "O");
    const stt = $("#status");
    stt.classList.toggle("think", !over && turn === "O");
    stt.textContent = over ? "" : turn === "X" ? t("yourTurn") : t("aiTurn");
    $("#streak").textContent = streak >= 2 ? t("streak", { n: streak }) : "";
    $$("#levels button").forEach((b) => b.classList.toggle("on", b.dataset.level === level));
  }

  function play(i, who) {
    if (over || board[i]) return;
    board[i] = who;
    A.play(who === "X" ? "land" : "edge", 3);
    const w = winner(board);
    if (w) { finish(w); return; }
    turn = who === "X" ? "O" : "X";
    render();
    if (turn === "O") aiTurn();
  }
  function aiTurn() {
    busy = true; render();
    setTimeout(() => { busy = false; if (!over) play(aiPick(), "O"); }, 450 + Math.random() * 350);
  }

  function finish(w) {
    over = true;
    const s = sc();
    const title = $("#result-title"), sub = $("#result-sub");
    title.className = "result-title txt";
    if (w.p === "X") { s.you++; streak++; title.textContent = t("win"); title.classList.add("win"); sub.textContent = t("winSub"); A.play("milestone"); confetti(); }
    else if (w.p === "O") { s.ai++; streak = 0; title.textContent = t("lose"); title.classList.add("lose"); sub.textContent = level === "impossible" ? t("impSub") : t("loseSub"); A.play("fail"); }
    else { s.draw++; title.textContent = t("draw"); title.classList.add("draw"); sub.textContent = level === "impossible" ? t("impSub") : t("drawSub"); A.play("record"); }
    st.set("vzx_scores", scores);
    if (w.line) {
      w.line.forEach((i) => cells[i].classList.add("win"));
      const ctr = (i) => [50 + (i % 3) * 100, 50 + Math.floor(i / 3) * 100];
      const [a, b] = [ctr(w.line[0]), ctr(w.line[2])];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ex = (dx / len) * 34, ey = (dy / len) * 34;
      const seg = $("#win-seg");
      seg.setAttribute("x1", a[0] - ex); seg.setAttribute("y1", a[1] - ey); seg.setAttribute("x2", b[0] + ex); seg.setAttribute("y2", b[1] + ey);
      const wl = $("#win-line"); wl.setAttribute("class", "win-line show " + (w.p === "X" ? "x" : "o"));
    }
    $("#result").classList.add("show");
    render();
  }

  function newRound(keepStarter) {
    board = Array(9).fill(null); over = false; busy = false;
    if (!keepStarter) starter = starter === "X" ? "O" : "X"; // on alterne qui commence
    turn = starter;
    cells.forEach((c) => { c.classList.remove("win"); c.innerHTML = ""; });
    $("#win-line").setAttribute("class", "win-line");
    $("#result").classList.remove("show");
    render();
    if (turn === "O") aiTurn();
  }

  // ---------- confettis ----------
  const fxc = $("#fx"), fx = fxc.getContext("2d");
  let parts = [], fxOn = false;
  function confetti() {
    const W = (fxc.width = innerWidth), H = (fxc.height = innerHeight);
    const cols = ["#1ed760", "#fcff45", "#ffffff", "#7dffb0"];
    for (let i = 0; i < 140; i++) parts.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.45, vx: (Math.random() - 0.5) * 900, vy: -300 - Math.random() * 700, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[(Math.random() * 4) | 0], life: 2.6 + Math.random() });
    if (!fxOn) { fxOn = true; let last = performance.now(); const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      fx.clearRect(0, 0, fxc.width, fxc.height);
      parts = parts.filter((p) => (p.life -= dt) > 0 && p.y < fxc.height + 30);
      for (const p of parts) {
        p.vy += 900 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        fx.save(); fx.translate(p.x, p.y); fx.rotate(p.r); fx.globalAlpha = Math.min(1, p.life); fx.fillStyle = p.c; fx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fx.restore();
      }
      if (parts.length) requestAnimationFrame(step); else { fxOn = false; fx.clearRect(0, 0, fxc.width, fxc.height); }
    }; requestAnimationFrame(step); }
  }

  // ---------- langue ----------
  function applyLang() {
    document.documentElement.lang = lang;
    $("#app").classList.toggle("rtl", lang === "ar");
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("#lang-switch button").forEach((b) => { b.classList.toggle("on", b.dataset.lang === lang); b.setAttribute("aria-pressed", b.dataset.lang === lang); });
    render();
  }
  $$("#lang-switch button").forEach((b) => b.addEventListener("click", () => { lang = b.dataset.lang; st.set("vzj_lang", lang); A.play("click"); applyLang(); }));

  // ---------- contrôles ----------
  cells.forEach((c) => c.addEventListener("click", () => { if (!c.disabled && turn === "X") play(+c.dataset.i, "X"); }));
  $$("#levels button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.level === level) return;
    level = b.dataset.level; st.set("vzx_level", level); streak = 0; A.play("click");
    starter = "X"; newRound(true);
  }));
  $("#btn-again").addEventListener("click", () => { A.play("click"); newRound(false); });
  $("#btn-reset").addEventListener("click", () => {
    scores[level] = { you: 0, ai: 0, draw: 0 }; st.set("vzx_scores", scores); streak = 0; A.play("click"); render();
    const s = $("#status"); s.textContent = t("resetDone"); setTimeout(render, 1200);
  });
  const bMute = $("#btn-mute");
  const syncMute = () => bMute.classList.toggle("off", !A.musicOn && !A.sfxOn);
  bMute.addEventListener("click", () => {
    A.resume();
    const anyOn = A.musicOn || A.sfxOn;
    if (anyOn) { if (A.musicOn) A.toggleMusic(); if (A.sfxOn) A.toggleSfx(); } else { A.toggleMusic(); A.toggleSfx(); A.startMusic(); }
    syncMute();
  });

  // son dès le premier contact
  const unlock = ["pointerdown", "touchstart", "keydown", "click"];
  function unlockSound() { A.resume(); A.setMode("menu", 0); A.startMusic(); unlock.forEach((e) => window.removeEventListener(e, unlockSound, true)); }
  unlock.forEach((e) => window.addEventListener(e, unlockSound, { capture: true, passive: true }));

  if (location.hash === "#debug") window.__vzx = { get board() { return board; }, play, aiPick, bestMove, winner, newRound, setLevel: (l) => { level = l; }, get over() { return over; }, get turn() { return turn; } };

  // ---------- démarrage ----------
  A.setMode("menu", 0);
  try { A.resume(); A.startMusic(); } catch (e) { /* le son démarrera au premier geste */ }
  syncMute();
  applyLang();
  if (logo.complete && logo.naturalWidth) makePieces(); else logo.onload = makePieces;
  newRound(true);
})();
