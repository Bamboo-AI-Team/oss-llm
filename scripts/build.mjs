import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { Script } from 'node:vm'
import assert from 'node:assert/strict'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const raw = read('src/data.json')
const atlas = JSON.parse(raw)
const logos = JSON.parse(read('src/logos.json'))

// A single-file bundle also works from file://, including KaTeX fonts.
const parts = ['land', 'diagrams', 'math', 'i18n', 'common', 'terms', 'carousel', 'plots', 'layers', 'views', 'trending', 'evolution', 'relations', 'navigation', 'backbone', 'viewer']
const client = `\n'use strict'\nconst logos=${JSON.stringify(logos)};\n\n` +
  parts.map(part => read(`src/${part}.js`)).join('')
new Script(client)
assert(!/<\/script/i.test(client))

const ids = new Set(atlas.models.map(m => m.id))
const diagrams = new Set(atlas.arch.map(a => a.id))
assert(ids.size && ids.size === atlas.models.length)
assert.equal(diagrams.size, atlas.arch.length)
for (const model of atlas.models) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(model.date), model.id)
  if (model.stack) {
    const {order, kinds, ffn, source} = model.stack
    assert.equal(order.length, parseInt(model.layers,10), model.id)
    assert([...order].every(i => kinds[i]), model.id)
    assert(kinds.every(([,id]) => !id || diagrams.has(id)), model.id)
    assert(!ffn || (ffn.length===order.length && /^[DM]+$/.test(ffn)), model.id)
    assert(/^https:\/\//.test(source))
  }
  assert(model.arch.every(id => diagrams.has(id)), model.id)
}
for (const highlight of atlas.highlights) {
  const model = atlas.models.find(m=>m.id===highlight.id)
  assert(model && (!highlight.arch || model.arch.includes(highlight.arch)), highlight.id)
}
for (const run of atlas.aa.models) {
  if (run.id) assert(ids.has(run.id) && run.open, run.name)
  for (const key of ['cost','minutes','first']) {
    assert(run[key] === null || (Number.isFinite(run[key]) && run[key] >= 0), run.name + ' ' + key)
  }
}

const html = read('src/index.html').replace(/\{\{([^}]+)\}\}/g, (_, key) => {
  if (key === 'app') return client
  if (['src/en.json', 'src/trending.json', 'bamboo-terms'].includes(key)) {
    // Optionally embed Bamboo's public export in a portable build.
    const input = key !== 'bamboo-terms' ? read(key) : process.env.OPENATLAS_TERMS_FILE
      ? readFileSync(process.env.OPENATLAS_TERMS_FILE, 'utf8') : '{"cards":[]}'
    return JSON.stringify(JSON.parse(input)).replace(/[<>&\u2028\u2029]/g,
      ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'))
  }
  if (key === 'src/data.json') {
    // Strip only JSON whitespace to preserve published numeric precision.
    const compact = raw.replace(/"(?:[^"\\]|\\.)*"|\s+/g, match => match.startsWith('"') ? match : '')
    assert.deepEqual(JSON.parse(compact), atlas)
    return compact.replace(/[<>&\u2028\u2029]/g,
      ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'))
  }
  assert(['vendor/katex.min.js', 'vendor/katex-fonts.min.css', 'src/styles.css', 'src/evolution.css', 'src/layers.css', 'src/detail.css', 'src/trending.css', 'src/terms.css'].includes(key))
  return read(key)
})
const dist = new URL('../dist/', import.meta.url)
mkdirSync(dist, { recursive: true })
writeFileSync(new URL('index.html', dist), html)
console.log(`OpenAtlas · ${atlas.updated} · ${ids.size} models · ${diagrams.size} architectures`)
