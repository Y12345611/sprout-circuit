const assert = require("node:assert/strict");
const E = require("./engine.js");

for (const definition of E.LEVELS) {
  const level = E.createLevel(definition);
  assert.equal(E.analyze(level.start, level).won, false);
  assert.equal(E.analyze(level.solution, level).won, true);
  assert.ok(E.minimumTurns(level.start, level.solution) > 0);
  const solved = [...level.start];
  for (let i = 0; i < solved.length; i++) {
    let turns = 0;
    while (solved[i] !== level.solution[i]) {
      assert.ok(turns++ < 4);
      solved[i] = E.rotate(solved[i]);
    }
  }
  assert.equal(E.analyze(solved, level).watered, definition.plants.length);
  assert.deepEqual(E.analyze(solved, level).leaks, []);
  const broken = [...solved];
  const first = E.DIRECTIONS.find(d => solved[level.source] & d.bit);
  const adjacent = E.neighbor(level.source, first, level.size);
  broken[adjacent] = 0;
  assert.equal(E.analyze(broken, level).won, false);
  assert.ok(E.analyze(broken, level).leaks.length > 0);
  console.log(definition.name + " OK, reference turns = " + E.minimumTurns(level.start, level.solution));
}
for (let mask = 0; mask < 16; mask++) {
  let rotated = mask;
  for (let n = 0; n < 4; n++) rotated = E.rotate(rotated);
  assert.equal(rotated, mask);
}
console.log("PASS: rotation, three solvable levels and blocked paths");
