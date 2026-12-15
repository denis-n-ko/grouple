# Grouple

[![Build Extension](https://github.com/denis-n-ko/grouple/actions/workflows/build.yml/badge.svg)](https://github.com/denis-n-ko/grouple/actions/workflows/build.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Grouple is a Manifest V3 extension for Chrome and Brave that automatically organizes unpinned tabs into browser tab groups by domain.

Tabs from `mail.google.com` and `docs.google.com`, for example, are grouped together as `google.com`. Groups are updated as tabs are opened, navigated, closed, and moved.

## Features

- Groups two or more unpinned `http`/`https` tabs that share a base domain.
- Merges subdomains by default, with support for common multi-part TLDs such as `co.uk`.
- Lets you keep selected domains' subdomains separate from the popup settings.
- Collects links for one task into a manual **WORK** group with `Cmd`/`Ctrl`+`Alt`+click, and never regroups its tabs by domain.
- Assigns each domain a deterministic tab-group colour.
- Provides a searchable popup that mirrors browser group order, supports group repositioning, keyboard navigation, and quick tab closing.
- Includes browser-wide shortcuts to collapse, expand, or focus tab groups.
- Switches between recently used tabs in most-recently-used order, as an alternative to the browser's left-to-right `Ctrl`+`Tab`.
- Opens the popup's search with a double tap of `Shift`, like *Search Everywhere* in JetBrains IDEs.
- Works independently in every open browser window.

## Install from source

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose this repository's root directory.
5. Open at least two unpinned tabs for the same domain.

After changing `background.js` or `manifest.json`, use the refresh button on the extension card. Changes to the popup take effect the next time it is opened.

## Keyboard shortcuts

Configure or resolve shortcut conflicts at `chrome://extensions/shortcuts` or `brave://extensions/shortcuts`.

| Command | Windows / Linux | macOS |
| --- | --- | --- |
| Open the popup | `Alt`+`Shift`+`G` | `Cmd`+`Shift`+`E` |
| Collapse all groups | `Ctrl`+`Shift`+`,` | `Ctrl`+`Shift`+`,` |
| Expand all groups | `Ctrl`+`Shift`+`.` | `Ctrl`+`Shift`+`.` |
| Focus the active group | `Ctrl`+`Shift`+`U` | `Ctrl`+`Shift`+`G` |
| Add/remove the current tab in the WORK group | unassigned | unassigned |
| Switch to the previously used tab | unassigned | unassigned |
| Step forward again while switching recent tabs | unassigned | unassigned |
| Search tabs | `Shift`, `Shift` | `Shift`, `Shift` |

Chrome allows an extension to suggest only four default shortcuts, so the WORK-group toggle and the recent-tab commands ship unbound; assign them at `chrome://extensions/shortcuts` (for example `Alt`+`Q` and `Alt`+`Shift`+`Q`). `Tab` itself can't be used in an extension shortcut, so `Ctrl`+`Tab` can't be taken over.

### Recent-tab switching

The browser's `Ctrl`+`Tab` moves through tabs in tab-strip order. The **Switch to the previously used tab** command works like the `Ctrl`+`Tab` switcher in JetBrains IDEs, in the order you last used the window's tabs:

- **Tap** the shortcut (press and let go) to jump straight to the tab you were on before. Tap again to jump back.
- **Hold** the modifier (e.g. `Alt`) and a list of the window's tabs opens, most recently used first, with the previous tab selected. Press the key again (`Q` in `Alt`+`Q`) to move down; add `Shift`, use the **Step forward** shortcut, or use the arrow keys to move up. **Let go** of the modifier to switch to the selected tab.
- In the list, `Enter` or a click also switches, `Esc` cancels, and typing any letter jumps into the normal search.
- Only the tab you switch to counts as visited; tabs you moved past in the list keep their place. Each window keeps its own order.

The popup also shows a **Recent** section above the groups with the five tabs you used last, and hides it as soon as you type a search.

Extensions can only see a key being released in their own pages. So when you hold the modifier, the content script checks whether it's still down and hands over to the popup. On `chrome://` pages and the new-tab page there is no content script: there the list always opens, and you pick with `Enter` if you had already let go. If the browser can't open the popup from a shortcut (before Chrome 127), the shortcut instead steps through tabs directly, and a short pause ends the run.

### Double-Shift search

Tap `Shift` twice quickly on any web page to open the popup with its search box focused. It only fires on two bare `Shift` taps, so typing capitals, `Shift`+click, and `Ctrl`+`Shift` shortcuts are unaffected. It relies on the content script and on `chrome.action.openPopup` (Chrome 127 or later), so it does not work on `chrome://` pages, the new-tab page, the Chrome Web Store, the PDF viewer, while the address bar has focus, or in tabs opened before the extension was loaded. Use the popup shortcut there.

When the popup is open, use `Ctrl`+`Shift`+`[` and `Ctrl`+`Shift`+`]` to collapse and expand visible groups, arrow keys to navigate, and `Enter` to open a group or activate a tab. Use `Alt`+`↑` / `Alt`+`↓` or `Cmd`+`↑` / `Cmd`+`↓` on macOS to move the focused group up or down in the browser tab strip. Left and right arrows collapse or expand a focused group.

## The WORK group

To keep everything for one task together instead of scattered across domain groups:

- **`Cmd`+`Alt`+click** a link (`Ctrl`+`Alt`+click on Windows and Linux) opens it in a background tab inside the **WORK** group. Every native click shortcut — `Cmd`+click, `Shift`+click, `Alt`+click — keeps its usual meaning.
- **Right-click a link → "Open link in WORK group"** does the same, and also works on pages where content scripts cannot run.
- **Release** in the popup toolbar (shown only while the group exists) empties the group and hands its tabs back to domain grouping.
- The group's name is editable in the popup's settings panel; renaming it retitles the open group rather than orphaning it.

Tabs inside the WORK group are exempt from domain regrouping — they stay put until you take them out. The group is coloured grey, which domain groups never use.

The click shortcut relies on a content script, so it does not fire on `chrome://` pages, the Chrome Web Store, the PDF viewer, or tabs that were already open when the extension was loaded or refreshed. Use the context menu there.

## Behavior and limitations

- A domain needs at least two eligible tabs to form a group; a lone tab is left ungrouped.
- Pinned tabs and non-web pages such as `chrome://`, `about:blank`, and `file://` are never grouped.
- A manually renamed browser group is no longer recognized as the domain group, so a later regroup can create a new group.
- Removing a tab from the WORK group can leave its domain with a single tab, which is then ungrouped.
- The extension uses a practical list of common multi-part TLDs, not the full Public Suffix List.

## Privacy and permissions

Grouple has no network requests, analytics, accounts, or remote code. It processes tab URLs locally in the browser solely to determine their domains.

| Permission | Purpose |
| --- | --- |
| `tabs` | Read tab URLs and arrange tabs into groups. |
| `tabGroups` | Create, update, and inspect browser tab groups. |
| `storage` | Save domain-separation and WORK-group preferences locally. |
| `contextMenus` | Add the "Open link in WORK group" item to the link context menu. |
| Content script on all sites | Detect `Cmd`/`Ctrl`+`Alt`+click on links and a double tap of `Shift`. It reads only the clicked link's URL and whether `Shift` was tapped on its own; it records no other keys and sends nothing anywhere else. |

## Development

This project uses plain HTML, CSS, and JavaScript with no dependencies, build step, or automated test suite. Load it unpacked as described above and test changes in Chrome or Brave.

The GitHub Actions workflow performs syntax and manifest validation, then packages the extension as a ZIP artifact. Tagged releases publish a ready-to-load ZIP with the version taken from the tag.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), follow the [Code of Conduct](CODE_OF_CONDUCT.md), and report security issues through the process in [SECURITY.md](SECURITY.md).

## License

Distributed under the [MIT License](LICENSE).
