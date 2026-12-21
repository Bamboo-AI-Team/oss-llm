// Definitions come from Bamboo's own bilingual glossary. Bind text nodes only,
// leaving KaTeX, diagrams and existing navigation intact.
const termCard=document.createElement('aside')
termCard.id='term-card'
termCard.hidden=true
termCard.setAttribute('role','dialog')
termCard.setAttribute('aria-labelledby','term-title')
document.body.appendChild(termCard)
let termMap=new Map(), termPattern, activeTerm, termTimer, termPinned=false
const normalizeTerm=value=>value.trim().toLowerCase().replace(/[‑–]/g,'-')
function installTerms({cards}){
  if(!Array.isArray(cards))return
  const terms=new Map()
  for(const card of cards){
    if(!card || typeof card.topicSlug!=='string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(card.topicSlug) ||
      ![card.zh,card.en,card.descriptionZh,card.descriptionEn].every(v=>typeof v==='string'&&v.trim()))continue
    for(const label of [card.en,card.zh,...(Array.isArray(card.aliases)?card.aliases:[])]){
      if(typeof label!=='string'||label.length>100||label.trim().length<2)continue
      const key=normalizeTerm(label)
      if(terms.has(key)&&terms.get(key)?.topicSlug!==card.topicSlug)terms.set(key,null)
      else terms.set(key,card)
    }
  }
  termMap=new Map([...terms].filter(([,card])=>card))
  const keys=[...termMap.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
  termPattern=keys.length?new RegExp('(?<![a-z0-9_])(?:'+keys.join('|')+')(?![a-z0-9_])','gi'):null
}
function annotateTerms(root=main){
  if(!termPattern)return
  const walk=(el,seen)=>{
    for(const node of [...el.childNodes]){
      if(node.nodeType===1){
        if(!node.matches('button,a,svg,code,pre,.katex,[data-view],.ic'))walk(node,seen)
        continue
      }
      if(node.nodeType!==3)continue
      const text=node.textContent
      let start=0
      for(const match of text.matchAll(termPattern)){
        const word=match[0], key=normalizeTerm(word)
        // Preserve company references and ordinary words that resemble acronyms.
        if(word==='Perplexity'||(key==='zero'&&word!=='ZeRO')||seen.has(key))continue
        seen.add(key)
        const btn=document.createElement('button')
        btn.className='term-ref'
        btn.dataset.term=key
        btn.setAttribute('aria-haspopup','dialog')
        btn.setAttribute('aria-controls',termCard.id)
        btn.setAttribute('aria-expanded','false')
        btn.textContent=word
        node.before(text.slice(start,match.index),btn)
        start=match.index+word.length
      }
      if(start)node.textContent=text.slice(start)
    }
  }
  for(const el of root.querySelectorAll('.profile p,.module p,.module .stepnote,.archgrid .module h2,.advice p,.brief p,.readout p,.comparison td,.spec dd,.herotext p')){
    if(!el.querySelector('.term-ref'))walk(el,new Set())
  }
  for(const tag of root.querySelectorAll('a.tag[href^="#arch/"],.chiplink[href^="#arch/"]')){
    const label=normalizeTerm(tag.textContent).replace(/^gated (dsa|mla)$/,'$1')
    if(!termMap.has(label))continue
    tag.dataset.term=label
    tag.setAttribute('aria-haspopup','dialog')
    tag.setAttribute('aria-controls',termCard.id)
    tag.setAttribute('aria-expanded',String(tag===activeTerm))
    tag.removeAttribute('title')
  }
}

function termDescription(source){
  return source.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`]+`)/g).map((part,i)=>{
    if(!(i%2))return safe(part)
    if(part.startsWith('`'))return '<code>'+safe(part.slice(1,-1))+'</code>'
    return part.startsWith('$$')?tex(part.slice(2,-2),true):tex(part.slice(1,-1))
  }).join('')
}
function positionTerm(){
  if(!activeTerm)return
  if(!activeTerm.isConnected)return closeTerm()
  const box=activeTerm.getBoundingClientRect(),gap=9
  const x=Math.min(Math.max(12,box.left-18),window.innerWidth-termCard.offsetWidth-12)
  const below=box.bottom+gap,above=box.top-gap-termCard.offsetHeight
  const y=below+termCard.offsetHeight<window.innerHeight-10?Math.max(10,below):
    Math.min(Math.max(10,above),window.innerHeight-termCard.offsetHeight-10)
  termCard.style.left=x+'px'
  termCard.style.top=y+'px'
}
function closeTerm(restore=false){
  clearTimeout(termTimer)
  if(!activeTerm)return
  const anchor=activeTerm
  activeTerm=null
  termPinned=false
  anchor.setAttribute('aria-expanded','false')
  termCard.hidden=true
  if(restore)anchor.focus({preventScroll:true})
  schedulePosters()
}
function openTerm(el,pin){
  const card=termMap.get(el.dataset.term)
  if(!card || !el.isConnected)return
  closeTerm()
  stopPosters()
  activeTerm=el
  termPinned=pin
  el.setAttribute('aria-expanded','true')
  const topic='https://bamboo-ai.study/d/ai/topic/'+card.topicSlug+'?lang='+locale
  const local=el.matches('a')?el.getAttribute('href'):null
  termCard.innerHTML=`<div class="term-bar">${ic('book',17)} Bamboo AI · ${bilingual('专业术语','Technical term')}
    <button class="icon" data-term-close aria-label="${msg('关闭')}">${ic('x',18)}</button></div>
    <h3 id="term-title">${safe(bilingual(card.zh,card.en))}</h3>
    ${locale==='zh'&&card.zh!==card.en?`<small>${safe(card.en)}</small>`:''}
    <div class="term-copy" tabindex="0">${termDescription(bilingual(card.descriptionZh,card.descriptionEn))}</div>
    <div class="term-links"><a href="${topic}" target="_blank" rel="noopener noreferrer">${bilingual('在 Bamboo AI 学习','Learn on Bamboo AI')} ${ic('arrowout',15)}</a>
    ${local?`<a href="${safe(local)}">${bilingual('查看架构图','Explore design')} ${ic('next',15)}</a>`:''}</div>`
  termCard.hidden=false
  termCard.scrollTop=0
  positionTerm()
  if(pin)termCard.querySelector('[data-term-close]').focus({preventScroll:true})
}
main.addEventListener('pointerover',e=>{
  const el=e.target.closest('[data-term]')
  if(!el||termPinned||e.pointerType!=='mouse')return
  clearTimeout(termTimer)
  if(activeTerm!==el)termTimer=setTimeout(()=>openTerm(el,false),160)
})
function leaveTerm(){
  clearTimeout(termTimer)
  if(!termPinned)termTimer=setTimeout(()=>closeTerm(),240)
}
main.addEventListener('pointerout',e=>{if(e.target.closest('[data-term]'))leaveTerm()})
termCard.addEventListener('pointerenter',()=>clearTimeout(termTimer))
termCard.addEventListener('pointerleave',leaveTerm)
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-term]')
  if(el && termMap.has(el.dataset.term) && !(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)){
    e.preventDefault()
    if(el===activeTerm&&termPinned)closeTerm(true)
    else openTerm(el,true)
  }else if(e.target.closest('[data-term-close]'))closeTerm(true)
  else if(!termCard.contains(e.target)||e.target.closest('a'))closeTerm()
})
document.addEventListener('keydown',e=>{if(activeTerm&&e.key==='Escape')closeTerm(true)})
document.addEventListener('focusin',e=>{
  if(activeTerm&&e.target!==activeTerm&&!termCard.contains(e.target))closeTerm()
})
window.addEventListener('resize',positionTerm)
window.addEventListener('scroll',()=>{if(activeTerm){if(termPinned)positionTerm();else closeTerm()}},{passive:true})
installTerms(JSON.parse($('#atlas-terms').textContent))
if(/^https?:$/.test(location.protocol)&&typeof fetch==='function'){
  fetch('/api/terms',{credentials:'omit',signal:AbortSignal.timeout(12000)})
    .then(r=>r.ok?r.json():Promise.reject())
    .then(result=>{
      if(!Array.isArray(result?.cards))return
      closeTerm()
      main.querySelectorAll('.term-ref').forEach(btn=>btn.replaceWith(btn.textContent))
      main.querySelectorAll('[data-term]').forEach(tag=>{
        for(const attr of ['data-term','aria-controls','aria-haspopup','aria-expanded'])tag.removeAttribute(attr)
      })
      installTerms(result)
      annotateTerms()
    })
    .catch(()=>{}) // A failed glossary request must never break the catalog.
}
