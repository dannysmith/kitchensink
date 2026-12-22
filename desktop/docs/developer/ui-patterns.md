# UI patterns

The styleguide shows every component below in each of its states (`styling.md` says how to open it). Look there first, before building something.

## Where components go

| Folder                 | What's in it                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| `components/ui/`       | shadcn's components, in kebab-case files, close to how shadcn has them |
| `components/settings/` | The settings dialog, its panes, and the rows and inputs they're made of |
| `components/controls/` | Our own controls, such as `SelectList` and `TagInput`                |
| `components/commands/` | The command palette and the list of shortcuts                         |
| `components/form/`     | What goes round a control in a form, and `ExampleForm`, which has every kind of field |
| `components/sidebar/`  | Sections and rows for a sidebar                                       |
| `components/dishes/`   | The example. Anything named for a dish or a sink belongs to it, and so does `app seed` |
| `components/errors/`   | Error boundaries, and what they show                                  |
| `components/<feature>/`| Everything else, by feature                                           |

The quick pane isn't part of the example. It's how to make a second window that a shortcut opens from any app, and only what it does with the line typed in it is the example's.

## shadcn

The components are shadcn's `vega` style on [Base UI](https://base-ui.com/), not Radix. Examples written for Radix use `asChild`. Here it's `render`:

```tsx
<DialogTrigger render={<Button variant="outline" />}>Open</DialogTrigger>
```

`bunx shadcn add <name>` adds one. Then:

1. **See what else it changed.** It overwrites components that are already there, and it doesn't always add the packages it needs.
2. **Run `bun run fix:all` and `bun run check:all`.** The lint rules find the two things that always need changing: colours from Tailwind's palette, and classes such as `sm:` that go by the window's width.
3. **Give buttons that only have an icon a name.** Not all of shadcn's have one.
4. **Add it to the styleguide.**

Some have changes that adding them again would lose:

- `sonner` has no `next-themes`, because the page's theme is already the window's.
- `textarea` is on Base UI's input, so it's connected to the field it's in.
- `tabs` passes its orientation to Base UI, for the arrow keys.
- `combobox` names the button that removes a tag.
- The dialogs dim the window with `--overlay`.
- `alert-dialog`'s action closes it, as cancelling does.
- `toggle` shows that it's on with `--active`.

## Forms

`FormField` puts a label, help, a limit and an error round a control:

```tsx
<FormGrid>
  <FormField label="Title" help="Shown in the list" count={{ used: title.length, limit: 60 }}>
    <Input value={title} onChange={…} />
  </FormField>
  <FormField label="Room" opens>
    <Select …>
  </FormField>
  <FormField label="Rinse first" inline>
    <Checkbox />
  </FormField>
</FormGrid>
```

- **Nothing needs an id.** Base UI's `Field` connects the label, help and error to any control from `ui/`. One made of plain HTML wouldn't be connected, so start from a Base UI part.
- **`opens` is for a control that opens something,** such as a select. Otherwise clicking its label would open it.
- **An error takes the place of the help,** so it should say enough by itself.
- **`FormGrid` has two columns where there's room.** `wide` makes a field take both.
- **There's no form library.** A field reads its value from state and writes it back. A form library keeps its own copy of the values, and keeping that in step with a store can loop.

`SettingGroup` and `SettingRow` do the same for settings, with the control at the end of the row, or under the label where it's narrow.

**A setting is saved as soon as it's changed,** so there's no Save button. For one that's typed, use `SettingInput` or `SettingNumber`. They save once, on Enter or when the user leaves the field, and also if the dialog closes or the app quits first. `useDraft` is how, for any other control that needs it.

## The main window

- **The title bar** becomes part of the main area when both sidebars are hidden, taking its background and losing its line. Its buttons stay.
- **The left sidebar** is made of `SidebarSection`s of `SidebarRow`s.
- **A list in the main area** is a `SelectList`. The arrow keys, Home and End move the selection, and when the selected item goes, the one that takes its place is selected. A control in an item is for the mouse only, so anything it does has to be a command too.
- **The right sidebar's panels** are listed in `config/right-panels.ts`, which gives each a tab, a command, a shortcut and a menu item. What each shows is in `windows/main/RightSidebar.tsx`. Pressing a panel's shortcut shows it, and pressing it again hides the sidebar.
- **Right-click menus are native.** `showContextMenu` from `@/lib/menu` makes one from commands, so the same ones are in the palette. Right-clicking an item selects it first.

## Telling the user something

- **`toast`** from `@/lib/toast` shows a message in the corner. It works anywhere, not only in components.
- **`toastError(summary, caught)`** is for something that failed. It says why, and puts the rest in the log.
- **Rust can show one** in the main window by sending a `ShowToast` event, for something that happened by itself. A command that fails should return its error, and leave it to the caller to say so.
- **An alert dialog** is for what can't be undone. It has to be answered. Name its button after what it does, not "OK".

## Things to know

- **An `IconButton` needs a `label`.** It's the tooltip, and the only thing a screen reader has to go on. With `pressed`, it's one that switches something on.
- **Select shows the raw value** unless it's given `items` with a label for each.
- **The text area grows as you type** from Safari 26.2. On an older Mac it scrolls instead, and can be resized.
- **Popups animate with tw-animate's classes** (`animate-in`, `zoom-in-95`). With reduced motion on they only fade. Anything else that moves needs `motion-safe:`.
