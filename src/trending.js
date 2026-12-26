// The bundled edition stays readable offline. Only this page requests the live feed.
const openingBriefs = JSON.parse($('#atlas-trending').textContent)
const trendTopics = {
  models: ['box','模型发布','Releases'],
  algorithms: ['diagram','算法','Algorithms'],
  architecture: ['layers','模型架构','Architecture'],
  people: ['people','人物与团队','People & teams'],
  tools: ['chip','工程工具','Tools']
}
const trendName = category => bilingual(...trendTopics[category].slice(1))
const trendDate = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString(
  bilingual('zh-CN','en-US'), {year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const trendText = v => typeof v === 'string' && v.trim() && v.length <= 800
const isBrief = item => item && typeof item.id==='string' && (!item.signal || trendText(item.signal)) && /^[a-z0-9-]{1,160}$/.test(item.id) &&
  Object.hasOwn(trendTopics,item.category) &&
  /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(Date.parse(item.date)) &&
  [item.en,item.zh].every(t => t && [t.title,t.summary,t.why].every(trendText)) &&
  Array.isArray(item.sources) && item.sources.length > 0 && item.sources.length <= 8 &&
  item.sources.every(s => s && trendText(s.label) && /^https:\/\/[a-z0-9.-]+\//i.test(s.url))

let liveBriefs = [], lastTrendCheck = null, lastTrendFetch = 0, trendPending
let trendLimit = 9
function trendingPage(id){
  trendLimit = 9
  renderTrending(id)
  if(!/^https?:$/.test(location.protocol) || typeof fetch !== 'function')return
  if(trendPending || Date.now()-lastTrendFetch < 300000)return
  trendPending = fetch('/api/trending',{credentials:'omit',signal:AbortSignal.timeout(10000)})
    .then(res => {
      // Static hosts can return their index page or a 404 for this optional endpoint.
      if(res.status===404 || (res.ok && res.headers.get('content-type')?.includes('text/html')))return null
      if(!res.ok || !res.headers.get('content-type')?.includes('application/json'))throw Error()
      return res.json()
    })
    .then(feed => {
      if(feed===null){lastTrendFetch=Date.now();return}
      if(!Array.isArray(feed.issues) || !feed.issues.every(i => Array.isArray(i.stories) && i.stories.every(isBrief)))throw Error()
      liveBriefs = feed.issues.flatMap(issue => issue.stories)
      lastTrendCheck = Number.isFinite(Date.parse(feed.checkedAt)) ? new Date(feed.checkedAt).toISOString().slice(0,10) : null
      lastTrendFetch = Date.now()
      if(current().name==='trending')renderTrending(current().id)
    })
    .catch(() => {
      const status=$('#trendFreshness')
      if(status)status.textContent=bilingual('暂时无法刷新 · ','Refresh unavailable · ')+status.textContent
    })
    .finally(() => {trendPending=null})
}

// A perspective drawing of two intertwined signals. No chart values are implied.
function trendCover(){
  const lines = [], points = []
  for(let i=0;i<36;i++){
    const t=i/35, bend=100*Math.sin(t*Math.PI)
    const d='M-50 '+(255+t*66)+' C 138 '+(260+t*88)+' 170 '+(10+t*245)+' 305 '+(154+t*68-bend)+' S 480 '+(373-260*t)+' 715 '+(34-115*t)
    lines.push(`<path d="${d}" opacity="${(.28+.68*t).toFixed(2)}"/>`)
    if(i%7===0)points.push(`<circle cx="305" cy="${154+t*68-bend}" r="3"/>`)
  }
  return `<svg class="trend-cover" viewBox="0 0 650 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="wave" x1="0" y1="0.5" x2="1" y2="0.7"><stop stop-color="#2268ff"/><stop offset=".44" stop-color="#54dafa"/><stop offset=".7" stop-color="#4583ff"/><stop offset="1" stop-color="#c3a1ff"/></linearGradient>
    <pattern id="waveGrid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#94bfff" opacity=".36"/></pattern>
    <radialGradient id="waveNode"><stop stop-color="white"/><stop offset=".12" stop-color="#42edff"/><stop offset="1" stop-color="#008cff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#waveGrid)"/>
  <g stroke="url(#wave)" stroke-width="1.4" fill="none">${lines.join('')}</g>
  <g fill="#dbfaff">${points.join('')}</g>
  ${[[305,154],[305,222],[305,Math.round(154+.4*68-100*Math.sin(.4*Math.PI))]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="30" fill="url(#waveNode)"/><circle cx="${x}" cy="${y}" r="4" fill="white"/>`).join('')}
  </svg>`
}

function trendArticle(item,lead){
  const {title,summary,why}=item[locale]
  const related = /^#(arch|model)\/[a-z0-9-]+$/.test(item.related) ?
    `<a class="trend-more" href="${item.related}">${item.related.startsWith('#arch/')?bilingual('拆解架构','Explore design'):bilingual('查看模型','Model card')} ${ic('next',15)}</a>` : ''
  const links = item.sources.map(s =>
    `<a href="${safe(s.url)}" target="_blank" rel="noopener noreferrer">${safe(s.label)} ${ic('arrowout',13)}</a>`).join('')
  const link = '#trending/'+item.id
  return `<article class="brief ${lead?'brief-lead':''}" data-topic="${item.category}">
    ${lead?trendCover():''}
    <div class="brief-body">
      <div class="brief-meta">
        <span>${ic(trendTopics[item.category][0],16)}${trendName(item.category)}</span>
        <time datetime="${item.date}">${trendDate(item.date)}</time>
        ${item.signal?`<span class="brief-signal">${ic('trend',14)}${safe(bilingual(item.signal.replaceAll(' likes',' 个赞').replace(' upvotes',' 票').replace('HN points','HN 积分'),item.signal))}</span>`:''}
      </div>
      <h2><a href="${link}">${safe(title)}</a></h2>
      <p>${safe(summary)}</p>
      <p class="brief-why"><strong>${bilingual('为什么重要','Why it matters')}</strong> ${safe(why)}</p>
      <div class="brief-links">${links}${related}</div>
    </div>
  </article>`
}

function renderTrending(id){
  const stories = [...new Map([...liveBriefs,...openingBriefs].map(item=>[item.id,item])).values()]
  const active = Object.hasOwn(trendTopics,id) ? id : ''
  const selected = stories.find(s=>s.id===id)
  const items = selected ? [selected] : stories.filter(s=>!active||s.category===active)
  const labels = [['',bilingual('全部','All')],...Object.keys(trendTopics).map(t=>[t,trendName(t)])]
  const tabs = labels.map(([key,label]) => {
    const count=key?stories.filter(s=>s.category===key).length:stories.length
    return `<a href="#trending${key?'/'+key:''}" ${active===key&&!selected?'aria-current="page"':''}>${label}<span>${count}</span></a>`
  }).join('')
  const freshness = lastTrendCheck ?
    bilingual('最近检查于 ','Last checked ')+trendDate(lastTrendCheck) :
    bilingual('收录至 ','Through ')+trendDate(stories[0].date)
  if(selected)document.title=selected[locale].title+' · OpenAtlas'
  closeTerm()
  main.innerHTML=`<section class="trending">
    <div class="trend-head">
      <div><h1>${bilingual('热门动态','Trending')}</h1>
        <p>${bilingual('开源语言模型社区精选','Open language models, research and community news')} <span class="trend-dot">·</span> <span id="trendFreshness">${freshness}</span></p>
      </div>
      <div class="trend-sub">
        <a href="https://bamboo-ai.study/me#email-preferences" target="_blank" rel="noopener noreferrer" aria-describedby="subscription-tip">${ic('mail',18)}${bilingual('用 Bamboo AI 订阅','Subscribe with Bamboo AI')}${ic('arrowout',15)}</a>
        <p id="subscription-tip">${bilingual('开启 OpenAtlas Trending，重大更新日仅一封。','Enable OpenAtlas Trending for one email on news days.')}</p>
      </div>
    </div>
    ${selected?`<a class="trend-back" href="#trending">${ic('prev',15)}${bilingual('全部动态','All stories')}</a>`:
      `<div class="trend-tabs" role="navigation" aria-label="${bilingual('动态分类','Filter stories')}">${tabs}</div>`}
    <div class="briefs">${items.slice(0,trendLimit).map((s,i)=>trendArticle(s,i===0)).join('')}</div>
    ${items.length>trendLimit?`<button class="btn trend-load" data-action="moreStories">${bilingual('更早的动态','Older stories')}${ic('down',16)}</button>`:''}
    <p class="trend-note">${bilingual('日期标明原始动态的时间。自动摘要由 AI 辅助整理，技术细节以原文为准。','Dates refer to the source material. Automated briefs use AI. Follow the links for the original claims and methods.')}</p>
  </section>`
  annotateTerms()
  const tab=$('.trend-tabs [aria-current]')
  if(tab)tab.parentElement.scrollLeft=Math.max(0,tab.offsetLeft-18)
}
main.addEventListener('click',event=>{
  if(!event.target.closest('[data-action="moreStories"]'))return
  const count=trendLimit
  trendLimit+=8
  renderTrending(current().id)
  $$('.brief h2 a')[count]?.focus({preventScroll:true})
})
