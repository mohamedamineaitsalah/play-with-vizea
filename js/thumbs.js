/* =========================================================
   PLAY WITH VIZEA — images d'aperçu des jeux (dessinées en direct)
   ========================================================= */
(function () {
  "use strict";
  const G = "#1ed760", Y = "#fcff45", INK = "#1c1d1f", RED = "#ff3b5c", GOLD = "#f2cf1d";
  let yellowZ = null;

  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function background(g, W, H, glowX, glowY) {
    g.fillStyle = "#08090a"; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(glowX, glowY, 0, glowX, glowY, W * 0.75);
    gr.addColorStop(0, "rgba(30,215,96,0.28)"); gr.addColorStop(0.5, "rgba(30,215,96,0.06)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 4);
    [[-90, 60, 0.16], [60, 34, 0.1]].forEach(([y, th, a]) => {
      const lg = g.createLinearGradient(-W, 0, W, 0);
      lg.addColorStop(0, "rgba(30,215,96,0)"); lg.addColorStop(0.5, `rgba(30,215,96,${a})`); lg.addColorStop(1, "rgba(30,215,96,0)");
      g.fillStyle = lg; g.fillRect(-W, y - th / 2, W * 2, th);
    });
    g.restore();
    g.strokeStyle = "rgba(255,255,255,0.035)"; g.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
    for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
  }
  function vignette(g, W, H) {
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.55)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  function zTile(g, logo, x, y, s) { if (logo.complete && logo.naturalWidth) g.drawImage(logo, 0, 0, 338, 338, x - s / 2, y - s / 2, s, s); }
  function makeYellowZ(logo) {
    const S = 160, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d");
    g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.clip();
    g.fillStyle = "#121212"; g.fillRect(0, 0, S, S);
    g.drawImage(logo, 0, 0, 338, 338, S * 0.12, S * 0.12, S * 0.76, S * 0.76);
    g.restore();
    const id = g.getImageData(0, 0, S, S), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (gr > 60 && gr > r + 30 && gr > b + 30) { const k = gr / 215; d[i] = Math.min(255, 252 * k); d[i + 1] = Math.min(255, 255 * k); d[i + 2] = Math.min(255, 69 * k); }
    }
    g.putImageData(id, 0, 0);
    g.lineWidth = 7; g.strokeStyle = Y; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); g.stroke();
    return c;
  }

  // ---- ViZea Jump : cercles, balle et queue de comète ----
  function jump(g, W, H, logo) {
    background(g, W, H, W * 0.5, H * 0.45);
    if (logo.complete && logo.naturalWidth) { g.save(); g.globalAlpha = 0.1; g.drawImage(logo, 0, 0, 338, 338, W / 2 - 170, H / 2 - 150, 340, 340); g.restore(); }
    const rings = [[250, 330, 58], [360, 230, 54], [270, 128, 52], [370, 30, 50]];
    rings.forEach(([x, y, r], i) => {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = "rgba(0,0,0,0.3)"; g.fill();
      g.lineWidth = 4; g.strokeStyle = i === 0 ? "rgba(255,255,255,0.35)" : "#fff"; g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
    });
    // cercle actif + ligne jaune
    const [cx, cy, cr] = rings[1];
    g.save(); g.shadowColor = Y; g.shadowBlur = 16; g.strokeStyle = Y; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.arc(cx, cy, cr - 9, Math.PI * 0.2, Math.PI * 1.35); g.stroke(); g.restore();
    // visée
    const bx = cx - cr * Math.cos(0.6), by = cy - cr * Math.sin(0.6);
    g.setLineDash([8, 8]); g.strokeStyle = "rgba(242,207,29,0.85)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 70, by - 110); g.stroke(); g.setLineDash([]);
    // balle en vol avec queue de comète
    const fx = 300, fy = 150, ux = 0.45, uy = -0.9, L = 70, w0 = 9;
    const gr = g.createLinearGradient(fx, fy, fx - ux * L, fy - uy * L);
    gr.addColorStop(0, "rgba(255,236,130,0.95)"); gr.addColorStop(1, "rgba(242,150,29,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(fx - uy * w0, fy + ux * w0); g.lineTo(fx - ux * L, fy - uy * L); g.lineTo(fx + uy * w0, fy - ux * w0); g.closePath(); g.fill();
    g.save(); g.shadowColor = GOLD; g.shadowBlur = 18; g.beginPath(); g.arc(fx, fy, 11, 0, Math.PI * 2); g.fillStyle = "#111"; g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(fx, fy, 11, 0, Math.PI * 2); g.clip(); zTile(g, logo, fx, fy, 22); g.restore();
    g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy, 11, 0, Math.PI * 2); g.stroke();
    // petites étincelles
    g.fillStyle = "#fff"; [[240, 300], [262, 312], [228, 318], [252, 290]].forEach(([x, y]) => g.fillRect(x, y, 5, 5));
    // score + combo
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = 'italic 300 64px "Space Grotesk", sans-serif'; g.fillStyle = "#fff"; g.shadowColor = "rgba(30,215,96,0.6)"; g.shadowBlur = 20;
    g.fillText("1 320", 120, 70); g.shadowBlur = 0;
    rr(g, 96, 106, 48, 30, 8); g.fillStyle = Y; g.fill();
    g.font = '700 18px "Space Grotesk", sans-serif'; g.fillStyle = INK; g.fillText("x8", 120, 122);
    // Z rouge en bas
    const zr = g.createLinearGradient(0, H - 46, 0, H); zr.addColorStop(0, "rgba(255,40,70,0)"); zr.addColorStop(1, "rgba(160,0,30,0.8)");
    g.fillStyle = zr; g.fillRect(0, H - 46, W, 46);
    vignette(g, W, H);
  }

  // ---- ViZea XO : grille avec les logos vert et jaune ----
  function xo(g, W, H, logo) {
    background(g, W, H, W * 0.5, H * 0.5);
    if (!yellowZ && logo.complete && logo.naturalWidth) yellowZ = makeYellowZ(logo);
    const S = 290, x0 = (W - S) / 2, y0 = (H - S) / 2, gap = 10, cs = (S - gap * 4) / 3;
    rr(g, x0, y0, S, S, 24); g.fillStyle = "rgba(24,26,28,0.92)"; g.fill();
    g.lineWidth = 2; g.strokeStyle = "rgba(30,215,96,0.35)"; g.stroke();
    const board = ["X", "O", "", "", "X", "O", "O", "", "X"];
    const center = (i) => [x0 + gap + (i % 3) * (cs + gap) + cs / 2, y0 + gap + Math.floor(i / 3) * (cs + gap) + cs / 2];
    board.forEach((v, i) => {
      const [cx, cy] = center(i);
      rr(g, cx - cs / 2, cy - cs / 2, cs, cs, 14); g.fillStyle = "rgba(255,255,255,0.04)"; g.fill();
      g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,0.1)"; g.stroke();
      const s = cs * 0.72;
      if (v === "X") { g.save(); g.shadowColor = G; g.shadowBlur = 16; zTile(g, logo, cx, cy, s); g.restore(); }
      if (v === "O" && yellowZ) { g.save(); g.shadowColor = Y; g.shadowBlur = 16; g.drawImage(yellowZ, cx - s / 2, cy - s / 2, s, s); g.restore(); }
    });
    // ligne gagnante
    const [ax, ay] = center(0), [bx, by] = center(8);
    g.save(); g.strokeStyle = G; g.lineWidth = 8; g.lineCap = "round"; g.shadowColor = G; g.shadowBlur = 18;
    g.beginPath(); g.moveTo(ax - 22, ay - 22); g.lineTo(bx + 22, by + 22); g.stroke(); g.restore();
    // « XO »
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "italic 800 66px Dexperdy, sans-serif"; g.fillStyle = Y; g.shadowColor = "rgba(252,255,69,0.5)"; g.shadowBlur = 20;
    g.fillText("XO", W - 92, 72); g.shadowBlur = 0;
    // niveaux
    [["●", G], ["●", Y], ["●", RED]].forEach(([d, c], i) => { g.font = "22px sans-serif"; g.fillStyle = c; g.fillText(d, W - 118 + i * 26, 300); });
    vignette(g, W, H);
  }

  // ---- ViZea Catch : idées qui tombent + raquette ViZea ----
  function catchGame(g, W, H, logo) {
    background(g, W, H, W * 0.5, H * 0.3);
    const icon = (x, y, r, kind) => {
      g.save(); g.shadowColor = kind === "bad" ? RED : kind === "pu" ? Y : G; g.shadowBlur = 16;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
      if (kind === "bad") { g.fillStyle = "#1a0d10"; g.fill(); g.lineWidth = 4; g.strokeStyle = RED; g.stroke(); }
      else { g.fillStyle = kind === "pu" ? Y : G; g.fill(); }
      g.restore();
      g.fillStyle = kind === "bad" ? RED : INK; g.textAlign = "center"; g.textBaseline = "middle";
      return true;
    };
    icon(150, 90, 26, "good"); g.font = "800 26px sans-serif"; g.fillText("♥", 150, 92);
    icon(330, 150, 26, "good"); g.font = "800 24px sans-serif"; g.fillText("★", 330, 152);
    icon(470, 70, 26, "bad"); g.font = '800 17px "Space Grotesk", sans-serif'; g.fillText("404", 470, 71);
    icon(240, 210, 24, "good"); g.font = '800 26px "Space Grotesk", sans-serif'; g.fillText("#", 240, 211);
    icon(520, 200, 24, "pu"); g.font = '800 18px "Space Grotesk", sans-serif'; g.fillText("x2", 520, 201);
    // raquette
    const px = 330, py = 312, pw = 150, ph = 24;
    g.save(); g.shadowColor = G; g.shadowBlur = 22; rr(g, px - pw / 2, py - ph / 2, pw, ph, ph / 2); g.fillStyle = INK; g.fill(); g.restore();
    rr(g, px - pw / 2, py - ph / 2, pw, ph, ph / 2); g.lineWidth = 3; g.strokeStyle = G; g.stroke();
    g.save(); g.shadowColor = G; g.shadowBlur = 16; rr(g, px - 26, py - 30, 52, 52, 12); g.fillStyle = "#111"; g.fill(); g.restore();
    g.save(); rr(g, px - 26, py - 30, 52, 52, 12); g.clip(); zTile(g, logo, px, py - 4, 52); g.restore();
    // points flottants
    g.font = '800 26px "Space Grotesk", sans-serif'; g.fillStyle = G; g.fillText("+30", 400, 262);
    g.font = '800 22px "Space Grotesk", sans-serif'; g.fillStyle = Y; g.fillText("COMBO x3", 120, 300);
    vignette(g, W, H);
  }

  window.VZThumbs = {
    draw(canvas, kind, logo) {
      const g = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
      g.clearRect(0, 0, W, H);
      if (kind === "jump") jump(g, W, H, logo);
      else if (kind === "xo") xo(g, W, H, logo);
      else if (kind === "catch") catchGame(g, W, H, logo);
    },
  };
})();
