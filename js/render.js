// Turns scheduler state into HTML. No logic about placement lives here;
// it only reads state and the numbers from summary.js.

import { findGame } from './data.js';
import { usedOnHost } from './placement.js';
import { MAX_ATTEMPTS } from './scheduler.js';
import { gridTotals, summarizeByGame } from './summary.js';

const byId = (id) => document.getElementById(id);
const oneDecimal = (n) => n.toFixed(1);

export function renderAll(state, view) {
  renderStats(state);
  renderHosts(state);
  renderQueue(state);
  renderSummary(state, view.sortKey);
  renderLog(state);
}

function renderStats(state) {
  const t = gridTotals(state);
  const stats = [
    ['Running', t.running],
    ['Pending', t.pending],
    ['Rescheduling', t.rescheduling],
    ['Failed', t.failed],
    ['Hosts up', `${t.hostsUp} / ${state.hosts.length}`],
    ['Hosts in use', t.hostsInUse],
    ['Busiest host', `${Math.round(t.busiestLoad)}%`],
    ['CPU in use', `${Math.round(t.cpuPercent)}%`],
    ['Memory in use', `${Math.round(t.memoryPercent)}%`],
  ];
  byId('stats').innerHTML = stats
    .map(([label, value]) => `<div class="stat"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`)
    .join('');
}

// A bar split into one coloured segment per running server.
// Segment width is that server's share of the host's CPU or memory.
function meter(host, servers, resource) {
  const segments = servers
    .map((server) => {
      const game = findGame(server.gameId);
      const width = (server[resource] / host[resource]) * 100;
      const title = `${game.name} #${server.id}: ${server.cpu} CPU, ${server.memory} GB`;
      return `<span class="segment" style="width:${width}%;background:${game.color}" title="${title}"></span>`;
    })
    .join('');
  return `<div class="meter">${segments}</div>`;
}

function renderHosts(state) {
  byId('hosts').innerHTML = state.hosts
    .map((host) => {
      const servers = state.servers.filter((s) => s.status === 'running' && s.hostId === host.id);
      const used = usedOnHost(host, state.servers);
      const button = host.up
        ? `<button class="danger" data-host="${host.id}" data-action="fail">Fail host</button>`
        : `<button data-host="${host.id}" data-action="restore">Restore host</button>`;
      return `
        <article class="host ${host.up ? '' : 'is-down'}">
          <header class="host-header">
            <h3>${host.name}</h3>
            <span class="badge ${host.up ? 'badge-up' : 'badge-down'}">${host.up ? 'up' : 'down'}</span>
          </header>
          <div class="meter-label"><span>CPU</span><span>${used.cpu} / ${host.cpu}</span></div>
          ${meter(host, servers, 'cpu')}
          <div class="meter-label"><span>Memory</span><span>${used.memory} / ${host.memory} GB</span></div>
          ${meter(host, servers, 'memory')}
          <div class="host-footer"><span>${servers.length} server${servers.length === 1 ? '' : 's'}</span>${button}</div>
        </article>`;
    })
    .join('');
}

function queueItem(server) {
  const game = findGame(server.gameId);
  let detail = 'waiting for room';
  if (server.status === 'rescheduling') detail = `attempt ${server.attempts} of ${MAX_ATTEMPTS} used`;
  if (server.status === 'failed') detail = `gave up after ${MAX_ATTEMPTS} attempts`;
  return `
    <li>
      <span class="dot" style="background:${game.color}"></span>
      <span class="queue-name">${game.name} #${server.id}</span>
      <span class="badge badge-${server.status}">${server.status}</span>
      <span class="queue-detail">${detail}</span>
    </li>`;
}

function renderQueue(state) {
  const waiting = state.servers.filter((s) => s.status === 'rescheduling' || s.status === 'pending');
  const failed = state.servers.filter((s) => s.status === 'failed');
  byId('queue').innerHTML = waiting.length ? waiting.map(queueItem).join('') : '<li class="empty">Queue is empty.</li>';
  byId('failed').innerHTML = failed.length ? failed.map(queueItem).join('') : '<li class="empty">No failed servers.</li>';
}

function renderSummary(state, sortKey) {
  byId('summary-body').innerHTML = summarizeByGame(state, sortKey)
    .map((row) => `
      <tr>
        <td><span class="dot" style="background:${row.game.color}"></span>${row.game.name}</td>
        <td class="num">${row.running}</td>
        <td class="num">${row.waiting}</td>
        <td class="num">${row.failed}</td>
        <td class="num">${row.cpu}</td>
        <td class="num">${row.memory}</td>
        <td class="num">${oneDecimal(row.cpuPercent)}%</td>
        <td class="num">${oneDecimal(row.memoryPercent)}%</td>
      </tr>`)
    .join('');
}

function renderLog(state) {
  byId('log').innerHTML = state.log
    .map((entry) => `<li class="log-${entry.kind}"><span class="log-round">R${entry.round}</span>${entry.message}</li>`)
    .join('');
}
