// A chapter follows one operation type. Layer positions always come from the
// published stack. Glyphs show data flow, not measured activations.
function signalGlyph(kind,m) {
  const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const cyan='#44e2d3',blue='#699fff',violet='#bf9dff',gold='#ffbd69',dim='#304a70'
  const cell=(x,y,w,h,color,opacity=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(2,w/4)}" fill="${color}" opacity="${opacity}"/>`
  const path=(d,color=blue)=>`<path d="${d}" stroke="${color}" opacity=".45"/><path d="${d}" class="signal" stroke="${color}"/>`
  const grid=(x,y,n,k,p,fn)=>series(n*k,i=>cell(x+i%n*p,y+Math.floor(i/n)*p,p-2,p-2,...fn(i%n,Math.floor(i/n))))
  const vector=(x,color)=>grid(x,10,1,6,10,(_,i)=>[color,1-i*.115])
  const spread=(n,fn)=>series(n,i=>fn(13+i*154/(n-1),i))
  const selected=i=>[1,4,5,9].includes(i)
  let body=''
  if(kind==='experts'){
    // Exactly one cell per routed expert, exactly top-k highlights. IDs are illustrative.
    const n=m.experts, cols=Math.ceil(Math.sqrt(n*2.55)), rows=Math.ceil(n/cols)
    const gap=Math.min(158/cols,63/rows)
    const chosen=new Set(Array.from({length:m.topk},(_,i)=>Math.floor(n*(i+.47)/m.topk)))
    body=series(n,i=>cell((180-cols*gap)/2+i%cols*gap,(80-rows*gap)/2+Math.floor(i/cols)*gap,gap*.78,gap*.78,chosen.has(i)?gold:dim))
  }else if(kind==='score'||kind==='select'||kind==='pool'){
    body=spread(12,(x,i)=>{
      const active=selected(i),h=active?31+i%3*6:5+(i*13)%17
      const color=active?gold:blue
      if(kind==='pool')return cell(x-5,8,10,11,blue)+path(`M${x} 20 L${34+56*Math.floor(i/4)} 53`,cyan)+(i%4?'':cell(21+56*(i/4),53,26,14,cyan))
      if(kind==='score')return cell(x-4,55-h,8,h,color,active?1:.6)+cell(x-4,60,8,7,color)
      return cell(x-5,11,10,16,active?cyan:dim)+(active?path(`M${x} 28 Q${x} 48 90 55`,cyan):'')
    })+(kind==='select'?cell(69,54,42,13,cyan):'')
  }else if(kind==='mask'||kind==='window'||kind==='bidirectional'){
    body=grid(57,7,8,8,8,(x,y)=>[kind==='bidirectional'?(x<4?blue:y>=4&&Math.floor(x/2)===Math.floor(y/2)?cyan:dim):x>y?dim:kind==='window'&&y-x>=3?dim:blue])
  }else if(kind==='merge'||kind==='split'||kind==='group'){
    body=spread(8,(x,i)=>{
      const j=kind==='group'?Math.floor(i/4):0
      const dest=kind==='group'?46+j*88:90
      const color=j?violet:cyan
      const from=kind==='split'?58:21,to=kind==='split'?21:58
      return cell(x-7,from-7,14,14,color,.45+.07*i)+path(`M${x} ${from} Q${x} 40 ${dest} ${to}`,color)
    })+(kind==='group'?cell(28,54,36,13,cyan)+cell(116,54,36,13,violet):cell(68,kind==='split'?13:53,44,14,gold))
  }else if(kind==='kv'||kind==='latent'){
    body=series(6,i=>cell(18,6+i*12,kind==='latent'?89:69,9,blue,.4+.1*i)+cell(kind==='latent'?111:92,6+i*12,kind==='latent'?51:69,9,cyan,.9-.1*i))
  }else if(kind==='write'||kind==='read'||kind==='decay'||kind==='scalar'){
    const dot=kind==='write',read=kind==='read'
    body=vector(16,read?violet:cyan)+path('M27 39 H55')+
      grid(57,8,6,6,11,(x,y)=>[dot&&(x===3||y===2)?gold:read?cyan:blue,dot||read?.4+.15*((x*3+y)%5):kind==='decay'?.25+.14*y:.55])+
      path('M124 39 H153',cyan)+vector(155,read?cyan:gold)
  }else if(kind==='depth'){
    body=series(5,i=>cell(13,6+i*14,55,9,blockColors[i%3])+path(`M69 ${10+i*14} Q115 ${10+i*14} 140 39`,blockColors[i%3]))+cell(142,23,23,32,cyan)
  }else{
    body=vector(11,cyan)+path('M22 40 H41')+grid(43,9,10,7,9,(x,y)=>[x%3===0?violet:blue,.34+((x*7+y*3)%6)*.12])+path('M135 40 H158',cyan)+vector(159,gold)
  }
  return `<svg viewBox="0 0 180 80" aria-hidden="true" fill="none" stroke-width="1.6">${body}</svg>`
}

function backbonePanel(m,frame) {
  const s=m.stack
  const {nodes,positions,caption,shortcut}=frame
  const indexes=new Set(positions)
  const strip=[...s.order].map((k,i)=>`<i style="--cell:${blockColors[+k]}" class="${indexes.has(i)?i===frame.selected?'hit here':'hit':''}"></i>`).join('')
  const prefix=positions.length?layerNumber(s,indexes.has(frame.selected)?frame.selected:positions[0]):m.name
  const scope=positions.length>1?prefix+bilingual(' · 同类共 '+positions.length+' 处',' · '+positions.length+' matches'):prefix
  return `<div class="blueprint"><div class="bp-inner">
    <div class="bp-scope"><strong>${safe(scope)}</strong><span>${s.order.length} ${safe(s.unit)}</span></div>
    <div class="bp-strip" aria-hidden="true">${strip}</div>
    <div class="bp-chain">${nodes.map(([title,value,shape],i)=>`<div class="bp-node" style="--phase:${i}"><small>0${i+1}</small>
      ${signalGlyph(shape,m)}<div><b>${safe(title)}</b><span>${safe(value)}</span></div></div>`).join('')}</div>
    <div class="bp-skip"><span>${safe(shortcut)}</span></div>
    <div class="bp-caption">${inlineMath(caption)}</div>
  </div></div>`
}

function modelFrames(m,selected=-1){
  const t=bilingual, s=m.stack, c=s.config||{}, d=fmt(m.hidden)
  const frames=[]
  const hyper=c.enable_ihc?'iHC':'mHC'
  const residual=c.hc_mult?`${hyper} · ${c.hc_mult} ${t('路残差流','residual streams')}`:
    (c.attn_res_block_size||c.n_layers_per_attn_res_block)?'AttnRes · '+t('跨层读出','depth mixing'):t('残差路径 · 示意','Residual path · schematic')
  const add=(tab,title,nodes,positions,note,math='',guide='',caption='',shortcut=residual)=>{
    const f={tab,title,selected,positions,nodes,type:m.name,note,math,guide,duration:9000,
      caption:caption||t('色带对应主干层序，矩阵示意数据流。','The strip follows the stack. Matrices illustrate data flow.'),shortcut}
    f.html=backbonePanel(m,f)
    frames.push(f)
  }
  const size=s.order.length+' '+s.unit
  const decision=m.arch.includes('decision')
  const vocab=c.vocab_size?fmt(c.vocab_size)+' vocab':t('词元嵌入','Token embeddings')
  const input=t('输入投影','Embedding')
  const end=decision?t('选项打分','Score options'):t('输出投影','Output head')
  add(t('全景','Overview'),t('从输入表示到模型输出','From token embeddings to outputs'),[
    [input,vocab,'project'],[size,d+t(' 维隐藏状态',' hidden units'),'depth'],
    [end,decision?t('判定位置','Decision positions'):t('词表分数','Vocabulary logits'),'score']
  ],[],s.caption,'','',m.attention,t('主干概览 · 按组件展开','Backbone overview · by component'))
  const ff={D:[],M:[]}
  const where=kind=>[...s.order].flatMap((k,i)=>+k===kind?[i]:[])
  s.kinds.forEach(([name,id],kind)=>{
    const pos=where(kind)
    if(!pos.length)return
    if(id==='moe'||name==='Dense'){ff[id?'M':'D']=pos;return}
    const a=getA(id)
    const ref=a?.id||''
    const tab=id==='dsa'&&s.kinds.filter(v=>v[1]==='dsa').length>1?name:id==='csa2'?name:id==='csa'?name:id==='gqa'?name:a?.name||name
    const head=t(' 头',' heads')
    const width=t(' 维',' dim')
    const cache=t('缓存','Cache')
    const read=t('加权读取','Weighted read')
    const win=c.sliding_window||c.local_attention_window||c.sliding_window_size
    let nodes,note=a?.steps[1].detail||m.mechanism,math=a?.math||'',caption=''
    if(['kda','gdn','gdp'].includes(id)){
      const lin=c.linear_attn_config||{}
      const gate=id==='kda'?t('逐通道衰减','Channel decay'):t('逐头衰减','Head decay')
      const heads=lin.num_heads||c.gdp?.n_qk_heads
      const qk=heads?heads+head:c.linear_num_key_heads?`${c.linear_num_key_heads} QK · ${c.linear_num_value_heads} V`:t('门控投影','Gated projections')
      const conv=lin.short_conv_kernel_size||c.gdp?.conv_kernel_size||c.linear_conv_kernel_dim||c.short_conv_kernel_size
      const key=lin.head_dim||c.gdp?.qk_head_dim||c.linear_key_head_dim
      const value=lin.head_dim||c.gdp?.v_head_dim||c.linear_value_head_dim
      nodes=[[gate,qk,id==='kda'?'decay':'scalar'],[t('写入预测差','Write delta'),c.gdp?c.gdp.num_householder+t(' 次修正',' updates'):t('按键方向修正','Key direction'),'write'],[t('读取新状态','Read state'),key&&value?`K ${key} · V ${value}`:t('固定状态','Fixed state'),'read']]
      caption=[conv?'Conv1D · '+t('核宽 ','kernel ')+conv:'',t('递推状态大小不随上下文长度增长','Recurrent state size is independent of context length')].filter(Boolean).join('   /   ')
      note=a.steps[0].detail+' '+a.steps[1].detail
    }else if(id==='mamba2'){
      nodes=[[t('输入控制','Input controls'),c.mamba_num_heads+head,'scalar'],[t('更新状态','Update state'),'SSM · '+c.ssm_state_size,'write'],[t('状态读出','Read state'),c.mamba_head_dim+width,'read']]
      note=a.steps[2].detail
    }else if(id==='dsa'||name==='IndexPool'){
      const reuse=kind===1&&s.kinds[0][1]==='dsa'
      const k=c.dsa_config?.index_topk||c.index_topk||c.dsa?.topk||m.indexTopK
      const heads=c.dsa_config?.index_num_heads||c.index_n_heads||c.dsa?.n_heads
      const gated=name.includes('Gated')||m.attention.includes('Gated DSA')
      nodes=[[reuse?t('复用索引','Reuse indices'):name==='IndexPool'?name:t('索引打分','Index scoring'),reuse?t('跨层共享','Shared selection'):heads?heads+head:'Index',reuse?'kv':'score'],
        [t('选中位置','Selected positions'),k?'Top '+fmt(k):'Top-k','select'],[gated?t('门控读出','Gated output'):read,c.kv_lora_rank?'KV rank '+c.kv_lora_rank:fmt(parseInt(m.heads,10))+t(' 查询头',' queries'),'read']]
      note=reuse?t('沿用上游选出的历史位置。当前层仍会重新计算查询与注意力权重。','Reuse the upstream positions. The current layer still computes its own queries and attention weights.'):name==='IndexPool'?m.mechanism:a.steps[0].detail+' '+a.steps[2].detail
      caption=t('只读取入选的 KV，后续查询仍需要保留历史。','Gather selected KV only. Future queries still need searchable history.')
      if(reuse)math=math.split('\n').at(-1)
    }else if(id==='ling-csa'){
      const size=c.index_compress_ratio
      nodes=[[t('加权池化','Weighted pool'),size+' tokens','pool'],
        [t('按组选取','Select groups'),'Top '+fmt(c.index_topk/size),'select'],
        [t('读取原始位置','Read positions'),fmt(c.index_topk)+t(' + 尾部',' + tail'),'read']]
      note=a.steps[1].detail+' '+a.steps[2].detail
      caption=c.index_n_heads+head+' · MLA rank '+c.kv_lora_rank
    }else if(id==='msa'||id==='qsa'){
      const sparse=c.sparse_attention_config
      const count=sparse?.sparse_topk_blocks||c.indexer_budget/c.indexer_compress_ratio
      const block=sparse?.sparse_block_size||c.indexer_compress_ratio
      nodes=[[sparse?t('块内最大值','Block maximum'):t('组内均值','Mean key'),block+' tokens','pool'],[t('按组筛选','Select groups'),'Top '+count,'select'],[read,fmt(count*block)+' tokens','merge']]
      note=a.steps[1].detail+' '+a.steps[2].detail
      caption=sparse?t('每个 KV 组独立选块，始终包含当前块。','Each KV group selects its own blocks, including the current one.'):t('未成组的尾部另计。','Incomplete tail positions are read separately.')
    }else if(id==='csa'||id==='csa2'){
      const hca=name==='HCA',ced=id==='csa2'
      if(ced){
        nodes=kind?[[t('编码器 KV','Encoder KV'),t('跨层共享','Shared KV'),'kv'],[t('候选重排','Rerank'),'Top '+fmt(m.indexTopK),'select'],[t('局部窗口','Local window'),win+' tokens','window']]:
          [[t('局部注意力','Local attention'),'1 – 2','window'],[t('压缩历史','Compress KV'),'3 – 20 · 2 → 1','pool'],[t('全局 KV','Global KV'),c.index_n_heads+t(' 索引头',' index heads'),'kv']]
        caption=kind?t('解码激活 16B，使用编码器输出构造的全局 KV。','16B active in decode. Global KV comes from encoder outputs.'):t('预填充激活 8B，多数提示词可跳过解码器。','8B active in prefill. Most prompt tokens skip the decoder.')
      }else nodes=[[t('压缩历史','Compress KV'),hca?'128 → 1':'4 → 1','pool'],
        [hca?t('全局读出','Read all'):t('稀疏读出','Sparse read'),hca?t('全部摘要','All summaries'):'Top '+fmt(m.indexTopK),hca?'merge':'select'],
        [t('合并滑窗','Merge window'),win+' tokens','window']]
      note=a.steps[hca||ced&&kind?1:0].detail+' '+a.steps[2].detail
      if(!ced)math=math.split('\n')[hca?1:0]
    }else if(id==='mla'){
      nodes=[[t('联合降维','Project down'),'Rank '+c.kv_lora_rank,'merge'],[cache,t('潜向量与位置','Latent + position'),'latent'],[read,fmt(parseInt(m.heads,10))+head,'read']]
      note=a.steps[0].detail+' '+a.steps[2].detail
    }else if(id==='decision'){
      nodes=[[t('共享证据','Shared evidence'),ctx(m.context)+' tokens','kv'],[t('问题隔离','Question mask'),t('双向读取','Bidirectional'),'bidirectional'],[t('并行打分','Parallel scoring'),t('判定位置','Decision positions'),'score']]
      note=a.steps[1].detail+' '+a.steps[2].detail
    }else{
      const local=id==='swa',chunked=m.id==='llama-4-maverick'&&kind===0
      const kv=(!local&&c.num_global_key_value_heads)||c.num_key_value_heads||m.kv
      const hd=(!local&&c.global_head_dim)||c.head_dim
      const q=local?(c.swa_num_attention_heads||(m.id==='hy4-flash'?64:m.heads)):m.heads
      const part=local?fmt(win)+' tokens':chunked?'8,192 tokens':t('可见历史','Visible prefix')
      nodes=[[t('投影查询','Query heads'),q+' Q','split'],[local?t('窗口掩码','Window mask'):chunked?t('分块掩码','Chunk mask'):t('因果掩码','Causal mask'),part,local||chunked?'window':'mask'],[read,Number.isFinite(kv)?kv+' KV':t('历史 KV','Cached KV'),'group']]
      caption=hd?t('注意力头宽度 ','Head width ')+hd+'  ·  '+name:name
      note=chunked||!a?m.mechanism:a.steps[0].detail+' '+a.steps[1].detail
      if(chunked||!a||!local&&c.num_global_key_value_heads)math=''
    }
    add(tab,name+' · '+(a?.name&&!name.includes(a.name)?a.name:t('计算路径','Data flow')),nodes,pos,note,math,ref,caption)
  })
  if(m.arch.includes('elr')){
    const elr=getA('elr')
    const positions=Array.from({length:c.n_recurrent_layers},(_,i)=>c.n_input_layers+i)
    add('ELR',elr.title,[
      [t('输入段','Input'),c.n_input_layers,'read'],
      [t('共享段','Shared block'),c.n_recurrent_layers+' × 1–'+c.n_recurrent_loops,'depth'],
      [t('输出段','Output'),c.n_output_layers,'merge']
    ],positions,elr.steps[2].detail,elr.math,elr.id,elr.steps[1].detail)
  }
  if(c.loop_layers){
    const loop=getA('loop')
    const positions=Array.from({length:c.loop_layers},(_,i)=>c.loop_prelude_layers+i)
    const executed=c.loop_prelude_layers+c.loop_layers*c.loop_cycles+c.loop_coda_layers
    add('Loop',loop.title,[
      [t('共享层','Shared layers'),(positions[0]+1)+'–'+(positions.at(-1)+1)+' × '+c.loop_cycles,'depth'],
      [t('复用首轮索引','First-pass indices'),'Top '+fmt(c.index_topk),'select'],
      [t('本轮滑窗','Local window'),c.loop_swa_window+' tokens','window']
    ],positions,loop.steps[2].detail,loop.math,loop.id,executed+t(' 次层计算，色带标出重复段。',' layer evaluations. The strip marks the repeated block.'))
  }
  if(c.dfly_target_kv_layers){
    const sources=c.dfly_target_kv_layers
    add('DFly2.1',t('草稿网络如何复用稀疏缓存','How the drafter shares sparse KV'),[
      [t('主干缓存','Backbone KV'),sources.map(i=>i+1).join(' · '),'kv'],
      [t('共享索引','Shared indices'),'Top '+fmt(c.dfly_target_index_topk),'select'],
      [t('草稿网络','Drafter'),c.dfly_num_hidden_layers+t(' 层',' layers'),'depth']
    ],sources,m.inference,getA('dfly').math,'dfly',t('色带仅标出主干中的缓存来源。','The strip marks cache sources in the backbone only.'))
  }
  if(c.kv_source_layer_ids){
    const group=c.kv_source_layer_ids
    const reindex=c.index_source_layer_ids.filter(i=>!group.includes(i))
    const reuse=[...s.order].flatMap((_,i)=>c.compress_ratios[i]&&!c.index_source_layer_ids.includes(i)?[i]:[])
    add('CSA2',t('全局缓存和索引从哪里来','Where global KV and indices originate'),[
      ['Full',group.map(i=>i+1).join(' · '),'kv'],['Reindex',reindex.map(i=>i+1).join(' · '),'score'],['Reuse',reuse.length+t(' 层',' layers'),'select']
    ],group,t('按从 1 开始的层号，3、9、15、21 层生成全局 KV 和索引。25、29、33、37 层重新计算索引。其余使用压缩历史的层复用检索结果。每层仍保留自己的局部窗口。','Numbering from one, layers 3, 9, 15 and 21 source global KV and indices. Layers 25, 29, 33 and 37 refresh indices. Remaining compressed-history layers reuse the selection. Each layer retains its own local window.'),getA('csa2').math,'csa2',t('色带高亮 KV 来源层，前两层仅使用滑窗。','The strip marks KV sources. The first two layers use only the window.'),t('跨层共享全局 KV','Shared global KV'))
    add('Engram',t('按词元片段查询条件记忆','Conditional memory lookup'),[
      [t('连续片段','Token spans'),t('最长 ','Up to ')+c.engram_max_ngram_size+' tokens','pool'],
      [t('条件查表','Memory lookup'),c.engram_n_heads+t(' 头',' heads'),'select'],
      [t('读出特征','Read features'),c.engram_head_dim+t(' 维 / 头',' per head'),'merge']
    ],c.engram_layer_ids,t('第 2、15 层加入 Engram 条件记忆。容量规划时将查表权重和每次实际读取的特征分开，长序列还需另外预算 KV。','Layers 2 and 15 use Engram conditional memory. Distinguish table residency from the values actually read. Budget long-context KV separately.'),'','',t('查表路径示意，独立于稀疏注意力。','Illustrative lookup path, separate from sparse attention.'),t('条件记忆分支','Memory branch'))
  }

  if(s.ffn)[...s.ffn].forEach((v,i)=>ff[v].push(i))
  const width=c.dense_intermediate_size||c.intermediate_size||c.hidden_dim
  if(ff.D.length||m.type==='Dense'){
    const positions=ff.D.length?ff.D:[...s.order].map((_,i)=>i)
    add('Dense',t('稠密前馈网络','Dense feed-forward'),[
      [t('输入','Input'),d,'read'],[t('中间投影','Intermediate'),width?fmt(width):'FFN','project'],[t('回投主干','Project back'),d,'merge']
    ],positions,t('每个词元都经过相同的前馈权重。中间表示经过非线性变换，再投影回主干维度。','Every token uses the same feed-forward weights. A nonlinear transformation precedes the projection back to the residual width.'),'y=W_{\\mathrm{down}}\\,f_{\\mathrm{FFN}}(x)')
  }
  if(m.type==='MoE'&&m.experts&&m.topk){
    const expert=c.moe_intermediate_size||c.moe?.expert_hidden_dim||m.expertIntermediate
    const latent=c.routed_expert_hidden_size||c.moe_latent_size||c.moe?.expert_latent_dim
    const share=m.shared?m.shared+t(' 个共享专家',' shared experts'):t('加权合并','Weighted sum')
    const side=[c.n_group>1&&c.topk_group?`${c.topk_group} / ${c.n_group} ${t('组','groups')}`:'',latent?t('路由输入 ','Routed width ')+fmt(latent):'',expert?t('专家中间维度 ','Expert FFN ')+fmt(expert):''].filter(Boolean)
    const note=t('每格代表一个路由专家。亮格数量对应单个词元选中的专家数，位置仅作示意。','Each square represents one routed expert. The highlighted count matches a single token’s fan-out. Expert identities are illustrative. ')+(m.shared?t('共享专家另行计算并合入主干。','Shared experts run separately and join the output.'):t('按路由权重合并各个专家的输出。','Combine expert outputs using routing weights.'))
    add('MoE',t('路由、分发与合并','Route, dispatch and combine'),[
      [t('路由打分','Router scores'),fmt(m.experts)+t(' 个候选',' candidates'),'score'],
      [t('激活专家','Active experts'),m.topk+' / '+m.experts,'experts'],[t('聚合输出','Combine'),share,'merge']
    ],ff.M,note,getA('moe').math.split('\n').slice(0,m.shared?2:1).join('\n'),'moe',side.join('  ·  '))
  }
  const res=t('残差','Residual')
  const attn=c.attn_res_block_size||c.n_layers_per_attn_res_block
  const residualNote=attn?t('跨深度读取早期表示，学习各条残差路径的权重。下方公式示意加权读出，具体分块以配置为准。','Attend to earlier representations across depth. The equation sketches a weighted read. The config defines block boundaries.'):
    c.hc_mult?t('多个残差流携带不同的表示。层内计算前后会在流之间混合信息，下式仅表示残差流的形状。','Multiple streams carry representations. Mixing combines them around the layer computation. The formula gives only the stream shape.'):
    t('示意残差旁路如何保留输入并合入子层更新。图中省略归一化、门控和缩放，具体顺序见原始实现。','The residual bypass preserves input while incorporating the update. Normalization, gating and scaling are omitted. See the implementation for exact ordering.')
  add(res,res+' · '+t('跨深度传递','Across depth'),[
    [t('保留输入','Retain input'),d,'split'],[attn?'AttnRes':c.hc_mult?hyper:t('子层变换','Sublayer'),attn?'Block · '+attn:c.hc_mult?c.hc_mult+t(' 路',' streams'):m.type,'depth'],[t('合入主干','Combine'),d,'merge']
  ],[],residualNote,attn?'h=\\sum_i a_i h_i':c.hc_mult?'H\\in\\mathbb{R}^{'+c.hc_mult+'\\times '+m.hidden+'}':'h_{\\mathrm{out}}=h_{\\mathrm{in}}+F(h_{\\mathrm{in}})')
  if(m.arch.includes('hydra')){
    const a=getA('hydra')
    add('Hydra',a.title,[[t('单一策略','One policy'),m.name,'split'],[t('上下文','Contexts'),t('独立缓存','Separate caches'),'kv'],[t('证据汇总','Collect evidence'),t('提交答案','Submit answer'),'merge']],[],a.steps[1].detail,a.math,'hydra',a.steps[0].detail,t('智能体并行','Agent parallelism'))
  }
  return frames
}
