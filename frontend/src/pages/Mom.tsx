import { useEffect, useMemo, useState } from 'react';
import '@fontsource/delius';
import '../styles/mom.css';
import type { Memory } from '../types/memory.ts';
import { fetchMemories } from '../api/mom.ts';
import { getStanding, loadGame, newGame, saveGame } from '../services/memoryBracket.ts';
import type { Game } from '../services/memoryBracket.ts';
import MemoryMatch from '../components/mom/MemoryMatch.tsx';
import MemoryPhoto from '../components/mom/MemoryPhoto.tsx';

function Mom() {
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'For Mom';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    fetchMemories()
      .then((loaded) => {
        const ids = loaded.map(({ id }) => id);
        setMemories(loaded);
        setGame(loadGame(ids) ?? newGame(ids));
      })
      .catch(() => setFailed(true));
  }, []);

  const byId = useMemo(() => new Map(memories?.map((m) => [m.id, m])), [memories]);

  const update = (next: Game) => {
    setGame(next);
    saveGame(next);
  };

  const startOver = () => {
    if (!game) return;
    update(newGame(game.order));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const head = (
    <>
      <meta name="robots" content="noindex" />
      <meta name="theme-color" content="#f8cdda" />
    </>
  );

  if (!open || !game) {
    const empty = memories?.length === 0;
    return (
      <main className="mom mom-cover">
        {head}
        <div className="mom-plate">
          <h1>For Mom</h1>
          <p>Our favorite memories together</p>
        </div>
        <div className="mom-cover-action">
          {failed && <p>The book wouldn’t open. Refresh the page to try again.</p>}
          {empty && <p>There are no photos in the book yet.</p>}
          {!failed && !empty && (
            <>
              <p>You’ll see two photos at a time. Tap the one you love more until one favorite is left.</p>
              <button type="button" className="mom-button" disabled={!game} onClick={() => setOpen(true)}>
                {game?.picks.length ? 'Keep going' : 'Open the book'}
              </button>
            </>
          )}
        </div>
      </main>
    );
  }

  const standing = getStanding(game);
  const undo = () => update({ ...game, picks: game.picks.slice(0, -1) });

  if (!standing.done) {
    const { pair, round, match, matches } = standing;
    const total = game.order.length - 1;
    return (
      <main className="mom mom-game">
        {head}
        <header>
          <h1>Which do you love more?</h1>
          <progress value={game.picks.length} max={total} aria-label="Progress to your favorite" />
        </header>
        <MemoryMatch
          key={game.picks.length}
          pair={[byId.get(pair[0])!, byId.get(pair[1])!]}
          onPick={(id) => update({ ...game, picks: [...game.picks, id] })}
        />
        <footer>
          <span>{matches === 1 && total - game.picks.length === 1 ? 'The last two' : `Round ${round}, ${match} of ${matches}`}</span>
          <button type="button" className="mom-link" disabled={game.picks.length === 0} onClick={undo}>
            Undo
          </button>
        </footer>
      </main>
    );
  }

  const [favorite, ...others] = standing.ranking;
  return (
    <main className="mom mom-album">
      {head}
      <h1>Your favorite memory</h1>
      <div className="mom-favorite">
        <MemoryPhoto memory={byId.get(favorite)!} alt="Your favorite memory" />
      </div>
      <p className="mom-love">I love you, Mom.</p>
      <div className="mom-actions">
        <button type="button" className="mom-button" onClick={startOver}>Play again</button>
        {game.picks.length > 0 && (
          <button type="button" className="mom-link" onClick={undo}>Undo last pick</button>
        )}
      </div>
      {others.length > 0 && (
        <section>
          <h2>The rest of the book</h2>
          {others.map((id) => (
            <MemoryPhoto key={id} memory={byId.get(id)!} alt="A favorite memory" lazy />
          ))}
        </section>
      )}
    </main>
  );
}

export default Mom;
