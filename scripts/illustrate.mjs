// Reuse the web application's SVG drawing primitives so previews match the product.
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const source = readFileSync('src/diagrams.js', 'utf8')
const logo = readFileSync('src/index.html','utf8').match(/<svg viewBox="0 0 36 36"[^>]*>.*?<\/svg>/)[0]
const { heroArt, processSVG } = runInNewContext(source + '\n;({heroArt,processSVG})', {
  msg: s=>s,
  logoSVG: () => logo.replace('width="34" height="34"','width="1em" height="1em"'),
  mathLabel: () => ''
})
const shell = (title, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}" font-family="Helvetica Neue,Arial,sans-serif">
<title>${title}</title>
${body}
</svg>`
const hero = heroArt({},0).replace('<svg ', '<svg x="520" y="4" width="835" height="360" ')
writeFileSync('docs/openatlas.svg',shell('OpenAtlas · Open-weight LLMs for inference and training',354,`
<defs>
 <radialGradient id="bg" cx=".75" cy=".6" r=".72"><stop stop-color="#1553bf"/><stop offset=".49" stop-color="#0b2b68"/><stop offset="1" stop-color="#08162e"/></radialGradient>
 <linearGradient id="shade"><stop stop-color="#08162e"/><stop offset="1" stop-color="#08162e" stop-opacity="0"/></linearGradient>
 <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".84" fill="#89bffa" opacity=".25"/></pattern>
 <clipPath id="rounded"><rect width="1200" height="354" rx="24"/></clipPath>
</defs>
<g clip-path="url(#rounded)">
<rect width="1200" height="354" fill="url(#bg)"/>
<rect width="1200" height="354" fill="url(#dots)"/>
${hero.replace(/[ \t]+$/gm,"")}
<rect x="510" width="202" height="354" fill="url(#shade)"/>
<g transform="translate(62 50)">${logo}</g>
<text x="110" y="76" font-weight="600" font-size="18" letter-spacing="3.2" fill="#bcd8ff">ZHUYUE AI</text>
<text x="59" y="180" font-weight="700" font-size="88" letter-spacing="-4.1" fill="#ffffff">OpenAtlas</text>
<text x="64" y="235" font-size="28" fill="#e0eeff">Open-weight language models</text>
<text x="64" y="278" font-size="25" fill="#8fbbff">Architecture, inference &amp; training</text>
</g>`))
const panels = [
 ['Index the prefix','Score historical positions'],
 ['Select top-k','Keep the highest scores'],
 ['Sparse attention','Read selected keys and values']
]
const dsa = panels.map(([title, detail], i) => `<g transform="translate(${24 + i*390} 84)">
 <rect width="372" height="284" rx="16" fill="#fff" stroke="#d9e4f1"/>
 <text x="24" y="40" font-size="24" font-weight="600" fill="#142752">${title}</text>
 <text x="24" y="69" font-size="18" fill="#506788">${detail}</text>
 ${processSVG('dsa',i).replace('<svg ', '<svg x="22" y="79" width="328" height="194" ')}
</g>`).join('')
writeFileSync('docs/dsa.svg',shell('DeepSeek Sparse Attention, illustrated with four candidates selected from twelve',392,`
<rect width="1200" height="392" fill="#f3f7ff" rx="22"/>
<text x="30" y="52" font-size="30" font-weight="700" fill="#142752">DeepSeek Sparse Attention</text>
<text x="1167" y="50" text-anchor="end" font-size="19" fill="#466188">Illustration · 12 positions · k = 4</text>
${dsa}`))

// Link each bubble to its checkpoint when the README map opens as standalone SVG.
const data = JSON.parse(readFileSync('src/data.json','utf8'))
const charts = ['land','plots'].map(file=>readFileSync('src/'+file+'.js','utf8')).join('\n')
const { mapPlot, atlasScale } = runInNewContext(charts+'\n;({mapPlot,atlasScale})', {
  msg: s=>s,
  models:data.models, pretty:m=>m.name,
  score:m=>data.aa.models.find(a=>a.id===m.id),
  safe:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),
  params:n=>n>=1000?n/1000+'T':n+'B'
})
const world = mapPlot(data.models,'total')
  .replace(/<g role="button"[^>]*data-id="([a-z0-9-]+)"[^>]*>[\s\S]*?<\/g>\s*<\/g>/g, (dot,id)=>{
    const model=data.models.find(m=>m.id===id)
    const label=model.name+' · '+model.total+'B · '+model.date
    return `<a href="https://oss-llm.zhuyue.io/#model/${id}"><title>${label}</title>${dot}</a>`
  })
  .replace(/ (?:data-(?:at|id)|tabindex|role|aria-label|aria-hidden)="[^"]*"/g,'')
  .replace('<svg ', '<svg x="0" y="0" width="1200" height="502" ')
const legend = [...atlasScale,[0,'No score','#8192ac']].map(([,label,ink],i)=>
  `<g transform="translate(${252+i*148} 534)"><circle r="8" fill="${ink}"/><text x="16" y="6" fill="#d2e4ff" font-size="18">${label.replace('<','&lt;')}</text></g>`
).join('')
writeFileSync('docs/evolution.svg',shell('OpenAtlas · Model releases by country, bubble area by total parameters, color by Intelligence Index',570,`
<style>a:hover .at-halo,a:focus .at-halo{opacity:1}</style>
<defs><clipPath id="map-frame"><rect width="1200" height="570" rx="22"/></clipPath></defs>
<g clip-path="url(#map-frame)">
  <rect width="1200" height="570" fill="#06122a"/>
  ${world}
  <text x="40" y="541" fill="white" font-weight="600" font-size="20">AA Index v${data.aa.version}</text>
  ${legend}
</g>`))
