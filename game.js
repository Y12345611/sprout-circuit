(() => {
  "use strict";
  const E = window.SproutEngine;
  const $ = id => document.getElementById(id);
  const boards = E.LEVELS.map(E.createLevel);
  const board = $("board");
  const levelButtons = $("levels");
  const STORAGE_KEY = "sprout-circuit-v1";
  function loadHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  }
  const history = loadHistory();
  let levelIndex = 0, masks, moves, hints, undos, stack, started, won;
  let hinted = -1, soundEnabled = false, audioContext;
  function sound(kind) {
    if (!soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioContext ||= new Ctx();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      const time = audioContext.currentTime;
      oscillator.frequency.setValueAtTime(kind === "win" ? 523 : 360, time);
      oscillator.frequency.exponentialRampToValueAtTime(kind === "win" ? 784 : 410, time + .1);
      gain.gain.setValueAtTime(.045, time);
      gain.gain.exponentialRampToValueAtTime(.001, time + .15);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(time);
      oscillator.stop(time + .16);
    } catch {}
  }
  const current = () => boards[levelIndex];
  function renderLevels() {
    levelButtons.replaceChildren();
    boards.forEach((level, i) => {
      const button = document.createElement("button");
      button.textContent = i + 1;
      button.classList.toggle("active", i === levelIndex);
      button.classList.toggle("completed", history.some(r => r.levelId === i + 1));
      button.setAttribute("aria-current", i === levelIndex ? "true" : "false");
      button.setAttribute("aria-label", "Play " + level.name);
      button.onclick = () => start(i);
      levelButtons.append(button);
    });
  }
  function start(index) {
    levelIndex = index;
    const level = current();
    masks = [...level.start];
    moves = hints = undos = 0;
    stack = [];
    started = performance.now();
    won = false;
    hinted = -1;
    $("level-number").textContent = "Garden " + (index + 1) + " of " + boards.length;
    $("level-title").textContent = level.name;
    board.style.setProperty("--cols", level.size);
    renderLevels();
    render();
  }
  function render(focusIndex = -1) {
    const level = current();
    const state = E.analyze(masks, level);
    board.replaceChildren();
    masks.forEach((mask, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.dataset.cell = index;
      const isSource = index === level.source;
      const isPlant = level.plants.includes(index);
      const fixed = level.fixed.has(index);
      const row = Math.floor(index / level.size) + 1;
      const col = index % level.size + 1;
      tile.classList.toggle("empty", !mask);
      tile.classList.toggle("fixed", fixed);
      tile.classList.toggle("wet", state.wet.has(index));
      tile.classList.toggle("leaking", state.leaks.includes(index));
      tile.classList.toggle("hinted", hinted === index);
      tile.disabled = !mask || fixed;
      tile.setAttribute("aria-label", "Row " + row + ", column " + col + ": " +
        (isSource ? "water source" : isPlant ? (state.wet.has(index) ? "watered flower" : "flower") : mask ? "pipe" : "soil") +
        (state.leaks.includes(index) ? ", leaking" : ""));
      if (mask) {
        E.DIRECTIONS.forEach((direction, port) => {
          if (mask & direction.bit) {
            const pipe = document.createElement("span");
            pipe.className = "pipe " + ["up","right","down","left"][port];
            pipe.setAttribute("aria-hidden", "true");
            tile.append(pipe);
          }
        });
        const hub = document.createElement("span");
        hub.className = "hub";
        tile.append(hub);
        if (isSource || isPlant) {
          const symbol = document.createElement("span");
          symbol.className = "symbol";
          symbol.textContent = isSource ? "💧" : state.wet.has(index) ? "🌼" : "🌱";
          tile.append(symbol);
        }
        if (!fixed) tile.onclick = () => turn(index);
      }
      board.append(tile);
    });
    $("flowers").textContent = state.watered + " / " + level.plants.length;
    $("moves").textContent = moves;
    $("leaks").textContent = state.leaks.length;
    $("undo").disabled = stack.length === 0 || won;
    $("hint").disabled = won;
    $("next").hidden = !won || levelIndex === boards.length - 1;
    $("feedback").classList.toggle("success", won);
    $("feedback").textContent = won ? "Beautiful! Every flower is watered. Garden complete!" :
      hinted >= 0 ? "Try the highlighted pipe." : state.leaks.length > 0 ? "Close the open water connections." : "Connect the water to every flower.";
    if (focusIndex >= 0) {
      const target = board.querySelector('[data-cell="' + focusIndex + '"]');
      if (target && !target.disabled) target.focus({preventScroll:true});
    }
  }
  function turn(index) {
    if (won || current().fixed.has(index) || !masks[index]) return;
    stack.push({index, previous:masks[index]});
    masks[index] = E.rotate(masks[index]);
    moves++;
    hinted = -1;
    sound("turn");
    if (E.analyze(masks, current()).won) {
      won = true;
      history.push({levelId:levelIndex+1, moves, hints, undos,
        seconds:Math.round((performance.now()-started)/100)/10, complete:true});
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch {}
      sound("win");
      renderLevels();
    }
    render(index);
  }
  $("undo").onclick = () => {
    if (won || !stack.length) return;
    const entry = stack.pop();
    masks[entry.index] = entry.previous;
    moves++;
    undos++;
    hinted = -1;
    render();
  };
  $("reset").onclick = () => start(levelIndex);
  $("next").onclick = () => start(Math.min(levelIndex+1, boards.length-1));
  $("hint").onclick = () => {
    if (won) return;
    const level = current();
    hinted = masks.findIndex((mask, i) => !level.fixed.has(i) && mask !== level.solution[i]);
    if (hinted >= 0) hints++;
    render(hinted);
  };
  $("sound").onclick = () => {
    soundEnabled = !soundEnabled;
    $("sound").textContent = soundEnabled ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", String(soundEnabled));
    sound("turn");
  };
  $("export").onclick = () => {
    const snapshot = {completedRuns: history, activeRun:{levelId:levelIndex+1,moves,hints,undos,complete:won,
      seconds:Math.round((performance.now()-started)/100)/10}};
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], {type:"application/json"}));
    link.href = url;
    link.download = "sprout-circuit-playtest.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  start(0);
})();
