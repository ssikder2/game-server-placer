// Entry point: creates the scheduler state, wires up the controls,
// and redraws the page after every change.

import { GAMES } from './data.js';
import { createState, startServer, setRule, failHost, restoreHost, runRetryRound, hasQueuedWork, clearFailed } from './scheduler.js';
import { renderAll } from './render.js';

const AUTO_ROUND_MS = 1500;

const byId = (id) => document.getElementById(id);
const view = { sortKey: 'cpu' };
let state = createState(selectedRule());

function selectedRule() {
  return document.querySelector('input[name="rule"]:checked').value;
}

function redraw() {
  renderAll(state, view);
}

// Fill the game picker from the sample data.
byId('game-select').innerHTML = GAMES.map(
  (game) => `<option value="${game.id}">${game.name} (${game.cpu} CPU, ${game.memory} GB)</option>`
).join('');

for (const radio of document.querySelectorAll('input[name="rule"]')) {
  radio.addEventListener('change', () => {
    setRule(state, selectedRule());
    redraw();
  });
}

byId('start-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const count = Math.min(20, Math.max(1, Number(byId('count-input').value) || 1));
  for (let i = 0; i < count; i++) startServer(state, byId('game-select').value);
  redraw();
});

byId('retry-button').addEventListener('click', () => {
  runRetryRound(state);
  redraw();
});

byId('clear-failed-button').addEventListener('click', () => {
  clearFailed(state);
  redraw();
});

byId('reset-button').addEventListener('click', () => {
  state = createState(selectedRule());
  redraw();
});

// One listener for all host buttons, since host cards are re-rendered.
byId('hosts').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-host]');
  if (!button) return;
  if (button.dataset.action === 'fail') failHost(state, button.dataset.host);
  else restoreHost(state, button.dataset.host);
  redraw();
});

byId('sort-select').addEventListener('change', (event) => {
  view.sortKey = event.target.value;
  redraw();
});

// Auto mode runs a retry round every few seconds while anything is queued.
setInterval(() => {
  if (byId('auto-checkbox').checked && hasQueuedWork(state)) {
    runRetryRound(state);
    redraw();
  }
}, AUTO_ROUND_MS);

redraw();
