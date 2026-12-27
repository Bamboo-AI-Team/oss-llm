function heroArt(m,which) {
  const glass=which===1?'#21e2ff':which===2?'#ad8bff':'#59cfff'
  const mark=logoSVG(m).replace(/<title>.*?<\/title>/,'').replace(/fill="(#[0-9a-fA-F]+|currentColor)"/g,'fill="#fff"').replace('<svg ','<svg color="white" ').replace(/width="1em"/,'width="94"').replace(/height="1em"/,'height="94"')
  const diamond='M-148 -5 L-10 -71 Q0 -76 10 -71 L148 -5 Q158 0 148 5 L10 71 Q0 76 -10 71 L-148 5 Q-158 0 -148 -5Z'
  let seed=642
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646
  const traces=Array.from({length:17},(_,i)=>{
    let lane=i*8, w=60+rand()*140
    let path=`M${8+lane} ${228-lane*.48}l${w} ${w*.48}h${15+40*rand()}l160 78`
    return `<path d="${path}" stroke="url(#trace)" stroke-width="${i%4?0.72:1.25}"/><circle cx="${8+lane+w}" cy="${228-lane*.48+w*.48}" r="${i%3===0?2.4:1.35}" fill="${glass}"/>${i%4===0?`<path d="${path}" class="pulsewire" stroke="white" stroke-width="1.5" style="animation-delay:-${i*.8}s"/>`:''}`
  }).join('')
  const specks=Array.from({length:125},()=>`<circle cx="${rand()*735}" cy="${rand()*320}" r="${rand()*1.5+.28}" opacity="${rand()*.85}" fill="${glass}"/>`).join('')
  const plate=(y,n)=>{
    const top=n===0
    const grid=Array.from({length:17},(_,i)=>`<path d="M-114 ${i*14-112}h228 M${i*14-112} -114v228" />`).join('')
    const rim=Array.from({length:44},(_,i)=>`<path d="M${i*6.4-138} ${72-Math.abs(i*6.4-138)*.48}v${top?10:5}" opacity="${rand()*.85}"/>`).join('')
    return `<g transform="translate(376 ${y})">
      <path d="${diamond}" transform="translate(0 8)" fill="#0f5eef" stroke="#2289ff" stroke-width="7" filter="url(#blur)"/>
      <path d="${diamond}" transform="translate(0 ${top?12:7})" fill="#153574" stroke="${glass}" stroke-width="1.6"/>
      <path d="M-153 0v${top?12:7}l143 71q10 5 20 0l143 -71v-${top?12:7}Z" fill="url(#rim)"/>
      <g stroke="${glass}" stroke-width=".8">${rim}</g>
      <path d="${diamond}" fill="url(#${top?'chip':'sheet'})" stroke="white" stroke-width="1.5"/>
      <path d="${diamond}" transform="scale(.96)" fill="none" stroke="${glass}" stroke-width=".9" opacity=".86"/>
      <path d="${diamond}" transform="scale(.89)" fill="none" stroke="#a3f3ff" stroke-dasharray="1 4" opacity=".65"/>
      <g transform="matrix(.63 .30 -.63 .30 0 0)" fill="none" stroke="#90dbff" stroke-width="1" opacity="${top?.18:.65}">${grid}</g>
      ${top?`<g transform="matrix(.99 .48 -.99 .48 0 -48)">${mark}</g><path d="M-120 -6l55 -26M120 6 65 32" stroke="#efffff" stroke-width="2" opacity=".52"/>`:''}
      <path d="M-146 6L-10 71Q0 76 10 71L146 6" fill="none" stroke="#6eeaff" stroke-width="3.5" filter="url(#soft)"/>
      <path d="M-146 6L-10 71Q0 76 10 71L146 6" fill="none" stroke="#ecffff" stroke-width="1.4"/>
    </g>`
  }
  return `<svg class="illustration" viewBox="0 0 740 320" fill="none" aria-hidden="true">
    <defs>
    <pattern id="pcb" width="98" height="47" patternUnits="userSpaceOnUse"><path d="M0 0 98 47 M98 0 0 47" stroke="#528fff" opacity=".24" stroke-width=".75"/><circle cx="49" cy="23.5" r="1.25" fill="${glass}" opacity=".55"/></pattern>
    <linearGradient id="chip" x1="0%" y1="100%" x2="75%" y2="0%"><stop stop-color="#1e60df"/><stop offset=".38" stop-color="#173aa4"/><stop offset=".74" stop-color="#2c6cfa"/><stop offset="1" stop-color="${glass}"/></linearGradient>
    <linearGradient id="sheet" x1="0%" y1="50%" x2="100%" y2="40%"><stop stop-color="${glass}"/><stop offset=".21" stop-color="#1547cd" stop-opacity=".7"/><stop offset=".55" stop-color="#091b70" stop-opacity=".85"/><stop offset=".85" stop-color="#1360ff" stop-opacity=".78"/><stop offset="1" stop-color="${glass}"/></linearGradient>
    <linearGradient id="rim"><stop stop-color="#96ffff"/><stop offset=".08" stop-color="#0745d2"/><stop offset=".42" stop-color="#2371ff"/><stop offset=".50" stop-color="#a9faff"/><stop offset=".55" stop-color="#2474ff"/><stop offset=".9" stop-color="#0e31a2"/><stop offset="1" stop-color="#7adeff"/></linearGradient>
    <linearGradient id="trace"><stop stop-color="${glass}"/><stop offset=".42" stop-color="#407aff"/><stop offset="1" stop-color="#3972ef" stop-opacity="0"/></linearGradient>
    <filter id="blur" x="-50%" y="-90%" width="200%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>
    <g id="rails">${traces}</g></defs>
    <rect width="740" height="320" fill="url(#pcb)"/>${specks}
    <g transform="translate(376 4)" opacity=".78">
      <use href="#rails"/><use href="#rails" transform="scale(-1 1)"/>
      <use href="#rails" transform="translate(0 365) scale(1 -1)"/><use href="#rails" transform="translate(0 365) scale(-1 -1)"/>
    </g>
    <g transform="translate(376 206) scale(1.25)"><path d="${diamond}" stroke="#387dff"/><path d="${diamond}" transform="scale(1.08)" stroke="${glass}" opacity=".5" stroke-dasharray="2 5"/></g>
    ${plate(204,3)}${plate(169,2)}${plate(134,1)}<g class="floating">${plate(93,0)}</g>
    <g fill="white" class="sparkle">${[[225,93],[376,173],[507,148],[374,246],[272,160],[475,45]].map(([x,y])=>`<path d="M${x} ${y}l9 .9-9 .9-1 7-1-7-9-.9 9-.9 1-7Z"/>`).join('')}</g>
  </svg>`
}

function processSVG(id,step) {
 const blue='#3577fa', ink='#547099', teal='#00ae9f',gold='#fe9941',violet='#8356e7', mist='#c5d4ea'
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const tile=(x,y,w,h,c,alpha=1,rx=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" opacity="${alpha}"/>`
 const t=(x,y,txt,c=ink,s=12)=>mathLabel(x,y,txt,c,s)||`<text x="${x}" y="${y}" font-weight="600" font-size="${s}" fill="${c}" text-anchor="middle">${txt}</text>`
 const line=(x,y,a,b,c=ink)=>`<path d="M${x} ${y} Q${x} ${(y+b)/2} ${(x+a)/2} ${(y+b)/2} T${a} ${b}" fill="none" stroke="${c}" stroke-width="1.8"/>`
 const mat=(x,y,cols,rows,n,f)=>seq(cols*rows,i=>tile(x+i%cols*n,y+Math.floor(i/cols)*n,n-2,n-2,...f(i%cols,Math.floor(i/cols)),2))
 const row=(y,n,f)=>seq(n,i=>tile(16+168*i/n,y,168/n-3,16,...f(i)))
 const high=[1,3,8,9],sel=i=>high.includes(i)?blue:mist
 const state=(x,y,mode)=>mat(x,y,5,5,11,(u,v)=>mode===1?[teal,.24+.16*v]:[mode===2&&(u===2||v===1)?gold:blue,.28+.15*((u*3+v*2)%5)])
 if(['loop','ling-csa','dfly','elr'].includes(id)){
   const frame=body=>`<svg viewBox="0 0 200 118" class="process" aria-hidden="true">${body}</svg>`
   const box=(x,y,w,color,label)=>tile(x,y,w,23,color)+t(x+w/2,y+16,label,'white',11)
   if(id==='dfly'){
     const pairs=seq(5,i=>{
       const x=9+37*i
       return line(x+16,41,x+16,73,teal)+box(x,18,32,blue,26+4*i)+box(x,73,32,teal,'D'+(i+1))
     })
     const shared=seq(12,i=>high.includes(i)?line(21+i*14,33,21+i*14,76,blue):'')
     const proposals=seq(5,i=>box(9+i*37,26,32,i<2?teal:i===2?gold:ink,'T'+(i+1)))
     return frame([pairs,
       row(15,12,i=>[sel(i)])+shared+row(77,12,i=>[high.includes(i)?teal:mist])+t(100,58,'KV',ink,11),
       proposals+line(25,50,25,70,teal)+line(62,50,62,70,teal)+box(9,70,69,teal,'T1 + T2')+t(99,87,'×',gold,17)
     ][step])
   }
   if(id==='elr'){
     const ends=box(6,46,46,blue,'1–14')+box(148,46,46,teal,'39–52')
     const core=box(62,46,76,violet,'15–38')
     const link=line(52,57,62,57)+line(138,57,148,57)
     const sets=(y,n)=>seq(n,i=>tile(11+i*12,y,10,15,i<3?blue:violet))
     return frame([
       ends+link+core+t(100,26,'52',ink,15)+t(100,93,'14 + 24 + 14'),
       seq(4,i=>box(65,6+27*i,70,violet,'K = '+(i+1)))+ends+link+t(100,112,'124',ink,10),
       t(100,20,'3 + 4 × 3 = 15')+sets(29,15)+t(100,71,'3 + 3 = 6')+sets(80,6)+t(156,92,'2.5×',teal,13)
     ][step])
   }
   if(id==='loop'){
     const layers=box(9,44,49,blue,'1–26')+box(68,44,64,violet,'27–54')+box(142,44,49,teal,'55–78')
     const flow=line(58,55,68,55)+line(132,55,142,55)
     const repeat='<path d="M120 44V29Q120 21 112 21H88Q80 21 80 29V44" stroke="'+violet+'" stroke-width="2" fill="none"/><circle cx="80" cy="41" r="3" fill="'+violet+'"/>'
     return frame([
       flow+layers+t(100,25,'78',ink,15)+t(100,93,'26  +  28  +  24'),
       flow+layers+repeat+t(147,25,'× 2',violet,14)+t(100,94,'26 + 56 + 24 = 106'),
       box(10,12,85,blue,'Top 2,048')+box(105,12,85,teal,'128 KV')+
       line(53,35,100,65,blue)+line(147,35,100,65,teal)+box(59,65,82,violet,'softmax')+t(100,108,'KV₁  +  KV₂')
     ][step])
   }
   // Each full group owns four positions. The last two are outside the budget.
   const tokens=seq(12,i=>tile(10+14*i,12,11,16,step===0?blue:i>=4&&i<8?mist:teal,.62+.1*(i%4)))
   const group=i=>36+56*i
   const pool=seq(12,i=>line(15+14*i,28,group(Math.floor(i/4)),65,mist))
   const blocks=seq(3,i=>tile(group(i)-18,65,36,16,[teal,blue,violet][i]))
   const scores=seq(3,i=>tile(group(i)-16,83-[35,13,26][i],32,[35,13,26][i],i===1?mist:teal))
   const reads=seq(14,i=>i>=4&&i<8?'':line(15+13*i,31,100,71,i>=12?gold:teal))
   return frame([pool+tokens+blocks+t(93,104,'12 ÷ 4 = 3'),
     tokens+scores+t(93,104,'Top 2 / 3'),
     seq(14,i=>tile(10+13*i,15,10,15,i>=12?gold:i>=4&&i<8?mist:teal))+reads+box(58,70,84,blue,'8 + 2 KV')
   ][step])
 }
 if(id==='hydra'||id==='decision'){
   const svg=content=>`<svg viewBox="0 0 200 118" class="process" aria-hidden="true">${content}</svg>`
   const box=(x,y,w,h,c,txt)=>tile(x,y,w,h,c)+t(x+w/2,y+h/2+4,txt,'white',11)
   if(id==='hydra'){
    const group=seq(4,i=>box(9+47*i,47,40,22,[blue,teal,violet,ink][i],'P'+i))
    const fork=seq(4,i=>line(100,27,29+i*47,47,blue))
    const merge=seq(4,i=>line(29+i*47,69,100,89,teal))
    return svg([fork+group+box(54,5,92,22,blue,'Policy')+seq(4,i=>mat(12+47*i,83,4,2,9,()=>[blue,.55])),
      merge+group+box(41,89,118,22,teal,'Message board')+t(100,25,'Async',ink),
      merge+group+box(53,89,94,22,violet,'P0 · Answer')+t(100,25,'Evidence',ink)][step])
   }
   return svg([seq(2,i=>mat(21+i*90,17,6,6,12,(u,v)=>[u<4?blue:i?teal:violet,.84])+t(56+i*90,104,'S + Q'+(i+1))),
    mat(56,6,8,8,11,(x,y)=>[x<4?blue:y>=4&&Math.floor(x/2)===Math.floor(y/2)?(x<6?violet:teal):mist,.9])+t(100,108,'S  ·  Q1  ·  Q2'),
    seq(3,i=>box(16,13+i*32,32,20,ink,'C'+i)+tile(55,13+i*32,[21,85,34][i],20,i===1?teal:mist)+t(165,27+i*32,['15%','61%','24%'][i]))][step])
 }
 let panels
 if(['kda','gdn','gdp','mamba2'].includes(id)){
  const mm=id==='mamba2',prod=id==='gdp'
  panels=[
   state(15,25,0)+t(87,56,'×',ink,18)+mat(105,25,1,5,11,(u,v)=>[teal,id==='kda'?.18+.2*v:.83])+t(134,56,'=',ink,15)+mat(148,31,4,4,10,(u,v)=>[blue,.18+.14*(id==='kda'?v:(u+v)%3)])+t(43,98,'Sₜ₋₁')+t(110,98,mm?'a':'α',teal)+t(167,98,'U'),
   prod?seq(3,i=>state(8+65*i,27,2)+t(35+65*i,100,'Δ'+(i+1),gold)):
   mm?mat(20,20,4,4,10,(u,v)=>[blue,v>=u?.75:.1])+line(60,59,84,68)+mat(84,49,4,4,10,(u,v)=>[blue,v>=u?.75:.1])+t(81,27,'S',teal)+line(123,70,151,74)+t(166,80,'S′',teal):
   state(12,25,1)+t(80,56,'+',ink,17)+mat(96,25,1,5,11,()=>[gold,1])+t(119,55,'×',ink,16)+mat(132,47,5,1,11,(u)=>[violet,.4+.14*u])+t(40,98,'U')+t(102,98,'β k',gold)+t(159,98,'v − Uᵀk',violet),
   mat(19,25,1,5,11,()=>[violet,1])+t(24,98,mm?'C':'q',violet)+line(31,50,66,50)+state(66,25,2)+t(92,98,'Sₜ')+line(122,50,156,50)+mat(158,25,1,5,11,(u,v)=>[blue,.35+.13*v])+t(163,98,mm?'y':'o',blue)]
 }else if(id==='moe'||id==='gqa'){
  const moe=id==='moe'
  panels=Array.from({length:3},(_,s)=>seq(6,i=>{
   const x=17+i*29,c=moe?([1,4].includes(i)?blue:mist):i<3?teal:violet
   return line(x+9,38,moe?99:i<3?55:143,77,c)+tile(x,17,19,23,c)+t(x+9.5,33,(moe?'E':'Q')+(i+1),'white',10)
  })+(moe?tile(65,74,69,22,teal)+t(99,89,['Router','Top 2','Σ gᵢ Fᵢ'][s],'white',11):tile(28,74,54,22,teal)+t(55,89,'KV₁','white')+tile(116,74,54,22,violet)+t(143,89,'KV₂','white'))+t(100,111,moe?['E = 6','k = 2','y'][s]:['H = 6','G = 2','G/H = ⅓'][s],ink,10))
 }else if(id==='mla'){
  panels=[row(15,12,()=>[blue])+line(20,33,84,74)+line(180,33,115,74)+mat(84,74,3,2,12,()=>[teal])+t(98,53,'Wᴰ'),
   seq(5,i=>tile(44,12+19*i,77,15,teal,.85)+tile(125,12+19*i,30,15,violet))+t(81,110,'c')+t(140,110,'RoPE',violet,10),
   row(14,6,i=>[blue,.22+i*.14])+seq(6,i=>line(28+i*28,33,100,74,teal))+tile(62,74,76,20,teal)+t(100,88,'Σ aᵢ cᵢ','white')]
 }else if(id==='swa'){
  panels=[mat(53,9,9,9,10,(i,j)=>[j>=i&&j-i<3?blue:mist,j>=i?1:.3]),row(21,8,i=>[i>=4?blue:mist])+row(75,8,i=>[i>=5?blue:i===4?gold:mist])+seq(4,i=>line(110+i*21,39,110+i*21,73,i?blue:gold))+t(54,61,'w = 4'),
  seq(4,j=>row(11+j*25,9,i=>[i>=6-j*2?teal:mist]))]
 }else {
  const groups=id==='qsa'||id==='msa',compressed=id.startsWith('csa')
  panels=[
    row(12,12,i=>[blue,.27+.13*((i*7)%6)])+seq(12,i=>line(21+i*14,31,groups||compressed?34+42*Math.floor(i/3):21+i*14,56,mist))+
    (groups||compressed?row(57,4,i=>[[teal,blue,violet,teal][i]]):seq(12,i=>{const h=high.includes(i)?31:7+i*1.15;return tile(16+i*14,85-h,11,h,sel(i))}))+t(100,105,({csa:'CSA · 4×',csa2:'Full · KV',qsa:'mean',msa:'max'})[id]||'index scores'),
    id==='csa'?row(15,12,()=>[mist])+seq(12,i=>line(22+i*14,32,100,74,blue))+tile(79,74,42,15,teal)+t(100,105,'HCA · 128×'):
    id==='csa2'?row(9,12,i=>[sel(i)])+row(41,12,i=>[[1,3,9].includes(i)?teal:mist])+row(73,12,i=>[[1,3,9].includes(i)?teal:mist])+t(100,107,'Reindex · Reuse'):
    row(17,12,i=>[groups?([0,2].includes(Math.floor(i/3))?blue:mist):sel(i)])+seq(12,i=>((groups?[0,1,2,6,7,8]:high).includes(i))?line(22+14*i,35,99,73,blue):'')+tile(74,73,50,21,blue)+t(99,88,'Top-k','white'),
    row(16,12,i=>[compressed&&i>=9?gold:groups?([0,2].includes(Math.floor(i/3))?blue:mist):sel(i)])+
    seq(12,i=>(compressed&&i>=9||(groups?[0,1,2,6,7,8]:high).includes(i))?line(22+14*i,34,100,70,compressed&&i>=9?gold:blue):'')+tile(63,70,74,22,teal)+t(100,85,compressed?'KV + SWA':'softmax','white')]
 }
 return `<svg viewBox="0 0 200 118" aria-hidden="true" class="process">${panels[step]}</svg>`
}
function architecture(a){
 const members=models.filter(m=>m.arch.includes(a.id))
 main.innerHTML=`<div class="pagehead"><h1>${msg("架构图谱")}</h1><p>${msg("从一次 token 计算，理解长上下文、显存和通信开销。")}</p></div>
 <div class="archgrid"><aside class="cardbox sidenav">${arch.map(item=>`<a href="#arch/${item.id}" class="${a.id===item.id?'current':''}">${safe(item.name)} <span>${models.filter(m=>m.arch.includes(item.id)).length}</span></a>`).join('')}</aside>
 <div class="col"><section class="cardbox module"><div class="eyetitle">${safe(a.full)}</div><h2>${safe(a.name)}</h2><p>${safe(a.title)}</p><div class="diagrams">${a.steps.map((s,i)=>`<button class="diagram" aria-label="${msg("播放并放大 ")}${safe(s.label)}" data-step="${i}" aria-pressed="${i===steps}">${processSVG(a.id,i)}<i class="zoommark">${ic("expand",15)}</i><span>${safe(s.label)}</span></button>`).join('')}</div>
 <div class="stepnote" aria-live="polite">${inlineMath(a.steps[steps].detail)}</div><div class="math">${displayMath(a.math)}</div></section>
 <section class="cardbox module"><h3>${ic('chart')}${msg("复杂度与工程取舍")}</h3><div class="estimate">${val(a.id==='decision'?msg('单次读取'):msg('预填充'),complexity(a.prefill))}${val(a.id==='decision'?msg('生成方式'):msg('每步解码'),complexity(a.decode))}${val(msg('历史状态'),complexity(a.cache))}</div><p class="note">${inlineMath(a.notes)}</p><p>${inlineMath(a.tradeoff)}</p>${ext(a.url,msg('原论文与技术说明'))}</section>
 ${contextLab(a)}<section class="cardbox module"><h3>${msg("采用相关机制的模型")}</h3><div class="linkset">${members.map(m=>`<a href="#model/${m.id}" class="chiplink">${logo(m,20)}${safe(m.name)}</a>`).join('')}</div></section></div></div>`
 labChange(a)
}

function composition(m){
 if(!m.mix)return ''
 const total=m.mix.reduce((n,[,count])=>n+count,0)
 return `<div class="composition" role="button" tabindex="0" aria-label="${msg("放大查看各层占比")}" data-view="mix"><div class="mixbar" aria-hidden="true">${m.mix.map(([,n],i)=>`<i style="flex:${n}"></i>`).join('')}</div><div class="legend">${m.mix.map(([kind,count])=>`<span>${safe(kind)} ${tex('\\times '+count)}</span>`).join('')}</div><small>${msg("按数量汇总 ")}${total}${msg(" 个")}${m.mixUnit||msg('注意力层')}${msg("，色条表示占比。")}</small></div>`
}
function contextLab(a){
 if(!['kda','dsa','qsa','swa','gqa','gdn','moe'].includes(a.id))return ''
 const moe=a.id==='moe'
 return `<section class="cardbox module"><h3>${ic('calc')}${moe?msg('路由比例实验'):msg('长上下文实验')}</h3><label class="lablabel">${moe?msg('每个 token 选中的专家数'):msg('可见历史长度')}<strong id="dialNum"></strong><input type="range" id="contextDial" min="${moe?0:10}" max="${moe?8:20}" value="${moe?4:17}" step="1"></label><div id="dialOut" aria-live="polite"></div></section>`
}
function labChange(a){
 if(!$('#contextDial'))return
 const n=2**Number($('#contextDial').value),moe=a.id==='moe'
 $('#dialNum').textContent=moe?n:ctx(n)+' tokens'
 const examples={
   kda:[msg('逐位置 KV'),n*2*128,msg('递推矩阵'),128*128,msg('单头 K 和 V 各 128 维，均为 BF16。只比较核心状态，短卷积、额外门控、累加精度和混合层另计。'),'bytes'],
   gdn:[msg('逐位置 KV'),n*2*128,msg('递推矩阵'),128*128,msg('单头 K 和 V 各 128 维，均为 BF16。标量遗忘门不会改变递推矩阵大小，未计卷积等附加状态。'),'bytes'],
   dsa:[msg('全量注意力'),n,msg('主注意力'),Math.min(n,2048),msg('以 DeepSeek V3.2 为例。每次解码的主注意力最多选择 2,048 个位置，索引器仍要扫描 ')+fmt(n)+msg(' 个位置。这里比较读取位置数，不能直接换算为加速比。'),'positions'],
   qsa:[msg('全量注意力'),n,msg('主注意力'),Math.min(n,2048),msg('按 Qwen4 的 4 个位置一组估计。需扫描 ')+fmt(n/4)+msg(' 个分组索引，主注意力选取至多 512 组。这里的序列长度恰好能被 4 整除。'),'positions'],
   swa:[msg('全量注意力'),n,msg('局部滑窗'),Math.min(1024,n),msg('假设窗口大小为 1,024，统计单个局部层的 KV 位置数。混合模型的全局层仍会累积完整历史。'),'positions'],
   gqa:[msg('普通多头 · 32 头'),n*2*32*128,msg('分组查询 · 8 组'),n*2*8*128,msg('示例为 32 个查询头、8 组 KV、头宽 128，按单层单序列 BF16 缓存计算，不计分页和并行复制。'),'bytes'],
   moe:[msg('可选专家'),896,msg('每步路由'),n,msg('以 Kimi K3.1 Pro 的 896 个路由专家为例，默认选中 16 个。另有 2 个共享专家。此比例只描述路由专家，无法直接推算整网激活参数。'),'experts']
 }
 const [n1,v1,n2,v2,desc,unit]=examples[a.id]
 const show=x=>unit==='bytes'?(x*2>=1048576?fmt(x*2/1048576)+' MiB':fmt(x*2/1024)+' KiB'):fmt(x)
 $('#dialOut').innerHTML=[[n1,v1],[n2,v2]].map(([name,v],i)=>`<div class="rankbar"><div>${name}<b>${show(v)}</b></div><i><b style="width:${100*v/v1}%;background:${i?'var(--blue)':'var(--faint)'}"></b></i></div>`).join('')+`<p class="note">${desc}</p>`
}
// An unreported cost must not qualify as a free run.
const pricedRuns = () => aa.models.filter(m=>Number.isFinite(m.cost) && m.cost>=0)
function budgetLab(){
 const list=pricedRuns().sort((a,b)=>a.cost-b.cost)
 const costs=[...new Set(list.map(m=>m.cost))]
 const idx=Math.max(0,costs.filter(c=>c<=1).length-1)
 return `<section class="cardbox module priceLab"><h3>${ic('calc')}${msg("同等预算下，谁的智能指数最高？")}</h3><label class="lablabel">${msg("每项任务的 API 预算上限 ")}<strong id="budgetNum"></strong><input id="budget" type="range" min="0" max="${costs.length-1}" step="1" value="${idx}"></label><div id="budgetOut" aria-live="polite"></div><p class="note">${bilingual('仅比较有任务费用的评测。费用按 AA 每项任务的平均 API 开销计算，不含自托管成本。','Only runs with a reported cost qualify. Each step uses AA’s average API cost per task and excludes self-hosting.')}</p></section>`
}
function budgetResult(){
 const sorted=pricedRuns().sort((a,b)=>b.score-a.score||a.cost-b.cost)
 const limit=[...new Set(sorted.map(m=>m.cost))].sort((a,b)=>a-b)[Number($('#budget').value)]
 $('#budgetNum').textContent=money(limit)
 const pool=sorted.filter(m=>m.cost<=limit)
 $('#budgetOut').innerHTML=[true,false].map(open=>{
 const m=pool.find(r=>r.open===open)
 return `<div class="budgetcard"><span>${open?msg('开放权重'):msg('闭源旗舰')}</span>${m?`<div class="rankname">${logo(m,25)}${ext(m.url,m.name,'benchlink')}</div><b>${m.score}${msg(" 分")}</b> · ${money(m.cost)}${msg(" / 任务")}`:msg('<p>所选预算内暂无收录模型</p>')}</div>`
 }).join('')
}



