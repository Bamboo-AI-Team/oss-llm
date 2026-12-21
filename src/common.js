const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)]
const safe=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=n=>n==null?'—':Number(n).toLocaleString('en-US')
const compact=n=>n==null?'—':new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n)
const params=n=>n==null?'—':n>=1000?+(n/1000).toFixed(3)+'T':n+'B'
const ctx=n=>n==null?'—':n%1048576===0?n/1048576+'M':n%1024===0?n/1024+'K':compact(n)
const date=d=>d?.replaceAll('-','.')??'—'
const money=n=>n==null?'—':'$'+n.toFixed(n<.1?4:2)
const makeCountry=()=>({CN:msg('中国'),US:msg('美国'),FR:msg('法国')})
let country=makeCountry()
const flag=c=>`<span aria-hidden="true" class="flag">${({CN:'🇨🇳',US:'🇺🇸',FR:'🇫🇷'})[c]||''}</span>${safe(country[c]||c)}`
const icons={
 trend:'<path d="m2 17 7-7 4 4 9-10M14 4h8v8"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m-1-17a4 4 0 0 1 0 8m3 2a5 5 0 0 1 4 5v2"/>',
 arrowout:'<path d="M5 19 19 5M6 5h13v13"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 minus:'<path d="M5 12h14"/>',
 play:'<path d="M7 4v16l13-8z" fill="currentColor"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 search:'<circle cx="10.7" cy="10.7" r="7.2"/><path d="m16 16 5 5"/>',
 moon:'<path d="M20.6 13.2A8.7 8.7 0 1 1 10.8 3.4a7 7 0 0 0 9.8 9.8Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 rank:'<path d="M4 20v-8h5v8zm5 0V4h6v16zm6 0V9h5v11z"/>',
 box:'<path d="m12 2 9 5v10l-9 5-9-5V7zm0 20V12L3 7m9 5 9-5m-4.5 2.5-9-5"/>',
 diagram:'<rect x="8" y="2" width="8" height="6" rx="1.5"/><rect x="2" y="16" width="8" height="6" rx="1.5"/><rect x="14" y="16" width="8" height="6" rx="1.5"/><path d="M12 8v4m-6 4v-4h12v4"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 list:'<path d="M4 5h16M4 12h16M4 19h16"/>',
 filter:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
 sort:'<path d="M4 6h16M4 12h11M4 18h6"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 prev:'<path d="m14 6-6 6 6 6"/>',next:'<path d="m10 6 6 6-6 6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 heart:'<path d="M12 20.6 4.1 13a5.6 5.6 0 0 1 7.9-8 5.6 5.6 0 0 1 7.9 8Z"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>',
 compare:'<rect x="2" y="5" width="8" height="14" rx="2"/><rect x="14" y="5" width="8" height="14" rx="2"/>',
 chart:'<path d="M5 20V10m7 10V4m7 16v-7" stroke-width="3.5"/>',
 star:'<path d="M10 3c.8 6.2 2 7.4 8 8.5-6 1-7.2 2.4-8 8.5-.9-6.1-2.2-7.5-8-8.5C7.8 10.4 9.1 9.2 10 3Z"/><path d="M19 2v5m-2.5-2.5h5M19 16v4m-2-2h4"/>',
 calc:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 6h6M9 11h.2m3 0h.2m3 0h.2M9 14h.2m3 0h.2m3 0v4M9 18h.2m3 0h.2"/>',
 link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/>',
 book:'<path d="M12 6C9 3 5 3 2 4v15q5-2 10 1 5-3 10-1V4q-6-2-10 2v14"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
 chip:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 save:'<path d="M6 21V5q0-2 2-2h8q2 0 2 2v16l-6-4Z"/>'
}
const ic=(i,size=18)=>`<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[i]}</svg>`
const orgLogos={'Moonshot AI':'kimi-color',Kimi:'kimi-color',DeepSeek:'deepseek-color','Mistral AI':'mistral-color',Mistral:'mistral-color',Alibaba:'qwen-color',NVIDIA:'nvidia-color',Meta:'meta-color',OpenAI:'openai',Anthropic:'anthropic',Amazon:'aws-color',Tencent:'hunyuan-color',inclusionAI:'ling-color',InclusionAI:'ling-color',Reflection:'reflection',MiniMax:'minimax-color','Z.ai':'zai',Ai2:'ai2-color'}
function logoSVG(m){
 const key=m.org==='Google'?(m.open===false?'gemini-color':'gemma-color'):orgLogos[m.org]
 return logos[key]||`<svg width="1em" height="1em" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="${m.org==='Xiaomi'?'#ff6a00':'#202531'}"/><text x="20" y="26" fill="white" font-size="17" font-family="Arial" font-weight="700" text-anchor="middle">${m.org==='Xiaomi'?'mi':m.org==='Thinking Machines'?'TM':safe(m.org.slice(0,2))}</text></svg>`
}
const logo=(m,size=38)=>`<span aria-label="${msg("放大 ")}${safe(m.name)}${msg(" 标志")}" data-title="${safe(m.name)}" data-view="logo" style="font-size:${size}px" class="logo">${logoSVG(m)}</span>`
const ext=(url,name,cls='external')=>/^https:\/\//.test(url)?`<a class="${cls}" href="${safe(url)}" rel="noopener noreferrer" target="_blank">${inlineMath(name)}</a>`:safe(name)
const getM=id=>models.find(m=>m.id===id)
const getA=id=>arch.find(a=>a.id===id)
const score=m=>aa.models.find(b=>b.id===m.id)
const val=(label,value,cls='')=>`<div class="val ${cls}"><span>${label}</span><strong>${value}</strong></div>`
const opt=(items,key)=>Object.entries(items).map(([id,t])=>`<option value="${safe(id)}" ${key===id?'selected':''}>${safe(t)}</option>`).join('')
function storage(k,v){try{if(v==null)return JSON.parse(localStorage.getItem('oa.'+k)); localStorage.setItem('oa.'+k,JSON.stringify(v))}catch{}}
let filters={},query='',sortBy='date',layout=storage('layout')||'grid',slide=0,backY=0,sortRank='score',rankScope='all',focused=0,steps=0
let saved=(storage('saved')||[]).filter(getM),compare=(storage('compare')||[]).filter(getM)
const main=$('#main'),panel=$('#panel')
let notice
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(notice);notice=setTimeout(()=>t.classList.remove('on'),2600)}
document.documentElement.dataset.theme=storage('theme')||'light'
const makeNavs=()=>({home:msg('模型总览'),trending:bilingual('热门动态','Trending'),evolution:msg('模型演化'),rank:msg('智能榜单'),arch:msg('架构图谱'),log:msg('更新日志')})
let navs=makeNavs()
function header(page){
 $('nav').innerHTML=Object.entries(navs).map(([p,t])=>`<a href="#${p}" ${page===p?'aria-current="page"':''}>${t}</a>`).join('')
 $('#tools').innerHTML=`<a class="fresh" href="#log">${ic('clock',16)}${msg("更新于 ")}${date(updated)}</a>${languageControl()}<button class="icon theme" data-action="theme" aria-label="${msg("切换明暗主题")}">${ic(document.documentElement.dataset.theme==='light'?'moon':'sun',20)}</button>`
 $('#footer').innerHTML=`<span><a class="footer-date" href="#log">${date(updated)}</a> OpenAtlas <b>·</b> ${models.length}${msg(" 个开放权重模型")}</span><div class="credit" lang="en">Published by <a href="https://zhuyue.io/" target="_blank" rel="noopener noreferrer">Zhuyue AI</a> · <a href="https://github.com/Bamboo-AI-Team/oss-llm" target="_blank" rel="noopener noreferrer">GitHub</a></div><span><a href="#log">${msg("更新记录")}</a><button data-action="method">${msg("数据口径与来源")}</button></span>`
}

