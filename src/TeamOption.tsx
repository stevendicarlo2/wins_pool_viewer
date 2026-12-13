import type { ReactNode } from 'react'
import FavoriteButton from './FavoriteButton'

export default function TeamOption({
  id,
  code,
  name,
  checked,
  isPinned,
  isFavorite,
  onToggle,
  onToggleFavorite,
  className = '',
  children,
}: {
  id: string
  code: string
  name: string
  checked: boolean
  isPinned: boolean
  isFavorite: boolean
  onToggle: () => void
  onToggleFavorite: () => void
  className?: string
  children?: ReactNode
}) {
  return (
    <label className={`team-option ${className}`.trim()}>
      <input id={id} type="checkbox" checked={checked} onChange={onToggle} />
      <span className="pin-slot">
        {isPinned && (
          <span
            className="group-pin"
            role="img"
            aria-label="Included by active group"
            title="Included by active group"
          >
            📌
          </span>
        )}
      </span>
      <span className="team-option-label">
        <span className="team-code">{code}</span>
        <span>{name}</span>
        {children}
      </span>
      <FavoriteButton
        name={name}
        isFavorite={isFavorite}
        onToggle={onToggleFavorite}
      />
    </label>
  )
}
