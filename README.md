# Grid Placer

A small scheduler that places game servers onto datacenter hosts by CPU and memory, so you can compare two placement rules side by side. You can start new servers, take a host down and watch its games move to other hosts, and see which games use the most resources.

**Live demo:** https://ssikder2.github.io/game-server-placer/

*Inspired by problems in game engine infrastructure: lots of different games, each needing a different amount of resources, have to share one compute grid. All hosts, games and numbers here are made up.*

## What you can do

- **Switch placement rules** between *first fit* and *least loaded host*. New placements use the current rule. "Reset sample" places the 30 starting servers again with that rule, so you can compare the layouts.
- **Start servers** for any of 12 invented games. If no host has room, the server waits in the pending queue.
- **Fail a host.** Its servers are evicted into a retry queue. Each one gets 3 tries to land somewhere else and is marked failed after that. Every step shows up in the event log. Restore the host to give pending servers a place to go.
- **See usage by game** in a table showing servers running, queued and failed, CPU and memory used, and percent of live capacity, sorted heaviest first.

## How it works

Every server is in one of four states:

```
start ──► pending ──(host found)──► running
             ▲                        │ host fails
             │ waits, no limit        ▼
             └─────────────     rescheduling ──(3 misses)──► failed
                                      │ host found
                                      └──────────► running
```

**Placement** (`js/placement.js`). A host can take a server if it is up and its free CPU *and* free memory are both at least what the server needs. Free = capacity minus the sum of what the running servers on that host use.

- *First fit* walks the hosts in order and picks the first one with room. This packs servers tightly, so fewer hosts are in use, but the busy hosts get very full and losing one hurts more games.
- *Least loaded* picks the host with room that has the lowest load, where load is the average of its CPU % and memory %. This spreads servers out evenly, but every host ends up partly used.

**Retry rounds** (`js/scheduler.js`). A round goes through the queues once. Evicted (rescheduling) servers go first, because players were already in those games. Each one uses up one attempt, and after 3 misses it is marked failed. New pending servers go after them and wait with no limit. With "Auto" on, a round runs every 1.5 s whenever something is queued. You can also step through rounds by hand.

**Dashboard** (`js/summary.js`). Read-only totals: counts by state, hosts in use, busiest host load, overall CPU and memory %, and the per-game table.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page layout and controls |
| `styles.css` | Styling and the responsive layout |
| `js/data.js` | Sample hosts (8 × 16 CPU / 32 GB), 12 games and the starting server order |
| `js/placement.js` | Capacity checks and the two placement rules |
| `js/scheduler.js` | Server state machine, host failure, retry queue, event log |
| `js/summary.js` | Grid totals and the per-game usage table |
| `js/render.js` | Turns state into HTML |
| `js/main.js` | Wires up the controls and the auto-retry timer |

## How to run it

There is no build step and no dependencies, and it makes no network requests.

- Open the live demo, **or**
- Open `index.html` in a browser. The page uses ES modules, and some browsers (Chrome in particular) block those on `file://` URLs. If the page looks empty, serve the folder locally instead, for example with `python3 -m http.server` in this folder, and then visit http://localhost:8000.

## Design decisions and tradeoffs

- **Two resources, simple check.** A server fits only if both CPU and memory fit. Real schedulers also weigh network, GPU, region and player latency. I left those out to keep the core logic easy to read.
- **Load = average of CPU % and memory %.** This is simple and easy to explain. A real system might use the larger of the two, or weight them.
- **Rule changes affect only new placements.** Running servers are never moved just because the rule changed, the same way a live system avoids disrupting games that are in progress. Use "Reset sample" for a clean comparison.
- **Pending vs rescheduling.** New servers wait indefinitely. Evicted servers get a fixed retry budget, so a failed host can't leave a queue that never drains, and the failures stay visible.
- **Rounds instead of real time.** Retries happen in discrete rounds, so the log is easy to follow and the behaviour is the same every run.
- **Plain DOM rendering.** The page is fully re-rendered after each action. At this size that is instant, and there's no framework to learn.

## What I'd do next

- Add a "rebalance" action that moves servers when a host comes back.
- Add per-game rules such as "spread across hosts" (anti-affinity), so one failure can't take out a whole game.
- Add a "best fit" rule (tightest remaining space) as a third comparison.
- Add a load generator that starts and stops servers over time, and a small chart of pending queue length.
- Add unit tests for `placement.js` and `scheduler.js`. They have no DOM code, so they're easy to test.

## Built with Claude Code

This project was built by Shams Sikder with [Claude Code](https://claude.com/claude-code), with AI assistance. The code is kept small and plainly written so every file can be read and explained.
