# Commands

Everything the user can do in the main window is a command, defined once. The palette, the keyboard shortcuts, the native menu, buttons and agents all work from the same list, so they can't disagree. The quick pane is too small to need any, and asks the main window to run one of its own with `runCommandIn`.

```ts
'toggle-left-sidebar': {
  label: sidebars.left ? 'Hide Left Sidebar' : 'Show Left Sidebar',
  group: 'View',
  icon: PanelLeftIcon,
  shortcut: 'Mod+1',
  keywords: 'toggle panel',
  run: () => useUiStore.getState().toggleSidebar('left'),
},
```

`CommandDefinition` in `src/lib/commands.ts` says what each part is for.

## A command is plain data

Its label, and whether it's enabled or ticked, are values and not functions. They're worked out in a hook, from stores and queries read in the usual way, so when one changes React makes the list again and everything showing it follows. A function that looked in a store when it was called would leave the palette and the menu out of date.

`run` is the exception. It's called later, so inside it read stores with `getState()`.

## Adding one

**If it's always there,** add it to `useAppCommands`. When it can't be used yet, give it `enabled: false`, so the menu can still show it.

**If it's only for something on screen,** call `useCommands({ … })` in that component. The commands go when the component does.

**If it's about an item,** write a function that makes them from the item, as `dishCommands` does. The list registers them for whichever's selected, so the palette and the shortcuts act on that one, and its right-click menu and its panel use them too.

The palette lists commands under headings in the order `config/command-groups.ts` has them. What's about the selected item comes first.

Either way:

- **Write the label in title case,** because the menu bar shows it next to macOS's own.
- **Say what it'll do,** as in "Hide Left Sidebar". Use `checked` for a choice between several, such as the theme.
- **Return the promise if there is one.** If it fails, the user is told and the reason is logged, so a command doesn't need to handle its own errors.
- **Add its id to `src/config/menu.ts`** if it belongs in the menu, and to `src/config/title-bar.ts` if it should have a button in the title bar. Only those from `useAppCommands` can go there, which TypeScript checks.

It's then in the palette, the list of shortcuts and `bun run app run-command --list` without doing anything else. Give it `inPalette: false` to keep it out of the palette, as the palette's own command and Quit are.

## Shortcuts

TanStack Hotkeys matches them and knows how to write them on each platform. `Mod` is ⌘ on a Mac and Ctrl elsewhere. Show one with `<Shortcut keys="Mod+1" />`.

**Those with ⌘ or Ctrl work while the user is typing,** and any others don't. If one means something in a text field, such as ⌘⌫, give its command `whileTyping: false`, and the text field keeps it.

**Each is in the menu and in the page, but only runs once.** WebKit offers a key to the page first, and the menu only gets it if the page didn't want it.

## Buttons

`<CommandButton command={command} />` is a button for a command that has an icon, with its label and shortcut in a tooltip. Clicking one leaves focus where it was, so the user can go on typing.

## The menus

`src/config/menu.ts` has a menu for each platform, in order. Ids in kebab case are commands, and names in capitals are the system's own items, such as Copy and Quit, which work by themselves.

On macOS and Linux it's a native menu. `src/lib/menu.ts` builds it once, and then changes only the items whose commands did. On Windows there's nowhere to show one, so it's a menu in the title bar.

- **Never give a native menu item an id.** Tauri has one click handler for each id, so when a right-click menu with the same command in it closed, the menu bar's item would stop working.
- **When the window has crashed its commands are gone,** so their items are grey.

## Dev commands

`src/lib/debug.ts` has commands that break the app on purpose, ones that show it as it looks on another platform, and Fill the Sink, which puts in the same five dishes as `bun run app seed`. They're under Developer. The main window's `dev.ts` adds them, so they aren't in a release build, and they still work when the window has crashed.
