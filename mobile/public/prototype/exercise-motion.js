/* One moving figure per exercise.
   A figure is a small skeleton: hip, spine, two arms, two legs. Each exercise names two or more
   key poses by where the hips, hands and feet are; elbows and knees are solved from limb lengths,
   so limbs never stretch. The same clock drives every figure, so re-drawing a screen does not
   restart the movement. This is a guide to direction and range, not a medical demonstration. */
(function (root) {
  const LEN = { torso: 46, upper: 22, fore: 20, thigh: 30, shin: 30, foot: 11, head: 9, neck: 4 };
  const GROUND = 150;
  const RAD = Math.PI / 180;

  function reach(ax, ay, tx, ty, l1, l2, side) {
    let dx = tx - ax, dy = ty - ay;
    let d = Math.hypot(dx, dy) || 0.001;
    const max = l1 + l2 - 0.05, min = Math.abs(l1 - l2) + 0.05;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    if (d < min) { dx *= min / d; dy *= min / d; d = min; }
    const base = Math.atan2(dy, dx);
    const cos = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    const angle = base + side * Math.acos(cos);
    return { mid: [ax + l1 * Math.cos(angle), ay + l1 * Math.sin(angle)], end: [ax + dx, ay + dy] };
  }

  /* Standing, facing right: hands by the sides, feet under the hips. */
  const STAND = { hip: [100, 90], torso: 0, head: 0, hN: [102, 91], hF: [98, 91], fN: [103, 150], fF: [97, 150], en: 1, ef: 1, kn: -1, kf: -1, toeN: 0, toeF: 0 };
  /* Standing, facing the viewer: N is the right side of the picture. */
  const FRONT = { hip: [100, 90], torso: 0, head: 0, hN: [118, 90], hF: [82, 90], fN: [110, 150], fF: [90, 150], en: -1, ef: 1, kn: -1, kf: 1, toeN: 0, toeF: 0 };

  function solve(pose, front) {
    const hip = pose.hip;
    const lean = pose.torso * RAD;
    const ux = Math.sin(lean), uy = -Math.cos(lean);
    const neck = [hip[0] + ux * LEN.torso, hip[1] + uy * LEN.torso];
    const tilt = (pose.torso + (pose.head || 0)) * RAD;
    const head = [neck[0] + Math.sin(tilt) * (LEN.neck + LEN.head), neck[1] - Math.cos(tilt) * (LEN.neck + LEN.head)];
    const px = -uy, py = ux;
    const sw = front ? 13 : 0, hw = front ? 8 : 0;
    const chest = [hip[0] + ux * (LEN.torso - 5), hip[1] + uy * (LEN.torso - 5)];
    const sN = [chest[0] + px * sw, chest[1] + py * sw], sF = [chest[0] - px * sw, chest[1] - py * sw];
    const pN = [hip[0] + px * hw, hip[1] + py * hw], pF = [hip[0] - px * hw, hip[1] - py * hw];
    const armN = reach(sN[0], sN[1], pose.hN[0], pose.hN[1], LEN.upper, LEN.fore, pose.en);
    const armF = reach(sF[0], sF[1], pose.hF[0], pose.hF[1], LEN.upper, LEN.fore, pose.ef);
    const legN = reach(pN[0], pN[1], pose.fN[0], pose.fN[1], LEN.thigh, LEN.shin, pose.kn);
    const legF = reach(pF[0], pF[1], pose.fF[0], pose.fF[1], LEN.thigh, LEN.shin, pose.kf);
    const toe = (ankle, deg, flip) => [ankle[0] + Math.cos(deg * RAD) * LEN.foot * flip, ankle[1] + Math.sin(deg * RAD) * LEN.foot];
    return {
      hip: hip, neck: neck, head: head, chest: chest, sN: sN, sF: sF, pN: pN, pF: pF,
      eN: armN.mid, hN: armN.end, eF: armF.mid, hF: armF.end,
      kN: legN.mid, fN: legN.end, kF: legF.mid, fF: legF.end,
      tN: toe(legN.end, pose.toeN || 0, front ? 0.55 : 1), tF: toe(legF.end, pose.toeF || 0, front ? -0.55 : 1)
    };
  }

  function blend(a, b, t) {
    const out = {};
    for (const key of Object.keys(a)) {
      const from = a[key], to = b[key];
      if (key === "pivot") { if (to) out.pivot = from; continue; }
      if (key === "arc") { out.arc = from; continue; }
      if (Array.isArray(from)) out[key] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      else if (key === "en" || key === "ef" || key === "kn" || key === "kf") out[key] = t < 0.5 ? from : to;
      else out[key] = from + (to - from) * t;
    }
    /* A body that turns around a fixed point (toes in a push-up, knees in a knee push-up) keeps its
       length on the way: the hip travels on an arc, not on a straight chord, so the legs do not bend. */
    if (a.pivot && b.pivot && a.pivot[0] === b.pivot[0] && a.pivot[1] === b.pivot[1]) {
      const c = a.pivot;
      const r0 = Math.hypot(a.hip[0] - c[0], a.hip[1] - c[1]), r1 = Math.hypot(b.hip[0] - c[0], b.hip[1] - c[1]);
      const g0 = Math.atan2(a.hip[1] - c[1], a.hip[0] - c[0]), g1 = Math.atan2(b.hip[1] - c[1], b.hip[0] - c[0]);
      const r = r0 + (r1 - r0) * t, g = g0 + (g1 - g0) * t;
      out.hip = [c[0] + Math.cos(g) * r, c[1] + Math.sin(g) * r];
    }
    /* A straight limb that swings (a leg raise) keeps its length: the foot goes around the hip. */
    if (a.arc && b.arc) for (const key of a.arc) {
      const r0 = Math.hypot(a[key][0] - a.hip[0], a[key][1] - a.hip[1]), r1 = Math.hypot(b[key][0] - b.hip[0], b[key][1] - b.hip[1]);
      const g0 = Math.atan2(a[key][1] - a.hip[1], a[key][0] - a.hip[0]);
      let g1 = Math.atan2(b[key][1] - b.hip[1], b[key][0] - b.hip[0]);
      if (g1 - g0 > Math.PI) g1 -= 2 * Math.PI; else if (g0 - g1 > Math.PI) g1 += 2 * Math.PI;
      const r = r0 + (r1 - r0) * t, g = g0 + (g1 - g0) * t;
      out[key] = [out.hip[0] + Math.cos(g) * r, out.hip[1] + Math.sin(g) * r];
    }
    return out;
  }

  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  function poseAt(move, seconds) {
    const frames = move.frames;
    const period = move.tempo || 3;
    const phase = ((seconds % period) + period) % period / period;
    if (move.loop === "cycle") {
      const span = phase * frames.length;
      const index = Math.floor(span) % frames.length;
      return blend(frames[index], frames[(index + 1) % frames.length], move.smooth === false ? ease(span - Math.floor(span)) : span - Math.floor(span));
    }
    // there and back, with a short hold at both ends
    const steps = (frames.length - 1) * 2;
    const hold = 0.12;
    const span = phase * steps;
    let index = Math.floor(span);
    let local = span - index;
    local = local < hold ? 0 : local > 1 - hold ? 1 : (local - hold) / (1 - 2 * hold);
    local = ease(local);
    if (index >= steps) index = steps - 1;
    if (index < frames.length - 1) return blend(frames[index], frames[index + 1], local);
    const back = steps - index;
    return blend(frames[back], frames[back - 1], local);
  }

  const P = point => point[0].toFixed(1) + " " + point[1].toFixed(1);
  const limb = (a, b, c) => "M" + P(a) + " L" + P(b) + " L" + P(c);

  function pointOf(ref, joints) {
    if (Array.isArray(ref)) return ref;
    if (ref === "hands") return [(joints.hN[0] + joints.hF[0]) / 2, (joints.hN[1] + joints.hF[1]) / 2];
    if (ref === "feet") return [(joints.fN[0] + joints.fF[0]) / 2, (joints.fN[1] + joints.fF[1]) / 2];
    return joints[ref] || [0, 0];
  }

  /* Things around the figure. Fixed ones are drawn once; ones tied to a hand or foot move with it. */
  function propMarkup(prop, joints) {
    const at = ref => pointOf(ref, joints);
    if (prop.t === "rect") return '<rect class="mx-prop' + (prop.soft ? " soft" : "") + '" x="' + prop.x + '" y="' + prop.y + '" width="' + prop.w + '" height="' + prop.h + '" rx="' + (prop.r == null ? 3 : prop.r) + '"/>';
    if (prop.t === "line") { const a = at(prop.a), b = at(prop.b); return '<path class="mx-line' + (prop.kind ? " " + prop.kind : "") + '" d="M' + P(a) + " L" + P(b) + '"/>'; }
    if (prop.t === "circle") { const c = at(prop.at); return '<circle class="mx-prop' + (prop.kind ? " " + prop.kind : "") + '" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + prop.r + '"/>'; }
    if (prop.t === "db") {
      // a dumbbell lies across the hand, seen from the side as a short bar with two heads
      const c = at(prop.at); const w = prop.w || 7; const turn = prop.up ? [0, 1] : [1, 0];
      const a = [c[0] - turn[0] * w, c[1] - turn[1] * w], b = [c[0] + turn[0] * w, c[1] + turn[1] * w];
      return '<path class="mx-line bar" d="M' + P(a) + " L" + P(b) + '"/><circle class="mx-prop weight" cx="' + a[0].toFixed(1) + '" cy="' + a[1].toFixed(1) + '" r="4.2"/><circle class="mx-prop weight" cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="4.2"/>';
    }
    if (prop.t === "plate") { const c = at(prop.at); return '<circle class="mx-prop weight" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (prop.r || 11) + '"/><circle class="mx-hub" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="2.4"/>'; }
    if (prop.t === "barbell") {
      // seen from the front: a long bar through both hands
      const a = at("hN"), b = at("hF"); const dx = a[0] - b[0], dy = a[1] - b[1]; const d = Math.hypot(dx, dy) || 1; const ex = dx / d * 16, ey = dy / d * 16;
      const r = [a[0] + ex, a[1] + ey], l = [b[0] - ex, b[1] - ey];
      return '<path class="mx-line bar" d="M' + P(l) + " L" + P(r) + '"/><rect class="mx-prop weight" x="' + (r[0] - 3).toFixed(1) + '" y="' + (r[1] - 10).toFixed(1) + '" width="6" height="20" rx="2"/><rect class="mx-prop weight" x="' + (l[0] - 3).toFixed(1) + '" y="' + (l[1] - 10).toFixed(1) + '" width="6" height="20" rx="2"/>';
    }
    if (prop.t === "pad") { const c = at(prop.at); return '<circle class="mx-prop pad" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (prop.r || 5) + '"/>'; }
    return "";
  }

  const moving = prop => prop.t === "db" || prop.t === "plate" || prop.t === "barbell" || prop.t === "pad" || (prop.t === "line" && (!Array.isArray(prop.a) || !Array.isArray(prop.b))) || (prop.t === "circle" && !Array.isArray(prop.at));

  function figureMarkup(move, joints, front) {
    const focus = move.focus || [];
    const cls = (name, far) => "mx-limb" + (far ? " far" : "") + (focus.includes(name) ? " work" : "");
    const foot = (ankle, toe, far) => '<path class="mx-foot' + (far ? " far" : "") + '" d="M' + P(ankle) + " L" + P(toe) + '"/>';
    const props = move.props || [];
    const back = props.filter(prop => prop.back && moving(prop)).map(prop => propMarkup(prop, joints)).join("");
    const over = props.filter(prop => !prop.back && moving(prop)).map(prop => propMarkup(prop, joints)).join("");
    const torso = '<path class="mx-torso' + (focus.includes("core") ? " work" : "") + '" d="M' + P(joints.hip) + " L" + P(joints.chest) + '"/>';
    const shoulders = front ? '<path class="mx-torso thin' + (focus.includes("core") ? " work" : "") + '" d="M' + P(joints.sF) + " L" + P(joints.sN) + " M" + P(joints.pF) + " L" + P(joints.pN) + '"/>' : "";
    const head = '<circle class="mx-head" cx="' + joints.head[0].toFixed(1) + '" cy="' + joints.head[1].toFixed(1) + '" r="' + LEN.head + '"/>';
    return back
      + '<path class="' + cls("armF", !front) + '" d="' + limb(joints.sF, joints.eF, joints.hF) + '"/>'
      + '<path class="' + cls("legF", !front) + '" d="' + limb(joints.pF, joints.kF, joints.fF) + '"/>' + foot(joints.fF, joints.tF, !front)
      + torso + shoulders + head
      + '<path class="' + cls("legN", false) + '" d="' + limb(joints.pN, joints.kN, joints.fN) + '"/>' + foot(joints.fN, joints.tN, false)
      + '<path class="' + cls("armN", false) + '" d="' + limb(joints.sN, joints.eN, joints.hN) + '"/>'
      + over;
  }

  function shadowMarkup(joints) {
    const xs = [joints.fN[0], joints.fF[0], joints.hip[0], joints.head[0], joints.hN[0]];
    const left = Math.min.apply(null, xs), right = Math.max.apply(null, xs);
    return '<ellipse class="mx-shadow" cx="' + ((left + right) / 2).toFixed(1) + '" cy="' + (GROUND + 3) + '" rx="' + Math.max(22, (right - left) / 2 + 8).toFixed(1) + '" ry="4.5"/>';
  }

  function frameMarkup(move, seconds) {
    const front = move.view === "front";
    const joints = solve(poseAt(move, seconds), front);
    return shadowMarkup(joints) + figureMarkup(move, joints, front);
  }

  function staticMarkup(move) {
    const joints = solve(move.frames[0], move.view === "front");
    return (move.props || []).filter(prop => !moving(prop)).map(prop => propMarkup(prop, joints)).join("");
  }

  const MOVES = {};
  const ALIAS = {};

  function resolve(key) {
    if (MOVES[key]) return MOVES[key];
    if (ALIAS[key] && MOVES[ALIAS[key]]) return MOVES[ALIAS[key]];
    return MOVES.walk || null;
  }

  function html(key, options) {
    const move = resolve(key);
    if (!move) return "";
    const opts = options || {};
    const label = "Анімована схема вправи" + (opts.name ? ": " + opts.name : "");
    return '<div class="mx-demo' + (opts.compact ? " compact" : "") + '" role="img" aria-label="' + label.replace(/"/g, "&quot;") + '" data-motion="' + String(key).replace(/"/g, "") + '">'
      + '<svg viewBox="0 0 200 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="mx-ground" d="M14 ' + (GROUND + 3) + ' H186"/>'
      + '<g class="mx-static">' + staticMarkup(move) + '</g><g class="mx-live">' + frameMarkup(move, (move.tempo || 3) * 0.25) + "</g></svg>"
      + (move.note ? '<span class="mx-tag">' + move.note + "</span>" : "")
      + "</div>";
  }

  let running = false;
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function tick(now) {
    const nodes = document.querySelectorAll(".mx-demo[data-motion]");
    if (!nodes.length) { running = false; return; }
    const seconds = now / 1000;
    nodes.forEach(node => {
      const move = resolve(node.dataset.motion);
      const live = node.querySelector(".mx-live");
      if (!move || !live) return;
      const rect = node.getBoundingClientRect();
      if (rect.bottom < -40 || rect.top > (root.innerHeight || 900) + 40 || rect.width === 0) return;
      live.innerHTML = frameMarkup(move, seconds);
    });
    root.requestAnimationFrame(tick);
  }

  function wake() {
    if (running || still || typeof root.requestAnimationFrame !== "function") return;
    if (!document.querySelector(".mx-demo[data-motion]")) return;
    running = true;
    root.requestAnimationFrame(tick);
  }

  if (typeof MutationObserver === "function" && typeof document !== "undefined") {
    const start = () => { new MutationObserver(wake).observe(document.body, { childList: true, subtree: true }); wake(); };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") wake(); });
  }

  /* pose(base, changes): a key pose is the base stance with only the moved parts named. */
  const pose = (base, changes) => Object.assign({}, base, changes || {});

  root.ExerciseMotion = { solve: solve, poseAt: poseAt, LEN: LEN, html: html, define: (key, move) => { MOVES[key] = move; }, alias: (key, target) => { ALIAS[key] = target; }, has: key => !!(MOVES[key] || (ALIAS[key] && MOVES[ALIAS[key]])), keys: () => Object.keys(MOVES), frame: (key, t) => { const move = resolve(key); return move ? staticMarkup(move) + frameMarkup(move, t) : ""; }, move: resolve, pose: pose, STAND: STAND, FRONT: FRONT, GROUND: GROUND, wake: wake };
})(typeof window !== "undefined" ? window : globalThis);
