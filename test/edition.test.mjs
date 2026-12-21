import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {editions} from '../worker/edition.js'
import {edit} from '../worker/editor.js'

const today = new Date('2026-12-20T15:00:00Z')
const tomorrow = new Date('2026-12-21T15:00:00Z')
const description = 'Sparse attention reduces cache reads for open-weight language models.'
const paper = {
  id:'2612.54321', publishedAt:'2026-12-19T12:30:00Z',
  title:'Sparse attention for open language models', summary:description, upvotes:48
}
const source = {label:'arXiv', url:'https://arxiv.org/abs/' + paper.id}
const candidate = {
  id:'paper-2612-54321', date:'2026-12-19', category:'architecture', sources:[source],
  title:paper.title, description, signal:'48 HF Papers upvotes'
}
const copy = {
  id:candidate.id, evidence:'Sparse attention reduces cache reads',
  en:{title:'Fewer cache reads', summary:'The authors report fewer cache reads with sparse attention.', why:'Measure memory traffic during decoding.'},
  zh:{title:'减少缓存读取', summary:'论文报告稀疏注意力能减少缓存读取。', why:'可以在解码时测量内存流量。'}
}
const ai = (...stories) => ({run:async () => ({response:{stories}})})

function archive(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return editions({exec:(sql,...params) => db.prepare(sql).all(...params)})
}

function feeds(papers = [paper], down = false) {
  return async raw => {
    const url = new URL(raw)
    if (url.hostname === 'hn.algolia.com') return down ? new Response(null,{status:503}) : Response.json({hits:[]})
    if (url.pathname === '/api/daily_papers') return Response.json(papers.map(paper => ({paper})))
    if (url.pathname === '/api/models') return Response.json([])
    throw Error('Unexpected feed')
  }
}

test('concurrent refreshes publish once, preserve original dates, and skip retries and repeats', async t => {
  const store = archive(t)
  assert.deepEqual(store.feed(),{checkedAt:null,issues:[]})
  const env = {AI:ai(copy)}
  await Promise.all([store.refresh(env,today,feeds()),store.refresh(env,today,feeds())])
  const {issues} = store.feed()
  assert.equal(issues.length,1)
  assert.equal(issues[0].date,'2026-12-20')
  assert.deepEqual(issues[0].stories,[{
    id:candidate.id, date:'2026-12-19', category:'architecture', signal:candidate.signal,
    sources:[source,{label:'HF Papers',url:'https://huggingface.co/papers/' + paper.id}],
    en:copy.en, zh:copy.zh
  }])
  let requests = 0
  await store.refresh({},today,() => { requests++ })
  assert.equal(requests,0)
  // A repeat on the next day is deduplicated before any AI call.
  await store.refresh({},tomorrow,feeds())
  assert.deepEqual(store.feed(),{checkedAt:tomorrow.toISOString(),issues})
})

test('an empty scan and an explicit editorial skip advance freshness without an issue', async t => {
  const store = archive(t)
  await store.refresh({},today,feeds([]))
  assert.deepEqual(store.feed(),{checkedAt:today.toISOString(),issues:[]})
  await store.refresh({AI:ai()},tomorrow,feeds())
  assert.deepEqual(store.feed(),{checkedAt:tomorrow.toISOString(),issues:[]})
})

test('the feed keeps the latest 30 published editions independent of quiet days', async t => {
  const store = archive(t)
  for (let i=0; i<31; i++) {
    const date = new Date(Date.UTC(2026,11,i+1,15))
    const id = '2612.' + (54000+i)
    await store.refresh({AI:ai({...copy,id:'paper-' + id.replace('.','-')})},date,
      feeds([{...paper,id,publishedAt:date.toISOString()}]))
  }
  const next = new Date('2027-01-01T15:00:00Z')
  await store.refresh({},next,feeds([]))
  const {issues,checkedAt} = store.feed()
  assert.equal(checkedAt,next.toISOString())
  assert.equal(issues.length,30)
  assert.equal(issues[0].date,'2026-12-31')
  assert.equal(issues.at(-1).date,'2026-12-02')
})

test('failed scans and ungrounded responses leave the day open for retry', async t => {
  const store = archive(t)
  await assert.rejects(store.refresh({},today,feeds([],true)), /incomplete scan/i)
  await assert.rejects(store.refresh({AI:ai()},today,feeds([paper],true)), /partial scan/i)
  await assert.rejects(store.refresh({AI:ai({...copy,evidence:'No such passage in the source.'})},today,feeds()), /grounded/i)
  await assert.rejects(store.refresh({AI:{run:async () => ({response:{}})}},today,feeds()), /editorial decision/i)
  assert.deepEqual(store.feed(),{checkedAt:null,issues:[]})
  await store.refresh({AI:ai(copy)},today,feeds())
  assert.equal(store.feed().issues.length,1)
})

test('editor cannot replace links, dates, categories or metrics, or expose private evidence', async () => {
  const result = {
    ...copy, date:'2099-12-31', category:'people', sources:[{label:'bad',url:'https://evil.example'}],
    signal:'invented popularity', en:{...copy.en,internal:'hidden'}
  }
  const model = {run:async (_,input) => {
    const prompt = JSON.parse(input.messages.at(-1).content)
    assert.equal(prompt.candidates.length,1)
    assert.equal(prompt.candidates[0].description,description)
    assert.equal(prompt.candidates[0].sources,undefined)
    return {response:JSON.stringify({stories:[result]})}
  }}
  assert.deepEqual(await edit(model,[candidate],[]),[{
    id:candidate.id, date:candidate.date, category:candidate.category,
    sources:candidate.sources, signal:candidate.signal, en:copy.en, zh:copy.zh
  }])
})

test('an invalid link is skipped before deduplication without hiding independent evidence', async () => {
  const bad = ['not a URL','http://arxiv.org/abs/123','javascript:alert(1)','https://arxiv.org.evil.example/abs/123',
    'https://user:password@arxiv.org/abs/123','https://arxiv.org:9999/abs/123']
  const rows = bad.map((url,i) => ({...candidate,id:'invalid-' + i,sources:[{...source,url}]}))
  const result = await edit(ai(...rows.map(c => ({...copy,id:c.id})),copy),[...rows,candidate],[])
  assert.deepEqual(result.map(c => c.id),[candidate.id])
})

test('editor rejects unknown ids, missing evidence, markup and incomplete bilingual copy', async () => {
  const invalid = [
    {id:'unknown'}, {evidence:null}, {evidence:'Sparse'}, {evidence:'fabricated evidence goes here'},
    {zh:{...copy.zh,summary:'Only in English'}}, {zh:{...copy.zh,why:''}},
    {en:{...copy.en,title:'<b>HTML</b>'}}, {en:{...copy.en,summary:'See https://example.com'}},
    {en:{...copy.en,why:'Click\nhere'}}, {en:{...copy.en,title:'x'.repeat(500)}}
  ]
  for (const change of invalid) {
    await assert.rejects(edit(ai({...copy,...change}),[candidate],[]), /grounded/i)
  }
  const long = description.repeat(3)
  await assert.rejects(edit(ai({...copy,evidence:long}),[{...candidate,description:long}],[]), /grounded/i)
})

test('deduplication handles tracked URLs and distinct Hacker News discussions, with five stories at most', async () => {
  const hn = n => ({label:'Hacker News',url:'https://news.ycombinator.com/item?id=' + n})
  const previous = [{...candidate,en:copy.en,sources:[source,hn(10)]}]
  const tracked = {...candidate,id:'mirror',sources:[{...source,url:source.url + '/?ref=share#top'}]}
  const fresh = Array.from({length:7},(_,i) => ({...candidate,id:'hn-' + (11+i),sources:[hn(11+i)]}))
  const duplicate = {...fresh[0],id:'another-id'}
  const rows = [tracked,fresh[0],duplicate,...fresh]
  const result = await edit(ai(...rows.map(c => ({...copy,id:c.id}))),rows,previous)
  assert.deepEqual(result.map(c => c.id),fresh.slice(0,5).map(c => c.id))
})
