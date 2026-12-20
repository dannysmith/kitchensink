import { render } from '@testing-library/react'
import type { ReactElement } from 'react'

import { Providers } from '@/components/Providers'

/** Renders inside the same providers as the app's windows. */
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers })
}
