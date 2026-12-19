// Read-only numbers for the dashboard: grid totals and a per-game table.
// "Capacity" always means the hosts that are currently up.

import { GAMES } from './data.js';
import { usedOnHost, loadPercent } from './placement.js';

function percent(part, whole) {
  return whole === 0 ? 0 : (part / whole) * 100;
}

function liveCapacity(state) {
  let cpu = 0;
  let memory = 0;
  for (const host of state.hosts) {
    if (host.up) {
      cpu += host.cpu;
      memory += host.memory;
    }
  }
  return { cpu, memory };
}

function countByStatus(state, status) {
  return state.servers.filter((s) => s.status === status).length;
}

// Headline numbers shown above the grid. "Hosts in use" and "busiest host"
// are the easiest way to see first fit (packed) vs least loaded (spread).
export function gridTotals(state) {
  const capacity = liveCapacity(state);
  let cpuUsed = 0;
  let memoryUsed = 0;
  let hostsInUse = 0;
  let busiestLoad = 0;
  for (const host of state.hosts) {
    if (!host.up) continue;
    const used = usedOnHost(host, state.servers);
    cpuUsed += used.cpu;
    memoryUsed += used.memory;
    if (used.cpu > 0) hostsInUse++;
    busiestLoad = Math.max(busiestLoad, loadPercent(host, state.servers));
  }
  return {
    running: countByStatus(state, 'running'),
    pending: countByStatus(state, 'pending'),
    rescheduling: countByStatus(state, 'rescheduling'),
    failed: countByStatus(state, 'failed'),
    hostsUp: state.hosts.filter((h) => h.up).length,
    hostsInUse,
    busiestLoad,
    cpuPercent: percent(cpuUsed, capacity.cpu),
    memoryPercent: percent(memoryUsed, capacity.memory),
  };
}

// One row per game, heaviest first by the chosen column ('cpu' or 'memory').
export function summarizeByGame(state, sortKey) {
  const capacity = liveCapacity(state);
  const rows = GAMES.map((game) => {
    const mine = state.servers.filter((s) => s.gameId === game.id);
    const running = mine.filter((s) => s.status === 'running');
    const cpu = running.length * game.cpu;
    const memory = running.length * game.memory;
    return {
      game,
      running: running.length,
      waiting: mine.filter((s) => s.status === 'pending' || s.status === 'rescheduling').length,
      failed: mine.filter((s) => s.status === 'failed').length,
      cpu,
      memory,
      cpuPercent: percent(cpu, capacity.cpu),
      memoryPercent: percent(memory, capacity.memory),
    };
  });
  rows.sort((a, b) => b[sortKey] - a[sortKey] || a.game.name.localeCompare(b.game.name));
  return rows;
}
