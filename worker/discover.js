// Popularity is a discovery signal. Only the editorial pass can publish an item.
const DAY = 86_400_000
const HF = 'https://huggingface.co'
const modelNames = /\b(?:qwen|deepseek|llama|gemma|mistral|mixtral|olmo|kimi|glm|gpt-oss|nemotron|smollm)(?=\d|\b)/i
const languageModels = /\b(?:LLMs?|VLMs?|language models?|vllm|sglang|llama\.cpp)\b/i
const open = /\b(?:open[- ](?:sourced?|weights?|(?:language )?models?)|vllm|sglang|llama\.cpp|gguf)\b/i
const people = /\b(joins?|joined|welcomes?|leaves|co-founders?|appoints?|appointed|new (?:research )?(?:lab|team)|research lead|chief scientist)\b/i
const speculative = /\?|rumou?r|unconfirmed|reportedly|alleged|leak/i
const official = new Set([
  'ai.meta.com', 'ai.google.dev', 'blog.google', 'deepmind.google', 'allenai.org',
  'mistral.ai', 'qwenlm.github.io', 'qwen.ai', 'api-docs.deepseek.com',
  'moonshot.ai', 'blog.vllm.ai', 'lmsys.org', 'blog.sglang.io', 'blogs.nvidia.com'
])
export const sourceHosts = new Set([
  ...official, 'huggingface.co', 'github.com', 'arxiv.org', 'news.ycombinator.com', 'x.com'
])
const repo = /^[a-z\d][\w.-]{0,95}\/[a-z\d][\w.-]{0,95}$/i
const number = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
const plain = (s, n) => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0,n) : ''
const day = ms => new Date(ms).toISOString().slice(0,10)

function recent(value, now, days) {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  const time = typeof value === 'number' ? value * 1000 : Date.parse(value)
  return time <= now && time > now - days * DAY ? day(time) : null
}

function category(title) {
  if (/\b(architecture|attention|transformers?|mixture[- ]of[- ]experts|moe|state space|linear recurrence)\b/i.test(title)) return 'architecture'
  if (/\b(vllm|sglang|llama\.cpp|serving|runtime|kernels?|library|toolkit|framework)\b/i.test(title)) return 'tools'
  if (/\b(releases?|introducing|launches?|weights)\b/i.test(title)) return 'models'
  return 'algorithms'
}

function modelsURL(pipeline_tag) {
  const query = new URLSearchParams({pipeline_tag, sort:'trendingScore', direction:'-1', limit:'60'})
  for (const field of ['createdAt', 'safetensors', 'likes', 'tags', 'private', 'disabled', 'gated', 'pipeline_tag']) {
    query.append('expand', field)
  }
  return HF + '/api/models?' + query
}

function model(m, now) {
  const date = recent(m?.createdAt, now, 7)
  const title = m?.id
  const tags = Array.isArray(m?.tags) ? m.tags.filter(t => typeof t === 'string') : []
  if (!date || typeof title !== 'string' || !repo.test(title) || m.private || m.disabled || m.gated) return
  if (!['text-generation','image-text-to-text'].includes(m.pipeline_tag)) return
  if (tags.some(t => /^(?:gguf|peft|adapter|quantized|base_model:quantized:.*|base_model:adapter:.*)$/i.test(t))) return
  const total = number(m.safetensors?.total)
  if (!total && !tags.some(t => ['pytorch', 'safetensors'].includes(t))) return
  const license = tags.find(t => /^license:[\w.-]{1,55}$/.test(t))
  const description = [
    'Hugging Face repository created ' + date + ' for ' + m.pipeline_tag + '. Public release date unverified.',
    total && 'Safetensors lists ' + total + ' parameters.',
    license && 'Repository tag ' + license + '.'
  ].filter(Boolean).join(' ')
  const likes = number(m.likes)
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/, '')
  return {
    id:'hf-' + (slug.length <= 69 ? slug : slug.slice(0,28) + '-' + slug.slice(-40)),
    date, category:'models', title, description, sources:[{label:'Hugging Face',url:HF + '/' + title}],
    signal:likes + ' Hugging Face likes', score:likes / 100
  }
}

function paper(entry, now) {
  const p = entry?.paper
  const date = recent(p?.publishedAt, now, 7)
  if (!date || typeof p.id !== 'string' || !/^\d{4}\.\d{4,5}$/.test(p.id)) return
  const title = plain(p.title, 240)
  const description = plain(p.summary, 1800)
  const text = title + ' ' + description
  if (!title || !description || !(languageModels.test(text) || modelNames.test(text))) return
  const code = typeof p.githubRepo === 'string' && p.githubRepo.startsWith('https://github.com/')
    && repo.test(p.githubRepo.slice('https://github.com/'.length))
  if (!code && !open.test(text) && !modelNames.test(text)) return
  const sources = [
    {label:'arXiv',url:'https://arxiv.org/abs/' + p.id},
    {label:'HF Papers',url:HF + '/papers/' + p.id}
  ]
  if (code) sources.push({label:'GitHub',url:p.githubRepo})
  const votes = number(p.upvotes)
  return {
    id:'paper-' + p.id.replace('.','-'), date, category:category(title), title, description, sources,
    signal:votes + ' HF Papers upvotes', score:votes / 20
  }
}

// Strip tracking parameters and reject non-HTTPS, credentials and custom ports.
function canonical(value) {
  if (typeof value !== 'string' || !value.startsWith('https://') || value.length > 400) return
  let url
  try { url = new URL(value) } catch { return }
  if (url.username || url.password || url.port || !/^\/[\w./-]+$/.test(url.pathname)) return
  if (url.hostname === 'arxiv.org') {
    const id = url.pathname.match(/^\/(?:abs|pdf)\/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?$/)?.[1]
    if (id) return 'https://arxiv.org/abs/' + id
  }
  return url.origin + url.pathname.replace(/\/+$/, '')
}

function discussion(hit, url, date, points) {
  const {hostname,pathname} = new URL(url)
  const title = plain(hit.title, 220)
  if (points < 150 || pathname.length < 4 || !title || speculative.test(title)) return
  if (!modelNames.test(title) && !(open.test(title) && languageModels.test(title))) return
  if (!official.has(hostname) && !url.startsWith(HF + '/blog/') &&
      !/^https:\/\/github\.com\/(vllm-project\/vllm|ggml-org\/llama\.cpp|sgl-project\/sglang|huggingface\/transformers)(\/releases\/tag\/[\w.-]+)?$/.test(url)) return
  return {
    id:'hn-' + hit.objectID, date, category:people.test(title) ? 'people' : category(title), title,
    description:'Hacker News discussion on ' + date + '. Only the headline is available. Release date unverified. ' + title,
    sources:[{label:hostname,url}], signal:'', score:0
  }
}

async function prefix(request, url, type, limit) {
  const response = await request(url, {redirect:'error', signal:AbortSignal.timeout(8000)})
  if (!response.ok || !response.headers.get('content-type')?.includes(type) || !response.body) {
    await response.body?.cancel()
    return ''
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  try {
    while (text.length < limit) {
      const {done, value} = await reader.read()
      if (done) break
      text += decoder.decode(value, {stream:true})
    }
  } finally { await reader.cancel() }
  return text.slice(0,limit)
}

// Card excerpts are untrusted text. Ignore metadata, badges and outgoing links.
async function enrichModel(item, request) {
  const raw = await prefix(request, item.sources[0].url + '/raw/main/README.md', 'text/plain', 24_000)
  const body = raw.replace(/^---\r?\n[\s\S]*?\n---(?:\r?\n|$)/, '')
    .replace(/<[^>]{1,1000}>|!\[[^\]]{0,200}\]\([^)]{1,1000}\)|https?:\/\/\S+/g, ' ')
  const excerpt = plain(body, 1400)
  if (excerpt) item.description += ' Model card excerpt (publisher claims). ' + excerpt
}

// A social headline cannot substantiate a personnel change. Require a dated
// publisher announcement and use only its own wording as editorial evidence.
async function announcement(item, now, request) {
  const url = new URL(item.sources[0].url)
  if (!official.has(url.hostname) || !/^\/(?:blog|news|newsroom|research|posts)\//.test(url.pathname)) return
  const head = (await prefix(request, url.href, 'text/html', 96_000)).split(/<\/head>/i,1)[0]
  const meta = new Map()
  for (const [tag] of head.matchAll(/<meta\s[^>]{1,2400}>/gi)) {
    const name = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1]
    const value = tag.match(/\bcontent=(?:"([^"]+)"|'([^']+)')/i)
    if (name && value) meta.set(name, value[1] || value[2])
  }
  const date = recent(meta.get('article:published_time') || head.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1], now, 7)
  const title = plain(meta.get('og:title'), 240)
  const description = plain(meta.get('og:description') || meta.get('description'), 600)
  const text = title + ' ' + description
  if (!date || !title || !description || !people.test(text) || speculative.test(text)) return
  if (!modelNames.test(text) && !(open.test(text) && languageModels.test(text))) return
  return {...item, date, title, description}
}

async function reddit(get, env) {
  const {REDDIT_CLIENT_ID:id, REDDIT_CLIENT_SECRET:secret, REDDIT_USER_AGENT:agent} = env
  if (!id || !secret || !agent) throw new Error('Incomplete configuration')
  const token = await get('https://www.reddit.com/api/v1/access_token', {
    method:'POST', body:new URLSearchParams({grant_type:'client_credentials'}),
    headers:{'User-Agent':agent, Authorization:'Basic ' + btoa(id + ':' + secret)}
  })
  if (!token?.access_token) throw new Error('OAuth failed')
  const listing = await get('https://oauth.reddit.com/r/LocalLLaMA/top?t=day&limit=50&raw_json=1', {
    headers:{'User-Agent':agent, Authorization:'Bearer ' + token.access_token}
  })
  return listing?.data?.children
}

async function xPosts(get, token, now) {
  const params = new URLSearchParams({
    query:'(url:huggingface.co OR url:arxiv.org) (LLM OR "language model" OR "open weights" OR "open source") -is:retweet',
    start_time:new Date(now - 2 * DAY).toISOString(), max_results:'25', sort_order:'relevancy',
    'post.fields':'entities,created_at,public_metrics'
  })
  const result = await get('https://api.x.com/2/tweets/search/recent?' + params, {
    headers:{Authorization:'Bearer ' + token}
  })
  return result?.meta?.result_count === 0 ? [] : result?.data
}

export async function discover(env = {}, now = new Date(), request = fetch) {
  const errors = []
  async function get(url, options) {
    const response = await request(url, {...options, redirect:'error', signal:AbortSignal.timeout(12_000)})
    if (!response.ok) {
      await response.body?.cancel()
      throw new Error('HTTP ' + response.status)
    }
    return response.json()
  }
  async function read(name, load) {
    try {
      const rows = await load()
      if (Array.isArray(rows)) return rows
    } catch (error) {
      // Never log API payloads, secrets or exceptions from the request implementation.
      if (/^HTTP \d{3}$/.test(error?.message)) name += ' ' + error.message
    }
    errors.push(name)
    return []
  }
  const hn = new URLSearchParams({
    tags:'story', numericFilters:'points>=100,created_at_i>=' + Math.floor((now - 2 * DAY) / 1000), hitsPerPage:'200'
  })
  const [text, vision, today, prior, hits, posts, threads] = await Promise.all([
    read('HF text models', () => get(modelsURL('text-generation'))),
    read('HF multimodal models', () => get(modelsURL('image-text-to-text'))),
    read('HF papers', () => get(HF + '/api/daily_papers')),
    read('HF prior papers', () => get(HF + '/api/daily_papers?date=' + day(now - DAY))),
    read('Hacker News', async () => (await get('https://hn.algolia.com/api/v1/search_by_date?' + hn))?.hits),
    env.X_BEARER_TOKEN ? read('X', () => xPosts(get, env.X_BEARER_TOKEN, now)) : [],
    env.REDDIT_CLIENT_ID || env.REDDIT_CLIENT_SECRET || env.REDDIT_USER_AGENT
      ? read('Reddit', () => reddit(get, env)) : []
  ])

  const items = new Map()
  const byURL = new Map()
  function add(item) {
    if (!item || items.get(item.id)?.score >= item.score) return
    items.set(item.id, item)
    for (const source of item.sources) byURL.set(source.url, item)
  }
  for (const row of [...text, ...vision]) add(model(row, now))
  for (const row of [...today, ...prior]) add(paper(row, now))

  // Keep just the strongest discussion on each platform per primary document.
  function boost(item, label, url, score, signal) {
    if (!item || item.sources.some(s => s.label === label)) return
    item.score += score
    item.sources.push({label, url})
    item.signal = [item.signal, signal].filter(Boolean).join(' · ')
  }
  for (const h of hits.sort((a,b) => number(b?.points) - number(a?.points))) {
    const date = recent(h?.created_at_i, now, 2)
    const url = canonical(h?.url)
    const points = number(h?.points)
    if (!date || !url || !/^\d+$/.test(h?.objectID) || points < 100) continue
    if (!byURL.has(url)) add(discussion(h, url, date, points))
    boost(byURL.get(url), 'Hacker News', 'https://news.ycombinator.com/item?id=' + h.objectID, points / 150, points + ' HN points')
  }
  const likes = post => number(post?.public_metrics?.like_count)
  for (const post of posts.sort((a,b) => likes(b) - likes(a))) {
    if (!recent(post?.created_at, now, 2) || !/^\d+$/.test(post?.id) || likes(post) < 200 || !Array.isArray(post.entities?.urls)) continue
    for (const link of post.entities.urls) {
      boost(byURL.get(canonical(link?.expanded_url)), 'X', 'https://x.com/i/status/' + post.id, likes(post) / 200, likes(post) + ' X likes')
    }
  }
  // Reddit is used only for transient ranking. No user or post data is retained.
  const boosted = new Set()
  for (const thread of threads) {
    const t = thread?.data
    const item = byURL.get(canonical(t?.url))
    if (!item || boosted.has(item) || !recent(t.created_utc, now, 2) || t.over_18 || t.removed_by_category || number(t.score) < 150) continue
    item.score += 1
    boosted.add(item)
  }
  // Normalize per source before applying a four-day popularity half-life.
  const candidates = [...items.values()].filter(c => c.score >= 1 && c.category !== 'people')
  const leads = [...items.values()].filter(c => c.category === 'people').slice(0,3)
  const confirmed = await Promise.allSettled(leads.map(c => announcement(c, now, request)))
  for (const result of confirmed) {
    if (result.status === 'rejected') errors.push('Publisher announcement')
    else if (result.value) candidates.push(result.value)
  }
  for (const c of candidates) {
    c.score = Math.round(100 * Math.log2(1 + c.score) * 2 ** ((Date.parse(c.date) - now) / (4 * DAY)))
  }
  candidates.sort((a,b) => b.score - a.score || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  const selected = candidates.slice(0,24)
  const models = selected.filter(c => c.id.startsWith('hf-')).slice(0,4)
  const cards = await Promise.allSettled(models.map(c => enrichModel(c, request)))
  if (cards.some(r => r.status === 'rejected')) errors.push('HF model card')
  return {candidates:selected, errors}
}
