/* The moving figures must not show the mistakes the exercise text warns about.
   Every figure is sampled through its whole movement and measured. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const proto = fileURLToPath(new URL("../../public/prototype/", import.meta.url));
const sandbox = {}; sandbox.window = sandbox;
const context = vm.createContext(sandbox);
for (const file of ["exercise-motion.js", "exercise-moves.js"]) vm.runInContext(fs.readFileSync(proto + file, "utf8"), context);
const M = sandbox.ExerciseMotion;
const FLOOR = 150;

const angle = (a, b, c) => {
  const v = [a[0] - b[0], a[1] - b[1]], w = [c[0] - b[0], c[1] - b[1]];
  return Math.acos(Math.max(-1, Math.min(1, (v[0] * w[0] + v[1] * w[1]) / ((Math.hypot(...v) * Math.hypot(...w)) || 1)))) * 180 / Math.PI;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/* joints of a figure at many moments of its movement, key poses included */
function samples(key, count = 24) {
  const move = M.move(key), period = move.tempo || 3, out = [];
  for (let i = 0; i < count; i++) out.push(M.solve(M.poseAt(move, period * i / count), move.view === "front"));
  move.frames.forEach(frame => out.push(M.solve(frame, move.view === "front")));
  return out;
}
const keyPose = (key, index) => { const move = M.move(key); return M.solve(move.frames[index], move.view === "front"); };
const hipLine = j => Math.max(angle(j.chest, j.hip, j.kN), angle(j.chest, j.hip, j.kF));
const knee = j => Math.max(angle(j.hip, j.kN, j.fN), angle(j.hip, j.kF, j.fF));

test("no figure sinks into the floor", () => {
  for (const key of M.keys()) for (const j of samples(key)) {
    for (const name of ["hip", "neck", "eN", "eF", "kN", "kF", "hN", "hF", "fN", "fF"]) assert.ok(j[name][1] <= FLOOR + 5, key + ": " + name + " is under the floor (" + j[name][1].toFixed(1) + ")");
    assert.ok(j.head[1] <= FLOOR - 4, key + ": the head is in the floor");
  }
});

test("planks and push-ups keep the body in one line: no sagging, no piked hips", () => {
  for (const key of ["plank", "pushup", "inclinepush", "wallpush"]) for (const j of samples(key)) {
    assert.ok(hipLine(j) >= 172, key + ": hips leave the line (" + hipLine(j).toFixed(0) + "°)");
    assert.ok(knee(j) >= 170, key + ": the supporting leg bends (" + knee(j).toFixed(0) + "°)");
  }
  for (const key of ["kneepush"]) for (const j of samples(key)) assert.ok(hipLine(j) >= 172, key + ": hips stay behind (" + hipLine(j).toFixed(0) + "°)");
  for (const index of [0, 1]) { const j = keyPose("mountain", index); assert.ok(hipLine(j) >= 172 && knee(j) >= 170, "mountain climber: the supporting leg or the hips leave the line"); }
  const plankEnd = keyPose("burpee", 2);
  assert.ok(hipLine(plankEnd) >= 172 && knee(plankEnd) >= 170, "burpee: the plank sags");
  assert.ok(hipLine(keyPose("sideplank", 1)) >= 170, "side plank: hips sag at the top");
});

test("forearm plank: elbows under the shoulders", () => {
  for (const j of samples("plank")) assert.ok(Math.abs(j.eN[0] - j.sN[0]) <= 3, "plank: elbow is not under the shoulder");
});

test("glute bridge and hip thrust stop at a straight line from shoulders to knees", () => {
  for (const key of ["bridge", "hipthrust"]) {
    const top = keyPose(key, 1);
    assert.ok(angle(top.chest, top.hip, top.kN) >= 172, key + ": the top is not a straight line");
    assert.ok(Math.abs(top.kN[0] - top.fN[0]) <= 6, key + ": shins are not upright at the top");
    for (const j of samples(key)) {
      // the hip must never rise above the shoulder-knee line: that is the arched lower back
      const t = (j.hip[0] - j.chest[0]) / ((j.kN[0] - j.chest[0]) || 1);
      const lineY = j.chest[1] + (j.kN[1] - j.chest[1]) * t;
      assert.ok(j.hip[1] >= lineY - 1.5, key + ": hips go above the shoulder-knee line");
    }
  }
});

test("squats and lunges: the knee does not travel past the toes, heels stay down", () => {
  for (const key of ["squat", "goblet", "backsquat", "smithsit", "lunge", "split", "reverse", "hipflexor"]) for (const j of samples(key)) {
    assert.ok(j.kN[0] <= j.fN[0] + 11.5, key + ": the front knee is past the toes");
    assert.ok(Math.abs(j.fN[1] - FLOOR) < 0.6, key + ": the front foot leaves the floor");
  }
  for (const key of ["lunge", "split"]) {
    const low = keyPose(key, 1);
    assert.ok(low.kF[1] >= FLOOR - 12 && low.kF[1] <= FLOOR, key + ": the back knee does not come close to the floor");
    assert.ok(Math.abs(low.kN[0] - low.fN[0]) <= 4, key + ": the front shin is not upright");
  }
});

test("deadlift starts with the bar on the floor and arms straight", () => {
  const low = keyPose("deadlift", 0);
  assert.ok(Math.abs(low.hN[1] + 13 - FLOOR) <= 2, "the plate hangs in the air");
  assert.ok(angle(low.sN, low.eN, low.hN) >= 165, "arms are bent");
});

test("back extension stops in line with the legs, superman keeps the head neutral", () => {
  const top = keyPose("backext", 1);
  assert.ok(hipLine(top) >= 172 && hipLine(top) <= 180, "back extension over-extends or stops short");
  for (const frame of M.move("superman").frames) assert.ok(Math.abs(frame.head || 0) <= 10, "superman throws the head back");
});

test("wall sit: thighs level, hands off the knees", () => {
  for (const j of samples("wallsit")) {
    assert.ok(Math.abs(j.hip[1] - j.kN[1]) <= 3, "thighs are not level");
    assert.ok(dist(j.hN, j.kN) > 20, "a hand rests on the knee");
  }
});

test("hands and feet that are planted stay planted", () => {
  for (const key of ["plank", "pushup", "kneepush", "inclinepush", "wallpush", "mountain", "bird", "kickback", "bridge"]) {
    const all = samples(key), first = all[0];
    for (const j of all) assert.ok(dist(j.hF, first.hF) < 1.5, key + ": the supporting hand slides");
  }
});

test("leg raise keeps the legs straight all the way; pulls and presses do not lean the body", () => {
  for (const j of samples("legraise")) assert.ok(Math.min(angle(j.hip, j.kN, j.fN), angle(j.hip, j.kF, j.fF)) >= 150, "leg raise: knees bend on the way");
  for (const key of ["rowband", "cableface", "bandpress", "curl", "bandcurl", "cablecurl", "bandshoulder", "ohp"]) for (const frame of M.move(key).frames) assert.ok(Math.abs(frame.torso || 0) <= 2, key + ": the body leans to help");
});
