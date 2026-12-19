// Made-up sample data: the hosts in the grid, the games, and the servers
// that are already running when the page opens. Nothing here is real.

export const HOST_COUNT = 8;
export const HOST_CPU = 16; // CPU cores per host
export const HOST_MEMORY = 32; // GB of memory per host

// Build a fresh list of identical hosts, all up.
export function makeHosts() {
  const hosts = [];
  for (let number = 1; number <= HOST_COUNT; number++) {
    hosts.push({
      id: `host-${number}`,
      name: `Host ${number}`,
      cpu: HOST_CPU,
      memory: HOST_MEMORY,
      up: true,
    });
  }
  return hosts;
}

// Each game needs the same CPU and memory for every server it runs.
// startCount is how many servers of that game exist at page load (30 in total).
export const GAMES = [
  { id: 'lava-obby', name: 'Lava Obby', cpu: 1, memory: 2, color: '#e4572e', startCount: 5 },
  { id: 'pizza-tycoon', name: 'Pizza Tycoon', cpu: 2, memory: 4, color: '#f3a712', startCount: 4 },
  { id: 'space-tag', name: 'Space Tag', cpu: 2, memory: 3, color: '#4c6ef5', startCount: 4 },
  { id: 'castle-siege', name: 'Castle Siege', cpu: 6, memory: 10, color: '#7048e8', startCount: 2 },
  { id: 'pet-parade', name: 'Pet Parade', cpu: 1, memory: 3, color: '#e64980', startCount: 3 },
  { id: 'kart-rush', name: 'Kart Rush', cpu: 4, memory: 6, color: '#0ca678', startCount: 2 },
  { id: 'zombie-nights', name: 'Zombie Nights', cpu: 5, memory: 8, color: '#495057', startCount: 2 },
  { id: 'fashion-runway', name: 'Fashion Runway', cpu: 1, memory: 2, color: '#f783ac', startCount: 2 },
  { id: 'island-survival', name: 'Island Survival', cpu: 3, memory: 12, color: '#1098ad', startCount: 2 },
  { id: 'bee-farm', name: 'Bee Farm Sim', cpu: 2, memory: 6, color: '#fab005', startCount: 2 },
  { id: 'tower-defense', name: 'Mega Tower Defense', cpu: 3, memory: 8, color: '#5c940d', startCount: 1 },
  { id: 'hide-and-seek', name: 'Hide and Seek', cpu: 1, memory: 1, color: '#868e96', startCount: 1 },
];

export function findGame(gameId) {
  return GAMES.find((game) => game.id === gameId);
}

// The order the starting servers arrive in: one of each game per pass,
// repeated until every game has reached its startCount. Mixing the games
// like this makes the two placement rules give visibly different layouts.
export function startingServerOrder() {
  const order = [];
  const largestCount = Math.max(...GAMES.map((game) => game.startCount));
  for (let pass = 0; pass < largestCount; pass++) {
    for (const game of GAMES) {
      if (pass < game.startCount) order.push(game.id);
    }
  }
  return order;
}
