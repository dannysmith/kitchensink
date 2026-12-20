import type { ComponentType } from 'react'

import { Colours } from './Colours'
import { TypeAndShape } from './TypeAndShape'

interface Section {
  id: string
  title: string
  Component: ComponentType
}

/**
 * Every page of the styleguide. Each one has to fit the window at its usual size, so
 * that a picture of it has everything in it.
 */
export const SECTIONS: Section[] = [
  { id: 'colours', title: 'Colours', Component: Colours },
  { id: 'type', title: 'Type, shape and motion', Component: TypeAndShape },
]
