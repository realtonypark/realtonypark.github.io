const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Load the banner's drawing math without its DOM wiring, which starts at the hotspots.
const source = fs.readFileSync(path.join(__dirname, "..", "assets", "tinkering-banner.js"), "utf8");
const domStart = source.indexOf("const hotspots");
assert.ok(domStart > 0, "banner script layout changed; update this test's cut point");
const banner = vm.runInNewContext(
  `${source.slice(0, domStart)}\n({ writerAction, reachFor, upperArm, forearm, writerOffset, duration })`,
  { Path2D: class {} },
);

test("the writer's near arm never stretches past its bones", () => {
  const { writerAction, reachFor, upperArm, forearm, writerOffset, duration } = banner;
  const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let seconds = 0; seconds < duration; seconds += 0.01) {
    const pose = writerAction(seconds);
    const target = [pose.left[0] - writerOffset, pose.left[1]];
    const { shoulder, elbow, wrist, hand } = reachFor(target, pose.leftDepth);
    assert.ok(length(shoulder, elbow) <= upperArm + 1e-6, `upper arm stretched at ${seconds.toFixed(2)}s`);
    assert.ok(length(elbow, wrist) <= forearm + 1e-6, `forearm stretched at ${seconds.toFixed(2)}s`);
    if (pose.holding) {
      assert.ok(length(hand, target) < 1, `hand lost the sheet at ${seconds.toFixed(2)}s`);
    }
  }
});
