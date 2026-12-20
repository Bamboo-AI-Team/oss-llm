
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
const env={document, window:{addEventListener(){},scrollTo(){},innerWidth:1440},performance,scrollY:0, location,history:{},localStorage:{getItem:k=>localStorage.get(k),setItem:(k,v)=>localStorage.set(k,v)},setTimeout(fn,time){env.timer=fn},clearTimeout(){env.timer=null},console}
Object.defineProperty(document,'compatMode',{value:'CSS1Compat'})
const context=vm.createContext(env)
const run=t=>vm.runInContext(t,context)
run(all('script[data-library]')[0].textContent)
run(all('script').at(-1).textContent)
const v=$('#viewer')
v.showModal=function(){this.open=true}
v.close=function(){this.open=false;v.dispatchEvent(new window.Event('close'))}

const route=hash=>{location.hash=hash;run('route()')}
const click=selector=>{let el=$(selector);assert(el,selector);el.click()}
const check=()=>{assert(!/undefined|NaN|\[object Object\]/.test($('#main').textContent),location.hash);for(const a of all('a[href]')){let link=a.getAttribute('href');assert(/^(https:\/\/|#)/.test(link),link);if(link.startsWith('#model/'))assert(data.models.some(m=>link==='#model/'+m.id),link);if(link.startsWith('#arch/'))assert(data.arch.some(m=>link==='#arch/'+m.id),link)}}
check()
assert.equal(all('.card').length,data.models.length)
console.log('home',all('.card').slice(0,3).map(c=>c.textContent.trim()))
for(let i=0;i<3;i++){click('[data-slide="'+i+'"]');check();assert.equal(all('.hero h1')[i].textContent,data.highlights[i].title)}
click('[data-action="theme"]');assert.equal(document.documentElement.dataset.theme,'dark')
click('[data-layout="list"]');assert.equal(all('tbody tr').length,data.models.length)
click('[data-layout="grid"]')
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
for (const input of ['#cap','#kind']){const el=$(input);el.querySelectorAll('option').forEach(option=>option.removeAttribute('selected'));el.querySelectorAll('option')[1].setAttribute('selected','');el.dispatchEvent(new window.Event('change',{bubbles:true}))}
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

