# Sprout Circuit

An AI-assisted, playable HTML5 puzzle prototype. Rotate pipes to guide water from the source to every flower and close all open water connections.

![Desktop gameplay](desktop-test.png)

## Play

Open [index.html](index.html) in a modern browser. No build step, account or API key is needed. Click or tap a pipe to rotate it, or use Tab and Enter/Space. Three levels introduce longer routes and branching. Hint, undo and restart support repeated play.

## Implementation

- `engine.js` represents pipe connections with four-direction bit masks and uses breadth-first search to detect water flow and open connections.
- `game.js` handles input, level progression, hints, sound and local playtest records. Export the records as JSON to inspect moves, hints, undos and elapsed time.
- `index.html` and `style.css` provide the responsive English interface. The greenhouse illustration was generated with AI and integrated into the visual design.

## Verification

Run `node test-engine.js` to check level states, known solutions, rotations and open connections. Browser automation also covered all three levels, hint, undo, restart, JSON export and desktop/narrow-screen layouts.

![Mobile gameplay](mobile-test.png)

## 中文说明

原创英文休闲益智 H5 原型，采用 AI 辅助制作。玩法是旋转管道，连通水源与全部植物并消除开放水路。项目包含三关、提示、撤销、重开、音效及本地试玩记录导出。双击 `index.html` 即可试玩。当前验证来自自动化测试，尚未开展真人用户留存研究。
