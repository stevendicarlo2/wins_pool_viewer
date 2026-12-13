import type { ReactNode } from 'react'
import FavoriteButton from './FavoriteButton'

export default function GroupOption({
  id,
  label,
  checked,
  isFavorite,
  onToggle,
  onToggleFavorite,
  title,
  className = '',
  children,
}: {
  id: string
  label: string
  checked: boolean
  isFavorite: boolean
  onToggle?: () => void
  onToggleFavorite?: () => void
  title?: string
  className?: string
  children?: ReactNode
}) {
  return (
    <label className={`team-option ${className}`.trim()} title={title}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={!onToggle}
        onChange={() => onToggle?.()}
      />
      <span className="pin-slot" />
      <span className="team-option-label">
        <span className="team-code group-option-label">{label}</span>
        {children}
      </span>
      {onToggleFavorite ? (
        <FavoriteButton
          name={label}
          isFavorite={isFavorite}
          onToggle={onToggleFavorite}
        />
      ) : (
        <span />
      )}
    </label>
  )
}
