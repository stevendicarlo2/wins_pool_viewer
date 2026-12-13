export default function FavoriteButton({
  name,
  isFavorite,
  onToggle,
}: {
  name: string
  isFavorite: boolean
  onToggle: () => void
}) {
  const label = isFavorite
    ? `Remove ${name} from favorites`
    : `Add ${name} to favorites`

  return (
    <button
      type="button"
      className={`favorite-button${isFavorite ? ' favorited' : ''}`}
      onClick={onToggle}
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
    >
      {isFavorite ? '★' : '☆'}
    </button>
  )
}
