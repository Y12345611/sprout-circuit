(function (root) {
  "use strict";
  const DIRECTIONS = [
    { bit: 1, opposite: 4, dr: -1, dc: 0 },
    { bit: 2, opposite: 8, dr: 0, dc: 1 },
    { bit: 4, opposite: 1, dr: 1, dc: 0 },
    { bit: 8, opposite: 2, dr: 0, dc: -1 }
  ];
  const LEVELS = [
    { name: "First bloom", size: 3, source: 0, plants: [8], paths: [[0,1,4,7,8]], seed: 1 },
    { name: "Garden forks", size: 4, source: 0, plants: [3,15], paths: [[0,1,5,9,10,11,15],[5,6,2,3]], seed: 2 },
    { name: "The glasshouse", size: 5, source: 0, plants: [9,22,24], paths: [[0,1,6,7,8,13,18,19,24],[6,11,16,21,22],[8,3,4,9]], seed: 3 }
  ];
  function rotate(mask) {
    return ((mask << 1) & 15) | (mask >> 3);
  }
  function neighbor(index, direction, size) {
    const row = Math.floor(index / size) + direction.dr;
    const col = index % size + direction.dc;
    return row < 0 || row >= size || col < 0 || col >= size ? -1 : row * size + col;
  }
  function createLevel(definition) {
    const {size, source, plants, paths, seed} = definition;
    const solution = Array(size * size).fill(0);
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i];
        const direction = DIRECTIONS.find(d => neighbor(a, d, size) === b);
        if (!direction) throw new Error("Level path has a nonadjacent edge");
        solution[a] |= direction.bit;
        solution[b] |= direction.opposite;
      }
    }
    const fixed = new Set([source, ...plants]);
    const start = solution.map((mask, index) => {
      if (fixed.has(index) || !mask) return mask;
      const turns = (index * 7 + seed) % 4;
      for (let i = 0; i < turns; i++) mask = rotate(mask);
      return mask;
    });
    if (analyze(start, definition).won) {
      const i = start.findIndex((mask, cell) => mask && !fixed.has(cell) && rotate(mask) !== mask);
      if (i < 0) throw new Error("A puzzle needs a rotatable tile");
      start[i] = rotate(start[i]);
    }
    return {...definition, fixed, start, solution};
  }
  function analyze(masks, level) {
    const wet = new Set([level.source]);
    const leaks = [];
    const queue = [level.source];
    for (let p = 0; p < queue.length; p++) {
      const cell = queue[p];
      for (const direction of DIRECTIONS) {
        if (!(masks[cell] & direction.bit)) continue;
        const adjacent = neighbor(cell, direction, level.size);
        if (adjacent < 0 || !(masks[adjacent] & direction.opposite)) {
          leaks.push(cell);
        } else if (!wet.has(adjacent)) {
          wet.add(adjacent);
          queue.push(adjacent);
        }
      }
    }
    const watered = level.plants.filter(i => wet.has(i)).length;
    return {wet, leaks, watered, won: watered === level.plants.length && leaks.length === 0};
  }
  function minimumTurns(start, solution) {
    return start.reduce((total, mask, i) => {
      let turns = 0;
      while (mask !== solution[i] && turns < 4) {
        mask = rotate(mask);
        turns++;
      }
      if (mask !== solution[i]) throw new Error("Unsolvable tile orientation");
      return total + turns;
    }, 0);
  }
  const api = {LEVELS, DIRECTIONS, rotate, neighbor, createLevel, analyze, minimumTurns};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SproutEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
