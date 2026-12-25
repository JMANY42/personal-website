import { useEffect, useRef, useState } from 'react';
import { FaHeart } from 'react-icons/fa';
import type { Memory } from '../../types/memory.ts';
import MemoryPhoto from './MemoryPhoto.tsx';

interface MemoryMatchProps {
  pair: [Memory, Memory];
  onPick: (id: string) => void;
}

const CELEBRATION_MS = 650;

// Rendered with a new key for each match, so its state starts fresh
function MemoryMatch({ pair, onPick }: MemoryMatchProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [settled, setSettled] = useState<string[]>([]);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const ready = pair.every(({ id }) => settled.includes(id));

  const pick = (id: string) => {
    if (!ready || picked) return;
    setPicked(id);
    timer.current = window.setTimeout(() => onPick(id), CELEBRATION_MS);
  };

  return (
    <div className="mom-match">
      {pair.map((memory, i) => {
        const name = i === 0 ? 'First photo' : 'Second photo';
        const outcome = picked && (picked === memory.id ? 'is-winner' : 'is-loser');
        return (
          <button
            key={memory.id}
            type="button"
            className={`mom-choice ${outcome ?? ''}`}
            aria-label={`Choose the ${name.toLowerCase()}`}
            aria-disabled={!ready || picked !== null}
            onClick={() => pick(memory.id)}
          >
            <MemoryPhoto
              memory={memory}
              alt={name}
              onSettled={() => setSettled((ids) => [...ids, memory.id])}
            />
            {picked === memory.id && <FaHeart className="mom-heart" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

export default MemoryMatch;
