/** The top of the window. macOS draws its traffic lights over the left end. */
export function TitleBar() {
  return (
    <div
      data-tauri-drag-region
      className="h-title-bar shrink-0 border-b bg-background"
    />
  )
}
