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
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div className="character-icon">
      {safeName ? safeName.slice(0, 1) : '?'}
    </div>
  );
}