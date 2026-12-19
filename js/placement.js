// Placement rules: given a server that needs a home, pick a host for it.
// Only hosts that are up and have enough free CPU AND memory are allowed.
// If no host qualifies, the rule returns null and the caller queues the server.

// Add up what the running servers on one host are using.
export function usedOnHost(host, servers) {
  let cpu = 0;
  let memory = 0;
  for (const server of servers) {
    if (server.status === 'running' && server.hostId === host.id) {
      cpu += server.cpu;
      memory += server.memory;
    }
  }
  return { cpu, memory };
}

// Can this host take this server right now?
export function hasRoom(host, servers, server) {
  if (!host.up) return false;
  const used = usedOnHost(host, servers);
  return used.cpu + server.cpu <= host.cpu && used.memory + server.memory <= host.memory;
}

// How full a host is, as one percentage: the average of CPU % and memory %.
export function loadPercent(host, servers) {
  const used = usedOnHost(host, servers);
  const cpuPercent = (used.cpu / host.cpu) * 100;
  const memoryPercent = (used.memory / host.memory) * 100;
  return (cpuPercent + memoryPercent) / 2;
}

// First fit: walk the hosts in order and take the first one with room.
// Packs servers tightly onto the early hosts and leaves later hosts empty.
function firstFit(hosts, servers, server) {
  for (const host of hosts) {
    if (hasRoom(host, servers, server)) return host;
  }
  return null;
}

// Least loaded: of all hosts with room, take the one that is emptiest.
// Spreads servers out, so one host failing hurts fewer games.
function leastLoaded(hosts, servers, server) {
  let bestHost = null;
  let bestLoad = Infinity;
  for (const host of hosts) {
    if (!hasRoom(host, servers, server)) continue;
    const load = loadPercent(host, servers);
    if (load < bestLoad) {
      bestHost = host;
      bestLoad = load;
    }
  }
  return bestHost;
}

export const RULES = {
  'first-fit': { label: 'First fit', choose: firstFit },
  'least-loaded': { label: 'Least loaded host', choose: leastLoaded },
};

export function chooseHost(ruleId, hosts, servers, server) {
  return RULES[ruleId].choose(hosts, servers, server);
}
