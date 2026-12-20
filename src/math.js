const mathCache=new Map()
function tex(source,displayMode=false){
 const key=(displayMode?'d':'i')+source
 if(!mathCache.has(key)){
  try{mathCache.set(key,katex.renderToString(source,{displayMode,throwOnError:true,trust:false,strict:'ignore',maxSize:10,maxExpand:500}))}
  catch(err){console.warn('LaTeX',err.message);return safe(source)}
 }
 return mathCache.get(key)
}
const displayMath=source=>source.split('\n').map(line=>tex(line,true)).join('')
const complexity=v=>/[\u3400-\u9fff]|^No /.test(v)?safe(v):tex(v)
const notation={'512 groups × 4':'512\\;\\text{groups}\\times 4','α':'\\alpha','β':'\\beta','Uᵀk':'U^\\top k','Sᵀq':'S^\\top q','dₖ':'d_k','dᵥ':'d_v','qᵢ':'q_i','n/m':'\\frac nm','Σ(s + qᵢ)²':'\\sum_i(s+q_i)^2','O(nk)':'\\mathcal O(nk)','O(n²)':'\\mathcal O(n^2)','512 组 × 4':'512\\;\\text{组}\\times 4'}
function inlineMath(text){
 const parts=String(text??'—').split(/(\\\(.*?\\\)|Σ\(s \+ qᵢ\)²|512 (?:组|groups) × 4|\d+ × SWA \+ \d+ × (?:NoPE|Full)|[GKhmk] *= *(?:\d+|H)|O\(n(?:k|²)\)|Uᵀk|Sᵀq|dₖ|dᵥ|qᵢ|n\/m|[αβ]|(?<![a-zA-Z0-9._-])[a-zA-Z](?![a-zA-Z0-9._-]))/g)
 return parts.map((str,i)=>i%2&&!(locale==='en'&&/^[aAI]$/.test(str))?tex(notation[str]??(str.startsWith('\\(')?str.slice(2,-2):str.replace(/× (\w+)/g,'\\times\\mathrm{$1}'))):safe(str)).join('')
}
const labels={'Sₜ₋₁':'S_{t-1}','Sₜ':'S_t','β k':'\\beta k','v − Uᵀk':'v-U^\\top k','Σ gᵢ Fᵢ':'\\sum_i g_i F_i','Σ aᵢ cᵢ':'\\sum_i a_i c_i','KV₁':'\\mathrm{KV}_1','KV₂':'\\mathrm{KV}_2','Wᴰ':'W^D','G/H = ⅓':'G/H=1/3','S′':"S'",'×':'\\times','S + Q1':'S+Q_1','S + Q2':'S+Q_2','S  ·  Q1  ·  Q2':'S\\;\\cdot\\;Q_1\\;\\cdot\\;Q_2'}
function mathLabel(x,y,text,color,size){
 const src=labels[text]||notation[text]||(/^[a-zA-Z]( = \d)?$/.test(text)?text:/^Δ\d$/.test(text)?'\\Delta_'+text[1]:'')
 if(!src)return ''
 return `<foreignObject x="${x-50}" y="${y-size*1.4}" width="100" height="${size*2}" pointer-events="none"><div xmlns="http://www.w3.org/1999/xhtml" class="svgmath" style="font-size:${size*.84}px;color:${color}">${tex(src)}</div></foreignObject>`
}


