# Design system

Calm, precise, plain. The visual identity for Michel Albert's site, blog,
tools, docs and talks. Open `site/index.html` in a browser for the full
reference with live examples.

## Files

| File | Role |
|---|---|
| `tokens.json` | Colours (dark and light), type, spacing, radii and motion, with the intended use of each token. Packages generate their CSS from a copy. |
| `backdrops.mjs` | The nine seeded backdrops and the guide for choosing one. ES module, canvas 2D. |
| `components.mjs` | What CSS alone cannot do: travelling marks, leader lines, the edge. ES module without dependencies. |
| `site/index.html` | Reference page: palette, type, shape, components, selection, states, edge, motion, backdrops, slides, imagery. |
| `site/demo.html` | A small app with made-up content that uses everything together. |
| `site/tokens.css` | The tokens as CSS variables. Generated. |
| `site/components.css` | Styles of all components. Needs the tokens as CSS variables. |
| `site/components.js` | Browser build of `components.mjs` for the page. Generated. |
| `site/examples.js`, `site/examples.css` | Shared by the two pages. Not part of the design system. |
| `site/backdrops.js` | Browser build of `backdrops.mjs` for the page. Generated. |

## Core rules

- Dark is the main theme. One apricot accent on warm brown neutrals, with teal (`support`) as its cool counterpart. All other hues are states.
  Diagrams add six category colours (`diagram-1` to `diagram-6`, text on them `on-diagram-N`): they only tell
  categories apart, never carry state, and stay distinct for protan, deutan and tritan readers (tested in the
  Sphinx package).
- Source Sans 3 for text, Source Code Pro for code. Headings at weight 600, nothing heavier.
- Flat surfaces, 1px hairlines, 4px radius (2px for tags, none for tables). Only a raised reading sheet casts a shadow.
- Flyouts (menus, select lists, popovers) are opaque: `surface-200` with a hairline, never the page showing through.
- An app's main menu stays on one line. Entries that do not fit move into a "More" menu, from the end of the list,
  by measuring the free space and without breakpoints. The open page always stays in the bar, marked by weight 600
  and a 2px accent line.
- Running text near 65 characters per line. Code and other preformatted blocks never wrap.
- Voice: short sentences, sentence case, no emoji, no exclamation marks.

## Colour

- The accent marks what is active: primary buttons, links, focus, selection.
- `support` marks what is neutral or deliberate: notes, modes the user switched
  on, code keywords. Never use it for a button, a link or a selection.
- Hues are chosen on the OKLCH wheel. The accent (64°) has almost the hue of
  `clay`, so it belongs to the brown surfaces. `warn` (100°) and `critical`
  (16°) keep their distance from it. When you change one of them, check the
  others too.
- For some colour-blind readers, the accent and `warn` look nearly the same in
  the light theme. A state always carries its word.

## Apps

- A panel is a card. Its name is top left, its count or cost top right. Help
  for the selected item and the actions have a fixed place at the bottom.
- Muted ink is for labels, ink for values, the accent for what is active, critical
  for what is blocked or dangerous.
- One mark per group shows the selection: a tinted field in lists, corner
  marks in grids, the 2px line in tabs. The selected name is set in weight
  600. Selection and keyboard focus are two different marks.
- Slots show capacity: solid is filled, outlined is free, hatched is locked.
  The number is always written next to them.
- A blocked panel stays readable. The reason takes the place of the action,
  with a way out if there is one.
- Offer undo before you ask for confirmation. If there is no undo, the card
  itself asks. "Cancel" appears where "Delete" was and has the focus. Use a
  dialog only if the action affects more than one item.

### Dialog

- A dialog builds itself from the pieces of the project's backdrop, starting at
  the side of the button that was used. Afterwards it is a plain panel.
- Only dialogs open like this. Menus, flyouts and tooltips fade.
- The safe button has the focus. Escape works at any time.
- Clicks count only when the panel is complete, so that a double click cannot
  hit a button that just appeared.

### Edge

The space around the cards carries the project's backdrop, faded towards the
middle. It tells the situation of the whole app, never of a single item.

| Level | Use for | Look |
|---|---|---|
| `rest` | Nothing to tell | Neutral, still |
| `mode` | Something the user switched on | `support`, swells up once |
| `problem` | Something is wrong, the app handles it | `warn`, fades in |
| `action` | The user has to act | `critical` with a solid line around the app, breathes |

- If the edge keeps moving, it is the user's turn. A "Got it" button stops the
  movement and keeps the message.
- The header always names the situation in words and holds the way out.
- Show the highest level only.
- The solid line is needed: with red-green blindness, yellow and red can look
  the same. It also works with `prefers-reduced-motion`.
- Show a lost connection only after about 3 seconds. This is a guess and has
  not been tested in a real app yet.
- When a problem is over, leave a note in the header with the start and the
  end time.

### Motion

- A mark stretches: the front edge leaves first, the back edge follows. A new
  selection interrupts it.
- A leader line in a map or diagram draws itself when the selection changes,
  not when the page opens.
- Values, numbers and typed text never animate.
- Only the edge at level `action` repeats. Everything else moves once.
- With `prefers-reduced-motion`, marks jump, dialogs appear at once and the
  edge only changes its colour and strength.

## Backdrops

Covers, section slides and the margins around a docs reading sheet carry a
seeded backdrop. Each project picks one style and seeds it with its name; a
deck, its handouts and its docs share it. Content stays on plain surfaces.

| Backdrop | Use for |
|---|---|
| `contours` | Default. Overviews, personal pages, anything without a stronger metaphor |
| `circuit` | Networks, protocols, hardware, infrastructure, backbone, operations |
| `mosaic` | Data models, databases, components, design systems, building blocks |
| `flow` | Pipelines, streaming, events, async work, workflows, change over time |
| `facets` | Architecture viewpoints, security, hardening, structure |
| `ridges` | Observability, metrics, monitoring, performance, signals |
| `halftone` | Writing, documentation, publishing, communication |
| `engraving` | Fundamentals, theory, history, legacy systems, retrospectives |
| `barcode` | Encodings, binary formats, identifiers, inventory, analytics |

Backdrops use the background, the hairline colour and lightness steps between
them. Never add a hue or raise their contrast. The edge of an app is the one
exception, see above.

Every surface draws them with this generator: Slidev imports `backdrops.mjs`,
and the design site and the Sphinx package ship the browser build
(`michel_albert_backdrop_style` in a project's `conf.py`).

## Slides

Talks: dark, one assertion and one piece of evidence per slide, progress rail.
Courses: dimmed sand, reference layout, section label, footer with quotable slide
IDs. Speaker notes never appear on the audience screen. See `packages/slidev`.
