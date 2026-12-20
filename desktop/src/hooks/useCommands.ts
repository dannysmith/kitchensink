import { useEffect, useId } from 'react'

import type { CommandDefinitions } from '@/lib/commands'
import { useCommandStore } from '@/stores/commandStore'

/** Adds commands for as long as the component is on screen, and keeps them up to date. */
export function useCommands(definitions: CommandDefinitions) {
  const source = useId()

  useEffect(() => {
    useCommandStore.getState().setList(source, definitions)
  }, [source, definitions])

  useEffect(() => () => useCommandStore.getState().removeList(source), [source])
}
