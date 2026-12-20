import { writeText } from '@tauri-apps/plugin-clipboard-manager'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { renderWithProviders } from '@/test/render'

import { ErrorBoundary } from './ErrorBoundary'

vi.mock('@tauri-apps/plugin-clipboard-manager', () => ({
  writeText: vi.fn(() => Promise.resolve()),
}))

let broken = true
function Sidebar() {
  if (broken) throw new Error('The sidebar broke')
  return <p>The sidebar</p>
}

beforeEach(() => {
  broken = true
  // React also prints what a boundary catches
  vi.spyOn(console, 'error').mockImplementation(() => {})
  renderWithProviders(
    <>
      <ErrorBoundary>
        <Sidebar />
      </ErrorBoundary>
      <p>The main area</p>
    </>
  )
})

it('keeps an error to the part that broke', () => {
  expect(screen.getByRole('alert')).toHaveTextContent('The sidebar broke')
  expect(screen.getByText('The main area')).toBeInTheDocument()
})

it('puts it back with Try again', async () => {
  broken = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(screen.getByText('The sidebar')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('copies the version and the error for a bug report', async () => {
  mockCommands({ getAppVersion: () => '1.2.3' })
  await userEvent.click(screen.getByRole('button', { name: 'Copy details' }))
  expect(
    await screen.findByRole('button', { name: 'Copied' })
  ).toBeInTheDocument()
  const copied = vi.mocked(writeText).mock.calls[0]![0]
  expect(copied).toMatch(/^Kitchen Sink 1\.2\.3\n/)
  expect(copied).toContain('Error: The sidebar broke')
})
