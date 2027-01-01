'use strict';
// 301-es darts: körönként 3 nyíl, pontosan nullára kell kimenni.
Games.darts = {
  title: 'Darts 301',
  create(root, api) {
    const W = 400, H = 552, CX = 200, CY = 200, R = 160;
    const START = { x: 200, y: 495 };
    const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    const IDEAL = 2.0;   // ideális pöccintés: tábla-szélesség / másodperc (kisebb = könnyebb erősen dobni)

    const canvas = document.createElement('canvas');
    canvas.className = 'darts';
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    root.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const score = [301, 301];
    let turn = 0, thrown = 0, turnStart = 301, over = false;
    let stuck = [], flying = null, drag = null, frame = 0;

    function hit(x, y) {
      const d = Math.hypot(x - CX, y - CY) / R;
      if (d <= 0.06) return { points: 50, label: 'Bull 50' };
      if (d <= 0.14) return { points: 25, label: '25' };
      if (d > 1) return { points: 0, label: 'Mellé!' };
      const angle = (Math.atan2(x - CX, CY - y) * 180 / Math.PI + 360 + 9) % 360;
      const n = ORDER[Math.floor(angle / 18)];
      if (d >= 0.55 && d <= 0.66) return { points: n * 3, label: `Tripla ${n}` };
      if (d >= 0.89) return { points: n * 2, label: `Dupla ${n}` };
      return { points: n, label: String(n) };
    }

    function ring(r1, r2, i, color) {
      const a = (i * 18 - 99) * Math.PI / 180, b = a + Math.PI / 10;
      ctx.beginPath();
      ctx.arc(CX, CY, r2 * R, a, b);
      ctx.arc(CX, CY, r1 * R, b, a, true);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function circle(x, y, r, color) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function dart(x, y, color, size = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.strokeStyle = '#ddd';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 22); ctx.lineTo(11, 44); ctx.lineTo(0, 38); ctx.lineTo(-11, 44);
      ctx.fill();
      circle(0, 0, 3.5, '#fff');
      ctx.restore();
    }

    const colors = ['#ff5d73', '#4cc9f0'];

    function draw() {
      ctx.clearRect(0, 0, W, H);
      circle(CX, CY, R + 34, '#05060d');
      for (let i = 0; i < 20; i++) {
        const dark = i % 2 === 0;
        ring(0.14, 1, i, dark ? '#1b1b1f' : '#eadfc4');
        ring(0.55, 0.66, i, dark ? '#d7263d' : '#168a4a');
        ring(0.89, 1, i, dark ? '#d7263d' : '#168a4a');
      }
      circle(CX, CY, 0.14 * R, '#168a4a');
      circle(CX, CY, 0.06 * R, '#d7263d');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ORDER.forEach((n, i) => {
        const a = (i * 18 - 90) * Math.PI / 180;
        ctx.fillText(n, CX + Math.cos(a) * (R + 18), CY + Math.sin(a) * (R + 18));
      });
      stuck.forEach((s) => dart(s.x, s.y, colors[s.p]));
      if (over) return;
      if (flying) return;
      const pos = drag ? drag.now : START;
      if (api.canPlay(turn)) {
        ctx.fillStyle = '#a6abd0';
        ctx.font = '15px system-ui';
        ctx.fillText('↑ Pöccintsd fel az ujjaddal ↑', CX, H - 10);
        dart(pos.x, pos.y - 20, colors[turn], 1.3);
      }
    }

    function animate(s, done) {
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / 350));
        draw();
        dart(START.x + (s.x - START.x) * k,
             START.y + (s.y - START.y) * k - Math.sin(Math.PI * k) * 40,
             colors[s.p], 1.6 - 0.6 * k);
        if (k < 1) frame = requestAnimationFrame(step);
        else done();
      };
      frame = requestAnimationFrame(step);
    }

    function status() {
      api.scores(score[0], score[1]);
      api.turn(turn);
    }

    // Egy dobás feldolgozása (saját vagy az ellenféltől kapott)
    function apply({ x, y }) {
      if (over) return;
      if (flying) { cancelAnimationFrame(frame); flying = null; }
      if (thrown === 0) { stuck = []; turnStart = score[turn]; }
      const p = turn, h = hit(x, y), s = { x, y, p };
      const left = score[p] - h.points;
      thrown++;
      let text = `${h.label} (${h.points} pont)`;
      if (left < 0) {
        score[p] = turnStart;
        thrown = 3;
        text = `${h.label}: túl sok, a kör nem számít.`;
      } else score[p] = left;
      if (score[p] === 0) over = true;
      else if (thrown === 3) { turn = 1 - turn; thrown = 0; }

      flying = s;
      animate(s, () => {
        flying = null;
        stuck.push(s);
        status();
        api.message(over ? api.winText(p)
          : `${text} · ${api.turnText(turn)} (${3 - thrown} nyíl)`);
        draw();
      });
    }

    const point = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, t: e.timeStamp };
    };

    canvas.onpointerdown = (e) => {
      const p = point(e);
      if (over || flying || !api.canPlay(turn) || p.y < 390) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { first: p, now: p, trail: [p] };
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      drag.now = point(e);
      drag.trail.push(drag.now);
      draw();
    };
    canvas.onpointercancel = () => { drag = null; draw(); };
    canvas.onpointerup = (e) => {
      if (!drag) return;
      const end = point(e), { first, trail } = drag;
      drag = null;
      // sebesség az utolsó ~100 ms alapján
      const from = trail.find((p) => end.t - p.t <= 100) || trail[trail.length - 1];
      const dt = Math.max(16, end.t - from.t);
      const vx = (end.x - from.x) / dt, vy = (end.y - from.y) / dt;
      if (first.y - end.y < 40 || vy > -0.15) return draw();

      const speed = Math.hypot(vx, vy) * 1000 / W;
      const power = Math.max(-1.5, Math.min(1.5, Math.log(speed / IDEAL)));
      const slope = Math.max(-1, Math.min(1, vx / -vy));
      const jitter = () => (Math.random() - 0.5) * 16;
      api.send({
        x: CX + slope * (START.y - CY) * 0.8 + jitter(),
        y: CY - power * R * 0.9 + jitter(),
      });
    };

    status();
    api.message(`${api.turnText(0)} · alulról húzd felfelé a nyilat`);
    draw();
    return { apply, destroy: () => cancelAnimationFrame(frame) };
  },
};
