import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  // Kept in the URL so the phone's back button returns to the winner
  const [searchParams, setSearchParams] = useSearchParams();
  const showResults = searchParams.get('view') === 'results';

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

  useEffect(() => {
    if (showResults) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [showResults]);

  const byId = useMemo(() => new Map(memories?.map((m) => [m.id, m])), [memories]);

  const update = (next: Game) => {
    setGame(next);
    saveGame(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const closeResults = () => setSearchParams({}, { replace: true });

  const startOver = () => {
    if (!game) return;
    closeResults();
    update(newGame(game.order));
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

  const { ranking } = standing;

  if (showResults) {
    return (
      <main className="mom mom-album">
        {head}
        <h1>Your favorites, in order</h1>
        <ol className="mom-ranking">
          {ranking.map((id, i) => (
            <li key={id}>
              <span className="mom-rank">{i + 1}</span>
              <MemoryPhoto memory={byId.get(id)!} alt={`Your number ${i + 1} memory`} lazy />
            </li>
          ))}
        </ol>
        <div className="mom-actions">
          <button type="button" className="mom-button" onClick={startOver}>Play again</button>
          <button type="button" className="mom-link" onClick={closeResults}>Back to your favorite</button>
        </div>
      </main>
    );
  }

  return (
    <main className="mom mom-album">
      {head}
      <h1>Your favorite memory</h1>
      <div className="mom-favorite">
        <MemoryPhoto memory={byId.get(ranking[0])!} alt="Your favorite memory" />
      </div>
      <p className="mom-love">I love you, Mom.</p>
      <div className="mom-actions">
        {ranking.length > 1 && (
          <>
            <button type="button" className="mom-button" onClick={() => setSearchParams({ view: 'results' })}>
              See the results
            </button>
            <button type="button" className="mom-link" onClick={startOver}>Play again</button>
            <button type="button" className="mom-link" onClick={undo}>Undo last pick</button>
          </>
        )}
      </div>
    </main>
  );
}

export default Mom;
