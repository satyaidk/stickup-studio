import type {Item} from './model'

export type Scope = 'one' | 'selection' | 'all'

export function toggleSelection(ids: string[], id: string) {
  if (!ids.includes(id)) return [...ids, id]
  return ids.filter(value => value !== id)
}

export function updateTargets(items: Item[], active: Item, ids: string[], scope: Scope, patch: Partial<Item>) {
  const selected = new Set(ids)
  return items.map(item => {
    const applies = scope === 'all' || (scope === 'one' ? item.id === active.id : selected.has(item.id))
    return applies && !item.locked && !item.hidden ? {...item, ...patch} : item
  })
}
