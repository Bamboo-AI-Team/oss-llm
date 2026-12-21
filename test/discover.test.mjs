import test from 'node:test'
import assert from 'node:assert/strict'
import {discover, sourceHosts} from '../worker/discover.js'

const now = new Date('2026-12-20T15:30:00Z')
const created = '2026-12-19T18:00:00Z'
const seconds = Date.parse(created) / 1000
const modelURL = 'https://huggingface.co/lab/Open-MoE'
const paperURL = 'https://arxiv.org/abs/2612.12345'
const model = {
  id:'lab/Open-MoE', createdAt:created, likes:100, tags:['safetensors','license:apache-2.0'],
  pipeline_tag:'text-generation', safetensors:{total:1_000_000_000}
}
const paper = {
  id:'2612.12345', publishedAt:created, upvotes:20, title:'Sparse attention at long context',
  summary:'We study a Qwen family of open language models.', githubRepo:'https://github.com/lab/attention'
}
const hit = {objectID:'123', title:'Qwen gains sparse attention', points:230, created_at_i:seconds, url:paperURL}

function fixture(data = {}) {
  const calls = []
  const request = async (url, opts) => {
    const u = new URL(url)
    calls.push({u,opts})
    if (data.override) {
      const response = data.override(u,opts)
      if (response) return response
    }
    if (u.host === 'huggingface.co' && u.pathname === '/api/models') {
      const rows = u.searchParams.get('pipeline_tag') === 'text-generation' ? data.models : data.vision
      return Response.json(rows ?? [])
    }
    if (u.host === 'huggingface.co' && u.pathname === '/api/daily_papers') {
      return Response.json((data.papers ?? []).map(paper => ({paper})))
    }
    if (u.host === 'huggingface.co' && u.pathname.endsWith('/raw/main/README.md')) {
      return new Response('---\nlicense: metadata\n---\n<img src="https://example.com">Test model uses sparse attention.')
    }
    if (u.host === 'hn.algolia.com') return Response.json({hits:data.hits ?? []})
    throw new Error('Unexpected request ' + url)
  }
  return {request,calls}
}

test('primary dates and signals, direct links, overlapping feeds and strongest HN match', async () => {
  const {request,calls} = fixture({
    models:[model], papers:[paper],
    hits:[hit, {...hit,objectID:'456',points:340,url:'https://arxiv.org/pdf/2612.12345v2.pdf?ref=hn'}]
  })
  const {candidates,errors} = await discover({},now,request)
  assert.deepEqual(errors,[])
  assert.equal(calls.length,6)
  assert(calls.every(c => c.opts.redirect === 'error' && c.opts.signal instanceof AbortSignal && !c.opts.headers))
  assert.equal(calls[0].u.searchParams.get('sort'),'trendingScore')
  assert.equal(calls[3].u.searchParams.get('date'),'2026-12-19')
  assert.deepEqual(candidates.map(c => c.id),['paper-2612-12345','hf-lab-open-moe'])
  const [research,repo] = candidates
  assert.equal(research.category,'architecture')
  assert.equal(research.date,'2026-12-19')
  assert.equal(research.sources[0].url,paperURL)
  assert.equal(research.sources.at(-1).url,'https://news.ycombinator.com/item?id=456')
  assert.equal(research.sources.length,4)
  assert.match(research.signal,/340 HN points/)
  assert.equal(repo.category,'models')
  assert.equal(repo.sources[0].url,modelURL)
  assert.match(repo.description,/1000000000 parameters/)
  assert.match(repo.description,/release date unverified/)
  assert.match(repo.description,/Test model uses sparse attention/)
  assert.doesNotMatch(repo.description,/metadata|example\.com|<img/)
  assert(research.score > repo.score)
  assert(candidates.every(c => c.sources.every(s => sourceHosts.has(new URL(s.url).hostname))))
})

test('a quiet day stays empty even with stale, unsupported, malformed, closed or off-topic entries', async () => {
  const {request,calls} = fixture({
    models:[null, ...[
      {likes:99}, {gated:'manual'}, {private:true}, {disabled:true}, {createdAt:'2026-12-21'},
      {createdAt:'2026-12-10'}, {tags:['peft']}, {tags:['gguf']}, {id:'../redirect'},
      {pipeline_tag:'text-to-image'}, {safetensors:null,tags:[]}
    ].map(m => ({...model,...m}))],
    papers:[null,...[
      {id:'../bad'}, {upvotes:19}, {publishedAt:'2026-11-01'}, {publishedAt:null},
      {summary:'A new approach to speech recognition.'},
      {summary:'Proprietary language models',githubRepo:'https://github.com@evil.example/a/b'}
    ].map(p => ({...paper,...p}))],
    hits:[null,...[
      'javascript:alert(1)', 'https://mistral.ai@evil.test/news/demo', 'https://evil.test',
      'https://mistral.ai.evil.test/news/demo', 'https://mistral.ai:8080/news/demo','https://[invalid'
    ].map(url => ({...hit,url}))]
  })
  assert.deepEqual(await discover({},now,request), {candidates:[],errors:[]})
  assert.equal(calls.length,5)
})

test('a people story requires fresh corroborating metadata from the original publisher', async () => {
  const hits = [
    {...hit,url:'https://mistral.ai/news/team?ref=tracking',title:'Mistral appoints a chief scientist'},
    {...hit,objectID:'124',url:'https://allenai.org/blog/old',title:'OLMo welcomes a new team'},
    {...hit,objectID:'125',url:'https://ai.meta.com/blog/other',title:'Llama appoints new research lead'},
    {...hit,objectID:'126',url:'https://qwen.ai/blog/research',title:'Rumor about a Qwen research lead'}
  ]
  const {request,calls} = fixture({hits, override(u) {
    if (!u.pathname.startsWith('/blog/') && !u.pathname.startsWith('/news/')) return
    const date = u.pathname.endsWith('/old') ? '2025-01-01' : '2026-12-18'
    const title = u.pathname.endsWith('/other') ? 'Annual update' : 'Mistral welcomes new research lead'
    return new Response('<head><meta property="og:title" content="' + title + '">' +
      '<meta content="An update from our open language models group." name="description">' +
      '<meta property="article:published_time" content="' + date + '"></head>', {headers:{'Content-Type':'text/html'}})
  }})
  const {candidates,errors} = await discover({},now,request)
  assert.deepEqual(errors,[])
  assert.equal(candidates.length,1)
  assert.equal(candidates[0].category,'people')
  assert.equal(candidates[0].date,'2026-12-18')
  assert.equal(candidates[0].title,'Mistral welcomes new research lead')
  assert.equal(candidates[0].sources[0].url,'https://mistral.ai/news/team')
  assert.equal(calls.length,8)
  assert(calls.slice(5).every(c => c.opts.redirect === 'error' && !c.opts.headers))
})

test('project news and papers survive an unavailable model card and a duplicate submission', async () => {
  const url = 'https://github.com/vllm-project/vllm/releases/tag/v1.2.3'
  const title = 'vLLM releases new serving kernels'
  const {request} = fixture({
    hits:[{...hit,url,title},{...hit,objectID:'789',url:url + '/',title,points:155}],
    models:[model],
    papers:[{...paper,title:'Gradient estimation for language models',githubRepo:'https://github.com/../bad'}],
    override(u) {
      if (u.pathname.endsWith('/README.md')) throw Error('timeout')
    }
  })
  const {candidates,errors} = await discover({},now,request)
  assert.deepEqual(errors,['HF model card'])
  assert.deepEqual(candidates.map(c => c.category).sort(),['algorithms','models','tools'])
  const tools = candidates.find(c => c.category === 'tools')
  assert.equal(tools.sources[0].url,url)
  assert.equal(tools.signal,'230 HN points')
  assert.equal(candidates.find(c => c.category === 'algorithms').sources.length,2)
})

test('optional social feeds corroborate canonical links without forwarding secrets or post content', async () => {
  const env = {X_BEARER_TOKEN:'x-test',REDDIT_CLIENT_ID:'id',REDDIT_CLIENT_SECRET:'secret',REDDIT_USER_AGENT:'agent'}
  const {request,calls} = fixture({
    models:[{...model,likes:15}], papers:[{...paper,upvotes:4}],
    override(u) {
      if (u.hostname === 'api.x.com') return Response.json({data:[{
        id:'456',created_at:created,public_metrics:{like_count:250},text:'post content',
        entities:{urls:[{expanded_url:modelURL + '?ref=x'},{expanded_url:'https://evil.test/'}]}
      }]})
      if (u.hostname === 'www.reddit.com') return Response.json({access_token:'test-token'})
      if (u.hostname === 'oauth.reddit.com') return Response.json({data:{children:[{data:{
        url:paperURL,created_utc:seconds,title:'post content',score:200,author:'reddit-author'
      }}]}})
    }
  })
  const result = await discover(env,now,request)
  assert.deepEqual(result.errors,[])
  assert.equal(result.candidates.length,2)
  assert.equal(result.candidates[0].sources.at(-1).url,'https://x.com/i/status/456')
  assert.doesNotMatch(JSON.stringify(result),/secret|x-test|test-token|post content|reddit-author|evil\.test/)
  const auth = calls.filter(c => c.opts.headers?.Authorization)
  assert.deepEqual(auth.map(c => c.u.hostname),['api.x.com','www.reddit.com','oauth.reddit.com'])
  assert.equal(auth[0].opts.headers.Authorization,'Bearer x-test')
  assert.equal(auth[1].opts.body.get('grant_type'),'client_credentials')
  assert.equal(auth[2].opts.headers.Authorization,'Bearer test-token')
})

test('source failure is isolated, credentials are redacted, output is bounded and ranked', async () => {
  const {request,calls} = fixture({
    models:Array.from({length:40},(_,i) => ({...model,id:'lab/model-' + i,likes:100+i*30})),
    override(u) {
      if (u.pathname === '/api/daily_papers') return new Response('error',{status:503})
      if (u.hostname === 'hn.algolia.com') return Response.json({unexpected:true})
      if (u.hostname === 'api.x.com') throw new Error('secret token')
    }
  })
  const {candidates,errors} = await discover({X_BEARER_TOKEN:'secret token'},now,request)
  assert.deepEqual(errors.sort(),['HF papers HTTP 503','HF prior papers HTTP 503','Hacker News','X'])
  assert.equal(candidates.length,24)
  assert.equal(calls.filter(c => c.u.pathname.endsWith('README.md')).length,4)
  assert.equal(candidates[0].title,'lab/model-39')
  assert(candidates.every((item,i) => !i || candidates[i-1].score >= item.score))
})
