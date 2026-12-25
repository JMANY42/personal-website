// A knockout bracket: every photo is seen once per round, so a winner rests
// until all the others have had their turn.

export interface Game {
  order: string[]; // shuffled photo ids
  picks: string[]; // winner of each match so far
}

export type Standing =
  | { done: false; pair: [string, string]; round: number; match: number; matches: number }
  | { done: true; ranking: string[] }; // favorite first

const STORAGE_KEY = 'mom-photobook';

export function newGame(ids: string[]): Game {
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { order, picks: [] };
}

// Replays the picks to find the current match, which makes undo a simple pop
export function getStanding({ order, picks }: Game): Standing {
  let players = order;
  let round = 1;
  let played = 0;
  const rounds: { winner: string; loser: string }[][] = [];

  while (players.length > 1) {
    const matches = Math.floor(players.length / 2);
    const winners: string[] = [];
    const results: { winner: string; loser: string }[] = [];

    for (let match = 0; match < matches; match++) {
      const pair: [string, string] = [players[match * 2], players[match * 2 + 1]];
      if (played >= picks.length) {
        return { done: false, pair, round, match: match + 1, matches };
      }
      const winner = picks[played++];
      winners.push(winner);
      results.push({ winner, loser: winner === pair[0] ? pair[1] : pair[0] });
    }

    // With an odd number, the last photo skips ahead and opens the next round,
    // so the photo that just won isn't shown again straight away
    if (players.length % 2 === 1) winners.unshift(players[players.length - 1]);
    rounds.push(results);
    players = winners;
    round++;
  }

  // Lasting longer ranks higher. Within a round, losing to a better photo ranks higher.
  const ranking = [...players];
  for (const results of rounds.reverse()) {
    results.sort((a, b) => ranking.indexOf(a.winner) - ranking.indexOf(b.winner));
    ranking.push(...results.map(({ loser }) => loser));
  }
  return { done: true, ranking };
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch {
    // Private browsing: the game still works, it just won't be remembered
  }
}

// Null if there is nothing saved, or photos were added or removed since
export function loadGame(ids: string[]): Game | null {
  try {
    const game: Game = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    const current = new Set(ids);
    const same = game.order.length === ids.length && game.order.every((id) => current.has(id));
    return same && Array.isArray(game.picks) ? game : null;
  } catch {
    return null;
  }
}
