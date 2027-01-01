#!/usr/bin/env node
// Copy the design system's shared sources into the packages that ship them.
//
//   node scripts/sync.mjs          write the copies
//   node scripts/sync.mjs --check  exit 1 if any copy is out of date (CI)
//
// Each package must be installable on its own (pip and pnpm only see their own
// folder), so the copies are committed. design/ is the source of truth; never
// edit a copy.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = p => readFileSync(join(ROOT, p), 'utf8')

const backdrops = read('design/backdrops.mjs')
const components = read('design/components.mjs')

// Browser build of a module, for pages opened from disk, where ES modules do not load.
const classic = (source, file, title, global, names) => [
  `/* Michel Albert design system: ${title}. Generated from design/${file} by scripts/sync.mjs; do not edit. */`,
  '(function(){',
  source
    .replace(/^import (\{.*\}) from '\.\/backdrops\.mjs'$/gm, 'const $1 = window.MaBackdrops')
    .replace(/^export function /gm, 'function ').replace(/^export const /gm, 'const '),
  `window.${global}={${names.map(n => `${n}:${n}`).join(',')}};`,
  '})();',
  '',
].join('\n')
const classicBackdrops = classic(backdrops, 'backdrops.mjs', 'seeded backdrops', 'MaBackdrops',
  ['PALETTES', 'BACKDROPS', 'drawBackdrop', 'hash', 'rng'])

// The tokens as CSS variables. Dark is the default, light follows the system or data-theme.
function tokensCss({ color, type, spacing, radius, motion }) {
  const alias = v => v.replace(/^\{(.+)\}$/, 'var(--$1)')
  const block = (selector, lines) => `${selector} {\n${lines.map(l => `  ${l}`).join('\n')}\n}`
  const colours = theme => [
    `color-scheme: ${theme};`,
    ...color.tokens.map(({ name, value }) => `--${name}: ${alias(typeof value === 'string' ? value : value[theme])};`),
  ]
  const shared = [
    ...Object.entries(type.families).map(([name, value]) => `--font-${name}: ${value};`),
    ...[spacing.tokens, radius.tokens, motion.durations, motion.easings].flat().map(t => `--${t.name}: ${t.value};`),
  ]
  return [
    '/* Michel Albert design system: tokens. Generated from design/tokens.json by scripts/sync.mjs; do not edit. */',
    block(':root', [...colours('dark'), ...shared]),
    `@media (prefers-color-scheme: light) {\n${block(':root:not([data-theme="dark"])', colours('light'))}\n}`,
    block(':root[data-theme="light"]', colours('light')),
    '',
  ].join('\n')
}

const targets = [
  ['packages/sphinx/src/michel_albert_sphinx/tokens.json', read('design/tokens.json')],
  ['packages/slidev/utils/backdrops.mjs', backdrops],
  ['design/site/tokens.css', tokensCss(JSON.parse(read('design/tokens.json')))],
  ['design/site/backdrops.js', classicBackdrops],
  ['design/site/components.js', classic(components, 'components.mjs', 'component behaviour', 'MaComponents',
    ['moveMark', 'drawLeader', 'createSelection', 'createEdge', 'createDialog'])],
  ['packages/sphinx/src/michel_albert_sphinx/static/backdrops.js', classicBackdrops],
]

const check = process.argv.includes('--check')
let stale = 0
for (const [path, content] of targets) {
  const full = join(ROOT, path)
  const current = existsSync(full) ? readFileSync(full, 'utf8') : null
  if (current === content) continue
  if (check) { console.error(`${relative(ROOT, full)} is out of date; run: node scripts/sync.mjs`); stale++ }
  else { writeFileSync(full, content); console.log(`wrote ${path}`) }
}
process.exit(stale ? 1 : 0)
