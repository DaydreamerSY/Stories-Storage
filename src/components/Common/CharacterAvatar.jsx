import { useState } from 'react';

/**
 * Reusable circular character avatar with automatic initial-letter fallback.
 * Resolves relative paths against Vite BASE_URL so avatars work on GitHub Pages.
 */
export default function CharacterAvatar({ character, className = '' }) {
  const avatarPath = character?.avatar || '';
  const [failedPath, setFailedPath] = useState(null);

  const src = avatarPath
    ? /^https?:\/\//i.test(avatarPath)
      ? avatarPath
      : `${import.meta.env.BASE_URL}${avatarPath.replace(/^\/+/, '')}`
    : '';

  const showImg = Boolean(src) && failedPath !== avatarPath;

  return (
    <div
      className={`char-avatar-frame ${className}`}
      style={{ backgroundColor: character?.color || '#6B7280' }}
    >
      {showImg ? (
        <img
          src={src}
          alt={character?.name || ''}
          className="char-avatar-img"
          loading="lazy"
          draggable={false}
          onError={() => setFailedPath(avatarPath)}
        />
      ) : (
        <span>{character?.name?.charAt(0) || '?'}</span>
      )}
    </div>
  );
}
