export const GITHUB_REPO = 'https://github.com/dannysmith/kitchensink'
export const DESCRIPTION =
  "Drop in a line of text from whatever is nearest, and it's there on everything else."

const LATEST = `${GITHUB_REPO}/releases/latest/download/kitchensink-desktop-latest`

/**
 * The desktop app's installers, from the latest release. Each release adds copies
 * under these names, so the addresses never change.
 */
export const DESKTOP_DOWNLOADS = [
  {
    os: 'mac',
    name: 'macOS',
    href: `${LATEST}.dmg`,
    detail: 'For Apple silicon and Intel, on macOS 12 or later',
  },
  {
    os: 'windows',
    name: 'Windows',
    href: `${LATEST}.msi`,
    detail: 'An installer, for Windows 10 or later',
  },
  {
    os: 'linux',
    name: 'Linux',
    href: `${LATEST}.AppImage`,
    detail: 'An AppImage, which runs on most Linuxes and updates itself',
  },
  {
    os: 'linux',
    name: 'Debian and Ubuntu',
    href: `${LATEST}.deb`,
    detail: 'A package, which updates through the package manager',
  },
] as const
