// The scheduler: owns every server and moves it through its states.
//
//   start ──► pending ──(host found)──► running
//                ▲                         │ host fails
//                │ (waits, no limit)       ▼
//                └──────────────     rescheduling ──(3 misses)──► failed
//                                          │ host found
//                                          └──────────► running
//
// Pending servers are brand-new and wait as long as it takes.
// Rescheduling servers were evicted and get MAX_ATTEMPTS tries to land.

import { makeHosts, findGame, startingServerOrder } from './data.js';
import { chooseHost, RULES } from './placement.js';

export const MAX_ATTEMPTS = 3;
const MAX_LOG_ENTRIES = 200;

// Build a fresh grid and place the sample servers with the given rule.
export function createState(ruleId) {
  const state = { ruleId, hosts: makeHosts(), servers: [], log: [], round: 0, nextServerNumber: 1 };
  addLog(state, 'info', `Loaded sample grid using "${RULES[ruleId].label}".`);
  for (const gameId of startingServerOrder()) {
    startServer(state, gameId);
  }
  return state;
}

// Newest entries go first; old entries fall off the end.
function addLog(state, kind, message) {
  state.log.unshift({ round: state.round, kind, message });
  if (state.log.length > MAX_LOG_ENTRIES) state.log.pop();
}

function describe(server) {
  return `${findGame(server.gameId).name} #${server.id}`;
}

function findHost(state, hostId) {
  return state.hosts.find((host) => host.id === hostId);
}

// Ask the current rule for a host. On success the server becomes running.
function tryToPlace(state, server) {
  const host = chooseHost(state.ruleId, state.hosts, state.servers, server);
  if (!host) return false;
  server.status = 'running';
  server.hostId = host.id;
  addLog(state, 'placed', `${describe(server)} placed on ${host.name}.`);
  return true;
}

// Create one new server for a game and try to place it straight away.
export function startServer(state, gameId) {
  const game = findGame(gameId);
  const server = {
    id: String(state.nextServerNumber++),
    gameId,
    cpu: game.cpu,
    memory: game.memory,
    status: 'pending',
    hostId: null,
    attempts: 0,
  };
  state.servers.push(server);
  if (!tryToPlace(state, server)) {
    addLog(state, 'pending', `${describe(server)} is pending: no host has ${game.cpu} CPU and ${game.memory} GB free.`);
  }
}

export function setRule(state, ruleId) {
  state.ruleId = ruleId;
  addLog(state, 'info', `Placement rule changed to "${RULES[ruleId].label}".`);
}

// Take a host down and push its running servers into the retry queue.
export function failHost(state, hostId) {
  const host = findHost(state, hostId);
  host.up = false;
  addLog(state, 'failed', `${host.name} went down.`);
  for (const server of state.servers) {
    if (server.status === 'running' && server.hostId === hostId) {
      server.status = 'rescheduling';
      server.hostId = null;
      server.attempts = 0;
      addLog(state, 'evicted', `${describe(server)} evicted from ${host.name}, queued for retry.`);
    }
  }
}

export function restoreHost(state, hostId) {
  const host = findHost(state, hostId);
  host.up = true;
  addLog(state, 'info', `${host.name} is back up.`);
}

// One pass over the queues. Evicted servers go first since players were
// already in those games; brand-new pending servers go after.
export function runRetryRound(state) {
  state.round++;

  for (const server of state.servers.filter((s) => s.status === 'rescheduling')) {
    server.attempts++;
    if (tryToPlace(state, server)) continue;
    if (server.attempts >= MAX_ATTEMPTS) {
      server.status = 'failed';
      addLog(state, 'failed', `${describe(server)} failed after ${MAX_ATTEMPTS} attempts.`);
    } else {
      addLog(state, 'retry', `${describe(server)} found no room (attempt ${server.attempts} of ${MAX_ATTEMPTS}).`);
    }
  }

  for (const server of state.servers.filter((s) => s.status === 'pending')) {
    tryToPlace(state, server); // stays pending quietly if there is still no room
  }
}

export function hasQueuedWork(state) {
  return state.servers.some((s) => s.status === 'pending' || s.status === 'rescheduling');
}

export function clearFailed(state) {
  const before = state.servers.length;
  state.servers = state.servers.filter((s) => s.status !== 'failed');
  const removed = before - state.servers.length;
  if (removed > 0) addLog(state, 'info', `Cleared ${removed} failed server(s).`);
}
