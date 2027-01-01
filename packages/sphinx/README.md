# michel-albert-sphinx

Michel Albert's design system for Sphinx documentation. One line in `conf.py`
gives a project the same type, colours and shapes as the rest of the identity,
in light and dark, on the [sphinx-immaterial](https://jbms.github.io/sphinx-immaterial/) theme.

## Use it in a project

Add the dependency (pin a tag):

```toml
[project.optional-dependencies]
docs = ["michel-albert-sphinx @ git+https://github.com/exhuma/michel-albert-design@sphinx-v0.9.1#subdirectory=packages/sphinx"]
```

Add the extension to `conf.py` and leave `html_theme` unset:

```python
extensions = ["michel_albert_sphinx"]
```

Build with warnings as errors:

```console
sphinx-build -W --keep-going -b html docs docs/_build/html
```

The extension enables `sphinx_immaterial`, sets a light/dark palette that follows
the reader's OS, turns off Google Fonts (the fonts ship with the package), and adds
the stylesheet. A project's own `html_theme_options` win key by key.

## What it looks like

- Source Sans 3 for text, Source Code Pro for code, headings at weight 600.
- Warm brown neutrals, one apricot accent with teal as its counterpart, flat surfaces with 1px hairlines, 4px radii.
- Running text in a column of about 65 characters, with a line height of 1.62 and
  1.2em between paragraphs. Type grows with the screen (18.5 px on laptops, about
  20, 22 and 26 px at 1600, 2000 and 2800 px wide); the line length in characters
  stays the same. Page titles are 1.84 times the text size.
- One centred frame: navigation, text, an optional margin and the table of contents.
  Its width follows the page: pages without margin notes get a narrower frame, so no
  empty band is left beside the table of contents.
- The reading column (text and its margin notes) is raised between hairlines; navigation
  and the table of contents sit one surface step down. Margin notes share the text's
  surface because they belong to the paragraph beside them.
- Notes, tips, hints and "see also" that follow a paragraph or list sit in the margin
  beside it on screens 1365 px and wider, and below it on narrower ones; reading order
  never changes.
  On pages with margin notes, code, tables and API signatures span text and margin.
- The start page's first paragraph is a lede with a clay band.
- On screens wider than the frame, the page is a raised sheet with a soft halo over
  one of the design system's nine seeded backdrops (contour lines by default). The
  backdrop is crisp next to the sheet and fades toward the screen edges. It is generated
  from the project name, so every project gets its own picture in its chosen style; the
  text never sits on it. It is drawn in the browser by the same generator as slides and
  the design site; without JavaScript the page keeps its plain background.
- Links in running text are underlined; navigation links are not.
- Code and other preformatted text never wrap. Long lines scroll inside the block,
  which can be reached with Tab and scrolled with the arrow keys.
- Callouts: `note` (teal), `tip`/`hint` (done), `warning`/`caution` (check),
  `danger`/`error` (blocked).
- Syntax highlighting uses the design system's `code-*` tokens: teal keywords, plum
  constants, dark-clay built-ins (`print`, `len`, `self`), slate function and class
  names and data keys, ochre numbers and decorators, moss strings, muted comments.
- Mermaid diagrams (`.. md-mermaid::`, with optional `:caption:` and `:name:`) are drawn
  in the theme's colours and follow light and dark, as wide as the column and at most
  75% of the screen height (36rem), centred. Six category colours
  (`diagram-1` to `diagram-6`, used with the classes `cat1` to `cat6` and for pie
  slices and other series) stay distinct for colour-blind readers. Every diagram has
  an enlarge button for a full-screen view with pan, zoom, fit, SVG download and a
  link that reopens it (`#name`). Mermaid ships with the site; no CDN.

## Pygments styles

The same colours are installed as Pygments styles, for any tool that highlights with
Pygments (other Sphinx themes, MkDocs, Jupyter, the terminal):

```console
pygmentize -O style=michel-albert-dark -f terminal256 example.py
```

`michel-albert-light` and `michel-albert-dark` are built from `tokens.json` and the same
role table (`code_roles.py`) as the stylesheet.

`docs/style-reference.rst` shows every styled element on one page.

Options in `conf.py`:

| Setting | Default | Effect |
|---|---|---|
| `michel_albert_margin_notes` | `True` | Notes after prose go to the margin. |
| `michel_albert_home_header` | `True` | The start page's first paragraph is a lede. |
| `michel_albert_backdrop` | `True` | Seeded backdrop outside the frame. |
| `michel_albert_backdrop_style` | `"contours"` | Backdrop style; see the table in `design/README.md`. |
| `michel_albert_backdrop_seed` | `project` | Seed for the backdrop. |

Give a single note `:class: ma-inline` to keep it in the text.

## Change the look

Never add CSS to a project; change it here.

1. Edit the tokens in `design/tokens.json` at the repository root and run
   `node scripts/sync.mjs` there (never edit the copy in `src/`), or edit `styles/base.css` (content rules), `styles/immaterial.css` (theme colours),
   `styles/layout.css` (sizes, columns, margin notes) or
   `src/michel_albert_sphinx/code_roles.py` (which syntax role gets which code token).
2. Regenerate the shipped stylesheet: `python scripts/generate_css.py`.
3. Run `pytest`. It checks WCAG contrast for every colour pair in both themes, builds
   these docs with `-W`, and fails if the generated stylesheet is stale.
4. Bump `version` in `pyproject.toml`, tag `sphinx-vX.Y.Z`, push.

## Claude Code

This repository is also a Claude Code plugin marketplace. The `michel-albert-docs`
plugin adds a skill that makes Claude Code use this package whenever it creates,
builds or restyles Sphinx documentation.

```console
claude plugin marketplace add exhuma/michel-albert-design
claude plugin install michel-albert-docs@michel-albert
```

## Licences

Code: MIT (see `LICENSE`). Fonts: SIL Open Font License 1.1
(`src/michel_albert_sphinx/static/fonts/OFL-*.txt`).
