import { cn } from 'cn'
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from 'react'

interface SelectListProps<Item extends { id: string }> {
  /** What's in it, for screen readers */
  label: string
  items: Item[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** If items can be ticked, whether this one is */
  isChecked?: (item: Item) => boolean
  /** For a right-click, or the keyboard's menu key, once the item's selected */
  onContextMenu?: (item: Item) => void
  /** What to show for an item. Only the mouse can use a control in here */
  children: (item: Item) => ReactNode
}

/**
 * A list the user can move through with the arrow keys, with one item selected. It fills
 * the height it's given and scrolls.
 */
export function SelectList<Item extends { id: string }>({
  label,
  items,
  selectedId,
  onSelect,
  isChecked,
  onContextMenu,
  children,
}: SelectListProps<Item>) {
  const listId = useId()
  const optionId = (id: string) => `${listId}-${id}`
  const selected = items.find(({ id }) => id === selectedId)

  const lastItems = useRef(items)
  useEffect(() => {
    // When the selected item goes, the one that takes its place is selected
    const index = lastItems.current.findIndex(({ id }) => id === selectedId)
    lastItems.current = items
    if (index !== -1 && !items.some(({ id }) => id === selectedId)) {
      onSelect(items[Math.min(index, items.length - 1)]?.id ?? null)
    }
  }, [items, selectedId, onSelect])

  useEffect(() => {
    document
      .getElementById(`${listId}-${selectedId}`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [listId, selectedId])

  function move(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const index = items.findIndex(({ id }) => id === selectedId)
    const last = items.length - 1
    const targets: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index === -1 ? last : index - 1,
      Home: 0,
      End: last,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    const item = items[Math.max(0, Math.min(target, last))]
    if (item) onSelect(item.id)
  }

  return (
    <ul
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={selected && optionId(selected.id)}
      className={cn(
        'group/list min-h-0 flex-1 overflow-y-auto p-2',
        // The selected item shows where focus is
        selected && 'focus-visible:outline-none'
      )}
      onKeyDown={move}
      onFocus={event => {
        // Clicking a control in an item leaves focus with the list
        if (event.target !== event.currentTarget) event.currentTarget.focus()
      }}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onSelect(null)
      }}
      onContextMenu={event => {
        event.preventDefault()
        if (selected) onContextMenu?.(selected)
      }}
    >
      {items.map(item => (
        <li
          key={item.id}
          id={optionId(item.id)}
          role="option"
          aria-selected={item.id === selectedId}
          aria-checked={isChecked?.(item)}
          // Not on click, so that a right-click selects it before its menu opens
          onMouseDown={() => onSelect(item.id)}
          className="rounded-md px-2 py-1.5 text-sm outline-offset-[-2px] outline-ring/50 aria-selected:bg-accent aria-selected:group-focus-visible/list:outline-2"
        >
          {children(item)}
        </li>
      ))}
    </ul>
  )
}
