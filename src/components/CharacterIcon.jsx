import { useState } from 'react';

export default function CharacterIcon({ characterName }) {
  const [hasError, setHasError] = useState(false);

  const safeName = String(characterName ?? '').trim();
  const src = `/icons/survivors/${safeName}.png`;

  if (safeName && !hasError) {
    return (
      <img
        src={src}
        alt={safeName}
        className="character-icon image-icon"
        draggable="false"
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div className="character-icon character-icon-fallback" aria-label={safeName || '?'}>
      <span className="character-icon-fallback-text">
        {safeName ? safeName.slice(0, 1) : '?'}
      </span>
    </div>
  );
}
