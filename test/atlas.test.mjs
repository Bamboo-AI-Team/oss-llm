
import {parseHTML} from 'linkedom'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const html=readFileSync('dist/index.html','utf8')
const {document,window}=parseHTML(html)
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const data=JSON.parse($('#atlas-data').textContent)
const location={hash:''}, localStorage=new Map()
$('#panel').showModal=function(){this.open=true}
$('#panel').close=function(){this.open=false}
const env={document, window:{navigator:{languages:["zh-CN"]},addEventListener(){},scrollTo(){},innerWidth:1440},performance,scrollY:0, location,history:{},localStorage:{getItem:k=>localStorage.get(k),setItem:(k,v)=>localStorage.set(k,v)},setTimeout(fn,time){env.delay=time;env.timer=fn;return fn},clearTimeout(id){if(id===env.timer)env.timer=null},console}
Object.defineProperty(document,'compatMode',{value:'CSS1Compat'})
const context=vm.createContext(env)
const run=t=>vm.runInContext(t,context)
run(all('script[data-library]')[0].textContent)
run(all('script').at(-1).textContent)
const v=$('#viewer')
v.showModal=function(){this.open=true}
v.close=function(){this.open=false;v.dispatchEvent(new window.Event('close'))}

const route=hash=>{location.hash=hash;run('route()')}
const click=selector=>{let el=$(selector);assert(el,selector);if(el.click)el.click();else el.dispatchEvent(new window.Event('click',{bubbles:true}))}
const check=()=>{assert(!/undefined|NaN|\[object Object\]/.test($('#main').textContent),location.hash);for(const a of all('a[href]')){let link=a.getAttribute('href');assert(/^(https:\/\/|#)/.test(link),link);if(link.startsWith('#model/'))assert(data.models.some(m=>link==='#model/'+m.id),link);if(link.startsWith('#arch/'))assert(data.arch.some(m=>link==='#arch/'+m.id),link)}}
check()
assert.equal(all('.card').length,data.models.length)
console.log('home',all('.card').slice(0,3).map(c=>c.textContent.trim()))
for(let i=0;i<3;i++){click('[data-slide="'+i+'"]');check();assert.equal(all('.hero h1')[i].textContent,data.highlights[i].title)}
click('[data-action="theme"]');assert.equal(document.documentElement.dataset.theme,'dark')
click('[data-layout="list"]');assert.equal(all('tbody tr').length,data.models.length)
click('[data-layout="grid"]')
click('[data-action="filter"]')
const companies=[...new Set(data.models.map(m=>m.org))]
const companyButtons=()=>all('[data-filter="company"]').filter(b=>b.dataset.value)
assert.deepEqual(companyButtons().map(b=>b.dataset.value).sort(),companies.slice().sort())
for(const company of companies){
 const button=companyButtons().find(b=>b.dataset.value===company)
 assert(button.querySelector('[aria-hidden="true"] svg'))
 assert.equal(button.lastElementChild.textContent,company)
 button.click()
 assert.equal($('[data-filter="company"][aria-pressed="true"]').dataset.value,company)
 assert.deepEqual(all('.card .cover').map(a=>a.getAttribute('href')).sort(),
   data.models.filter(m=>m.org===company).map(m=>'#model/'+m.id).sort())
 assert($('#chips [data-remove="company"] .company-mark svg'))
}
click('[data-filter="company"][data-value="Google"]')
click('[data-filter="country"][data-value="CN"]')
assert($('#results .empty'))
click('[data-action="close"]')
click('[data-remove="company"]')
assert.equal(all('.card').length,data.models.filter(m=>m.country==='CN').length)
click('[data-action="filter"]')
click('[data-filter="country"][data-value="US"]');assert.equal(all('.card').length,data.models.filter(m=>m.country==='US').length)
click('[data-filter="type"][data-value="Dense"]');assert.equal(all('.card').length,data.models.filter(m=>m.country==='US'&&m.type==='Dense').length)
click('[data-action="clearFilters"]');click('[data-action="close"]')
const search=$('.search input')
for(const [q,n] of [['not-a-model-xx',0],['',data.models.length]]){
 search.value=q;search.dispatchEvent(new window.Event('input',{bubbles:true}));assert.equal(all('.card').length,n,q)
}
click('.bookmark');assert.equal($('.bookmark').getAttribute('aria-pressed'),'true')
for(let m of data.models.slice(0,4))click('[data-compare="'+m.id+'"]')
assert.equal(all('.tray [data-compare]').length,4)
route('#compare');check();assert.equal(all('thead th').length,5)
click('[data-action="clearCompare"]');assert($('#pick'))
route('#rank');check();assert.equal(all('tbody tr').length,data.aa.models.length)
click('[data-scope="closed"]');assert.equal(all('tbody tr').length,data.aa.models.filter(m=>!m.open).length)
click('[data-scope="open"]');assert.equal(all('tbody tr').length,data.aa.models.filter(m=>m.open).length)
for(const m of data.models) {
 route('#model/'+m.id);check();assert($('.profile h1').textContent===m.name)
 assert.equal(all('.meter').length,m.bench.length)
 assert.equal(all('.spec').length,2)
 assert(!$('#calcResult').textContent.includes('NaN'))
}
route('#model/qwen4-35b')
console.log($('#calcResult').textContent)
assert($('#calcResult').textContent.includes('53.1 GiB'))
for(const a of data.arch){route('#arch/'+a.id);check();assert.equal(all('.process').length,3)
 for(let n=0;n<3;n++){click('[data-step="'+n+'"]');assert(v.open);assert(v.querySelector('.katex'));assert.equal($('#viewTitle').textContent,a.steps[n].label);click('[data-tool=in]');assert.equal(run('scale'),1.5);click('[data-tool=close]')}
}
route('#log');check()
route('#home');check();assert.equal(all('.card').length,data.models.length)
console.log('All interface tests passed.')

route('#rank')
const changeRange=(selector,val)=>{const el=$(selector);el.value=val;el.dispatchEvent(new window.Event('input',{bubbles:true}))}
changeRange('#budget','0');assert($('#budgetOut .rankname'))
changeRange('#budget',$('#budget').getAttribute('max'));assert.equal(all('#budgetOut .rankname').length,2)
for(const id of ['kda','dsa','gdn','swa','gqa','moe','qsa']){route('#arch/'+id);const el=$('#contextDial');changeRange('#contextDial',el.getAttribute('max'));check();assert($('#dialOut').textContent.length>60)}
route('#model/kimi-k31-pro')
for (const input of ['#cap','#bits']){const el=$(input);el.querySelectorAll('option').forEach(option=>option.removeAttribute('selected'));el.querySelectorAll('option')[1].setAttribute('selected','');el.dispatchEvent(new window.Event('change',{bubbles:true}))}
check()
assert($('#calcResult').textContent.includes('41,723.3'));console.log('Additional budget, complexity and memory tests passed')

route('#home')
assert.equal($('.credit a').getAttribute('href'),'https://zhuyue.io/')
const dates=all('.card time').map(t=>t.textContent)
assert.deepEqual(dates,[...dates].sort().reverse())
click('[data-slide="0"]')
click('[data-dir="1"]');assert.equal(run('slide'),1);click('[data-dir="-1"]');assert.equal(run('slide'),0)
click('[data-dir="-1"]');assert.equal(run('slide'),data.highlights.length-1)
click('.hero [data-view="hero"]')
assert.equal(run('frames.length'),data.highlights.length)
assert.equal(run('frameNo'),data.highlights.length-1);env.timer()
assert.equal(run('frameNo'),0)
click('[data-tool=play]');assert.equal(env.timer,null)
click('[data-tool=play]');assert.equal(typeof env.timer,'function')
const zone=$('.stage')
zone.setPointerCapture=()=>{}
zone.getBoundingClientRect=()=>({width:390,height:400,left:0,top:0})
for(const el of [zone,$('.canvas')])for(const k of ['clientWidth','offsetWidth','clientHeight','offsetHeight'])Object.defineProperty(el,k,{value:390})
run("pose(1,0,0)")
function tapEvent(type,id,x,y){
 const e=new window.Event(type,{bubbles:true})
 Object.assign(e,{pointerId:id,clientX:x,clientY:y,button:0})
 zone.dispatchEvent(e)
}
tapEvent('pointerdown',1,130,200)
tapEvent('pointerdown',2,230,200)
tapEvent('pointermove',2,330,200)
assert.equal(run('scale'),2);assert.equal(run('playing'),false)
tapEvent('pointerup',2,330,200)
tapEvent('pointermove',1,105,200)
assert.equal(run('tx'),40)
tapEvent('pointerup',1,105,200)
click('[data-tool=reset]');assert.equal(run('scale'),1)
click('[data-tool=close]')
for(const m of data.models){
 route('#model/'+m.id)
 for(const sel of ['.pipeline','.composition','.profile .logo','.meter']){
  if(!$(sel))continue
  click(sel);assert(v.open);assert($('.canvas').innerHTML.length>0)
  click('[data-tool=close]')
 }
}
route('#rank')
for(const sel of ['.rankbar','.taskrow','.rankscore']){
 click(sel);assert(v.open);click('[data-tool=close]')
}
console.log('Pinch, pan, zoom, carousel wrap, sorting, publisher, charts and all model players passed')


// Each current checkpoint has an order and matching mechanism links.
for(const m of data.models){
  route('#model/'+m.id)
  const cells=all('[data-level]')
  if(!m.stack){assert(!cells.length);continue}
  assert.equal(cells.length,parseInt(m.layers,10))
  for(const id of m.arch)assert($('.profile .tags a[href="#arch/'+id+'"]'),m.id+' '+id)
  for(const i of new Set([...m.stack.order])){
    click('[data-level="'+m.stack.order.indexOf(i)+'"]')
    assert($('#layer-title').textContent.includes(m.stack.kinds[+i][0]))
    if(m.stack.kinds[+i][1]){
      click('[data-demo]')
      assert(v.open)
      click('[data-tool=close]')
    }
  }
}
route('#model/kimi-k31-pro')
assert.equal(all('.stack-grid button').length,93)
assert.equal(all('.stack-legend a').length,2)
assert.equal($('.profile .tags a[href="#arch/kda"]').textContent,'KDA')
for(const n of [4,8,92,93]){
  click('[data-level="'+(n-1)+'"]')
  assert($('#layer-title').textContent.includes('Gated DSA'))
}
click('[data-jump="1"]')
assert($('#layer-title').textContent.includes('第 1 层 · KDA'))
route('#evolution/map');check()
const spots=()=>all('.at-scene .at-dot')
const numVisible=()=>all('.at-list button').length
const use=(op,id)=>click('[data-at="'+op+'"][data-id="'+id+'"]')
assert.equal(spots().length,data.models.filter(m=>m.total!=null).length)
assert.equal(numVisible(),data.models.length)
for(const k of ['active','total']){
  for(const c of Object.keys(run('atlasCenters'))){
    const points=run(`countryPack(models.filter(m=>m.country==='${c}'),'${k}',47)`)
    for(const p of points)for(const q of points){
      if(p===q)continue
      assert(Math.hypot(p.x-q.x,p.y-q.y)>p.r+q.r)
      assert(Math.abs((p.r/q.r)**2-p.m[k]/q.m[k])<1e-7)
    }
  }
}
changeRange('#at-range',$('#at-range').getAttribute('min'))
assert.equal(numVisible(),data.models.filter(m=>m.date===run('evolutionDays[0]')).length)
click('[data-at=play]');assert(run('evo.timer!=null'))
env.timer()
assert.equal(run('isoDay(evo.day)'),run('evolutionDays[1]'))
click('[data-at=play]');assert(run('evo.timer==null'))
click('[data-at=latest]')
use('region','CN')
assert.equal(numVisible(),data.models.filter(m=>m.country==='CN').length)
use('region','')
use('radius','active')
assert.equal(spots().length,data.models.filter(m=>m.active!=null).length)
click('[data-at=expand]');assert.equal(run('frames.length'),new Set(data.models.map(m=>m.date)).size)
click('[data-tool=close]')
route('#evolution/size');check()
use('radius','total')
use('pick','kimi-k31-pro');assert($('#at-focus').textContent.includes('Kimi K3.1 Pro'))
route('#evolution/bars');check()
for(const key of ['context','total','active','layers']){
  use('metric',key)
  assert.equal(all('.at-bar').length,data.models.length)
  assert.equal(all('.at-bar .na').length,data.models.filter(m=>!Number.isFinite(m[key])||(key==='layers'&&['子层','模块'].includes(m.stack?.unit))).length)
  assert.equal($('.at-bar i b').style.width,'100%')
}
route('#evolution/links');check()
for(const code of ['kda','dsa'])use('tag',code)
assert.equal(all('.at-matrix tbody tr').length,data.models.filter(m=>m.arch.includes('kda')&&m.arch.includes('dsa')).length)
use('pick','kimi-k31-pro')
assert($('.at-simhead a').textContent.includes('Kimi K3.1 Pro'))
click('[data-at=clear-tags]');use('tag','msa')
assert.equal(all('.at-matrix tbody tr').length,data.models.filter(m=>m.arch.includes('msa')).length)
route('#home')
for(const m of data.models.slice(0,3))click('[data-compare="'+m.id+'"]')
route('#compare')
assert.equal(all('.at-short .at-bars').length,4)
assert.equal(all('.at-short .at-bar').length,12)
console.log('Verified maps, dates, comparisons, architecture matrix and layer diagrams')

assert.equal(run('preferredLanguage(null,{languages:["zh-Hant","en"]})'),'zh')
assert.equal(run('preferredLanguage(null,{language:"en-US"})'),'en')
assert.equal(run('preferredLanguage(null,{languages:["de","zh-SG"]})'),'zh')
assert.equal(run('preferredLanguage(null,{languages:["fr"]})'),'en')
assert.equal(run('preferredLanguage("zh",{language:"en"})'),'zh')
function checkEnglish(node=$('#main')){
 const residual=(node.textContent+' '+[...node.querySelectorAll('[aria-label],[title],[placeholder]')].map(el=>['aria-label','title','placeholder'].map(k=>el.getAttribute(k)).join(' ')).join(' ')).match(/.{0,10}[\p{Script=Han}].{0,15}|undefined|NaN|\[object Object\]/gu)
 assert(!residual,location.hash+' '+residual?.slice(0,5))
}
click('[data-lang=en]')
assert.equal(document.documentElement.getAttribute('lang'),'en')
assert.equal(JSON.parse(localStorage.get('oa.language')),'en')
assert.equal(all('.at-short .at-bar').length,12)
checkEnglish()
for(const path of ['home','evolution/map','evolution/size','evolution/bars','evolution/links','rank','log','trending',...data.arch.map(a=>'arch/'+a.id)]){
 route('#'+path);check();checkEnglish()
}
route('#home');click('[data-action=filter]');checkEnglish($('#panel'));click('[data-action=close]')
route('#evolution/map')
changeRange('#at-range',$('#at-range').getAttribute('min'))
const day=run('evo.day')
for(const lang of ['zh','en']){
 click('[data-lang='+lang+']')
 assert.equal(day,run('evo.day'));assert.equal(location.hash,'#evolution/map')
}
let totalFrames=0
for(const m of data.models){
 route('#model/'+m.id)
 checkEnglish()
 assert.equal(all('.costlane').length,2)
 assert.equal($('#kind'),null)
 const train=$('.costlane.train').textContent
 const infer=$('.costlane.infer').textContent
 const opts=all('#bits option')
 opts.forEach(o=>o.removeAttribute('selected'))
 opts[0].setAttribute('selected','')
 $('#bits').dispatchEvent(new window.Event('change',{bubbles:true}))
 assert.equal($('.costlane.train').textContent,train)
 assert.notEqual($('.costlane.infer').textContent,infer)
 click('.pipeline')
 assert(run('frames.length')>=4)
 for(let i=0;i<run('frames.length');i++){
   click('[data-chapter="'+i+'"]')
   checkEnglish(v)
   assert.equal(all('.bp-strip i').length,m.stack.order.length)
   assert.equal(all('.bp-node').length,3)
   totalFrames++
 }
 click('[data-tool=close]')
}
route('#model/kimi-k31-pro')
click('[data-level="92"]')
click('[data-lang=zh]')
assert.equal($('[data-level][aria-pressed=true]').dataset.level,'92')
click('.walk-layer')
assert($('#viewTitle').textContent.includes('Gated DSA'))
assert($('.blueprint').textContent.includes('2,048'))
assert.equal(all('.bp-strip i.hit').length,24)
click('[data-tool=close]')
assert.equal(JSON.parse(localStorage.get('oa.language')),'zh')
assert.deepEqual(JSON.parse($('#atlas-data').textContent),data)
console.log('Verified locale persistence, selected layer, inference and training, English content and',totalFrames,'model chapters')


route('#home')
click('[data-slide="0"]')
assert.equal(env.delay,3000)
for(let i=1;i<=data.highlights.length;i++){
  env.timer()
  assert.equal(run('slide'),i%data.highlights.length)
  assert.equal(env.delay,3000)
}
click('#posterAuto')
assert.equal(run('posterTimer'),null)
click('[data-dir="1"]')
assert.equal(run('posterTimer'),null)
click('#posterAuto')
assert.equal(env.delay,3000)
click('.hero [data-view=hero]')
assert.equal(run('posterTimer'),null)
assert.equal(run('frames[0].duration'),3000)
click('[data-tool=close]')
assert.equal(env.delay,3000)
route('#model/deepseek-v41-flash')
assert.equal(run('posterTimer'),null)
assert($('.infer.costlane').textContent.includes('710.6 GiB'))
click('.pipeline')
assert.equal(run("frames.find(f=>f.tab==='CSA2').positions.join(',')"),'2,8,14,20')
assert.equal(run("frames.find(f=>f.tab==='Engram').positions.join(',')"),'1,14')
click('[data-tool=close]')
console.log('Three-second poster loop, pause, resume, expanded posters and DeepSeek memory paths passed')

route('#model/kimi-k31-pro')
assert.match($('.costlane.train small').textContent,/估算假设.*AdamW/)
assert.match($('.optimizer-note').textContent,/Muon/)
assert.equal($('.optimizer-note a').getAttribute('href'),'https://arxiv.org/pdf/2607.24653#page=10')

run("updates.push({kind:'dev',title:'Developer note'},{title:'Unclassified note'})")
route('#log')
assert.equal(all('.logdate').length,data.history.filter(item=>item.kind==='content').length)
assert.doesNotMatch($('#main').textContent,/Developer note|Unclassified note|海报轮播|双语视图/)
run('updates.splice(-2)')

const briefs=JSON.parse($('#atlas-trending').textContent)
assert(briefs.every(item=>run('isBrief('+JSON.stringify(item)+')')))
route('#trending')
assert.equal($('.trend-sub a').getAttribute('href'),'https://bamboo-ai.study/me#email-preferences')
assert.equal(all('.brief').length,9)
click('.trend-load')
assert.equal(all('.brief').length,briefs.length)
for(const item of briefs){
  route('#trending/'+item.id);check()
  assert.equal(all('.brief').length,1)
  assert.equal($('.brief h2').textContent,item.zh.title)
  assert.equal(all('.brief-links [target=_blank]').length,item.sources.length)
}
for(const topic of new Set(briefs.map(b=>b.category))){
  route('#trending/'+topic)
  assert.equal(all('.brief').length,briefs.filter(b=>b.category===topic).length)
  assert(all('.brief').every(b=>b.dataset.topic===topic))
}
const live={...briefs[0],id:'live-update',signal:'120 likes'}
env.AbortSignal=AbortSignal
env.location.protocol='https:'
env.fetch=async path=>{
  assert.equal(path,'/api/trending')
  return Response.json({issues:[{stories:[live]}],checkedAt:'2026-12-21T15:00:00Z'})
}
route('#trending/live-update')
route('#log')
await run('trendPending')
assert($('.logdate'))
route('#trending/live-update')
assert.equal(all('.brief').length,1)
assert.equal($('.brief h2 a').getAttribute('href'),'#trending/live-update')
assert.match($('#trendFreshness').textContent,/21/)
run('lastTrendFetch=0')
env.fetch=async()=>Response.json({issues:[{stories:[{...live,id:'not-safe',sources:[{label:'Unsafe',url:'javascript:alert(1)'}]}]}]})
route('#trending')
await run('trendPending')
assert.match($('#trendFreshness').textContent,/无法刷新/)
assert.equal($('.brief h2 a').getAttribute('href'),'#trending/live-update')
delete env.location.protocol
console.log('Trending filters, source links, deep links, stale requests, quiet fallback and content-only updates passed')

const supplied=JSON.parse($('#atlas-terms').textContent).cards
const testCards=[
  {en:'Kimi Delta Attention',zh:'Kimi Delta 注意力',aliases:['KDA'],topicSlug:'kimi-delta-attention',descriptionEn:'Example KDA definition',descriptionZh:'KDA 释义示例'},
  {en:'DeepSeek Sparse Attention',zh:'DeepSeek 稀疏注意力',aliases:['DSA'],topicSlug:'attention-variants',descriptionEn:'Example DSA definition',descriptionZh:'DSA 释义示例'}
]
if(!supplied.length)run('installTerms('+JSON.stringify({cards:testCards})+')')
for(const lang of ['zh','en']){
  route('#model/kimi-k31-pro')
  click('[data-lang='+lang+']')
  for(const sample of testCards){
    const key=sample.aliases[0].toLowerCase()
    const card=supplied.length?supplied.find(c=>c.aliases.includes(sample.aliases[0])):sample
    const selector='[data-term="'+key+'"]'
    const tag='.profile a.tag'+selector
    click(tag)
    assert(!$('#term-card').hidden)
    assert.equal($('#term-title').textContent,card[lang])
    assert.equal($('.term-links a').getAttribute('href'),'https://bamboo-ai.study/d/ai/topic/'+sample.topicSlug+'?lang='+lang)
    assert.equal($('.term-links a:last-child').getAttribute('href'),'#arch/'+key)
    assert($('.term-copy').textContent.includes(card[lang==='zh'?'descriptionZh':'descriptionEn'].split(/[$`]/)[0]))
    click('[data-term-close]')
    assert($('#term-card').hidden)
    assert.equal($(tag).getAttribute('aria-expanded'),'false')
    route('#arch/'+key)
    click('h2 .term-ref'+selector)
    assert.equal(all('.term-links a').length,1)
    route('#model/kimi-k31-pro')
    assert($('#term-card').hidden)
  }
}
if(supplied.some(c=>c.aliases.includes('Muon'))){
  route('#model/kimi-k31-pro')
  for(const [key,slug] of [['muon','muon-optimizer'],['adamw','adam-optimizer']]){
    click('.train.advice [data-term='+key+']')
    assert.equal($('.term-links a').getAttribute('href'),'https://bamboo-ai.study/d/ai/topic/'+slug+'?lang=en')
    click('[data-term-close]')
  }
  route('#model/hydra-1-flash')
  assert(!$('#main [data-term=perplexity]'))
}
route('#home')
assert($('.card a.tag[data-term]'))
click('[data-layout=list]')
assert($('tr a.tag[data-term]'))
click('[data-layout=grid]')
click('.card a.tag[data-term]')
assert.equal(run('posterTimer'),null)
click('[data-term-close]')
assert.equal(env.delay,3000)
run("installTerms({cards:[{...termMap.get('kda'),aliases:['KDA'],descriptionEn:'A <b>literal</b> example'}]})")
route('#model/kimi-k31-pro')
assert(!$('.profile [data-term=dsa]'))
click('.profile [data-term=kda]')
assert(!$('.term-copy b'))
assert.match($('.term-copy').textContent,/<b>literal/)
assert(!run("termPattern.test('xKDA1')"))
console.log('Verified bilingual technical terms, original topic links, architecture navigation and poster pause')

click('[data-lang=zh]')
// A measured zero is a valid price. Missing values belong at the end of
// ascending sorts and outside the budget slider, even for a high scorer.
run("aa.models.push({...aa.models[0],name:'Unknown price',score:100,first:null,minutes:null,cost:null},{...aa.models[0],name:'Measured zero',score:99,first:0,minutes:0,cost:0})")
run("rankScope='all'")
route('#rank')
changeRange('#budget','0')
assert.match($('#budgetOut').textContent,/Measured zero/)
assert.doesNotMatch($('#budgetOut').textContent,/Unknown price/)
for(const field of ['cost','minutes','first']){
  run("sortRank='"+field+"';ranks()")
  const rows=all('.ranking tbody tr')
  assert.match(rows[0].textContent,/Measured zero/)
  assert.match(rows.at(-1).textContent,/Unknown price/)
  assert.deepEqual([...rows.at(-1).querySelectorAll('td')].slice(4,7).map(el=>el.textContent),['—','—','—'])
}
run("aa.models.splice(-2);sortRank='score'")
route('#model/ling-3-3-flash')
assert.doesNotMatch($('#main').textContent,/null|undefined|NaN/)
const chapter=(id,tab)=>run(`modelFrames(getM('${id}')).find(f=>f.tab==='${tab}')`)
const group=chapter('ling-3-3-flash','Ling CSA')
assert.equal(group.positions.map(i=>i+1).join(','),'8,16,24,32,40,48,56,64,72')
assert.match(group.html,/Top 512/)
const loop=chapter('glm54','Loop')
assert.equal(loop.positions[0],26)
assert.equal(loop.positions.at(-1),53)
assert.equal(loop.positions.length,28)
assert.match(loop.html,/106/)
const draft=chapter('hy41-flash','DFly2.1')
assert.equal(draft.positions.map(i=>i+1).join(','),'26,30,34,38,42')
assert.equal(draft.guide,'dfly')
assert.equal(run("getM('hy41-flash').stack.order.length"),42)
const recurrent=chapter('dory2-4b','ELR')
assert.equal(recurrent.positions[0],14)
assert.equal(recurrent.positions.at(-1),37)
assert.equal(recurrent.positions.length,24)
assert.equal(run("getM('dory2-4b').stack.order.slice(14,38).split('2').length-1"),3)
for(const id of ['ling-csa','dfly','loop','elr']){
  route('#arch/'+id)
  assert.equal(new Set(all('.diagram svg.process').map(el=>el.outerHTML)).size,3)
  assert(!$('.katex-error'))
}
env.location.protocol='https:'
for(const status of [200,404]){
  run('lastTrendCheck=null;lastTrendFetch=0;liveBriefs=[]')
  env.fetch=async()=>new Response('<html></html>',{status,headers:{'content-type':'text/html'}})
  route('#trending')
  await run('trendPending')
  assert.match($('#trendFreshness').textContent,/收录至/)
  assert.equal($('.brief h2').textContent,briefs[0].zh.title)
}
console.log('Verified missing prices, zero-cost runs, loop depth, sparse KV and static editions')
