const $=id=>document.getElementById(id),ST=$('stage'),DL=$('dialog'),P=$('panel'),KEY='swift.cinema/01332/v1';
const num=n=>n.toLocaleString('en-US'),money=n=>(n<0?'−':'')+'¥'+num(Math.abs(n)),sg=n=>(n>0?'+':'')+n,hex=n=>String(n).padStart(2,'0');
let rounds=[],s=initial(),stats=[],plan=basePlan(0),buy=[false,false],active=3,trail=[],dragFrom=null,tipTimer,canSave=true,inbox;
const msg=(t)=>{clearTimeout(tipTimer);let x=$('toast');x.textContent=t;x.classList.add('show');tipTimer=setTimeout(()=>x.classList.remove('show'),3100)};
function pack(){return JSON.stringify({version:1,rounds,plan,buy})}
function save(){
 try{if(!canSave)throw Error();localStorage.setItem(KEY,pack());$('write').textContent='进度已保存在本机'}
 catch(e){$('write').textContent='请用「存档 → 导出」保留进度'}
}
function use(a){({s,stats,rounds,plan,buy}=a);active=s.end?null:(s.day===2?0:3);trail=[]}
function boot(){
 try{let t=localStorage.getItem(KEY);if(t)use(unpack(t))}
 catch(e){canSave=false;msg('无法读取存档。可导入备份或新开一局。')}
 view();save()
}
function dialog(title,body,tag='SWIFT CINEMA'){
 P.innerHTML='<div class="dh"><div><small>'+tag+'</small><h2 id="dialogtitle">'+title+'</h2></div><button class="round" data-c="close" aria-label="关闭">×</button></div>'+body;
 if(!DL.open)DL.showModal();DL.scrollTop=0;P.querySelector('button').focus()
}
function drawStats(d){
 let w=W[d];
 return `<section class="bill">
 <div class="panorama"><img src="${matchMedia('(prefers-reduced-motion: reduce)').matches?ART.still:ART.cinema}" alt="晚霞下的雨燕影院和高架列车"><div class="sky"><small>第 ${hex(d+1)} 夜 &nbsp; / &nbsp; ${w[0]}</small><h1>${w[1]}</h1><p>${w[2]}</p><strong>《${F[w[3]].title}》 需求 +${Math.round((w[4]-1)*100)}%</strong></div><div class="dates">${W.map((a,i)=>'<i class="'+(i===d?'today':i<d?'past':'')+'">'+(i<d?'✓':a[0][1])+'</i>').join('')}</div></div>
 <div class="score"><small>七夜续约 &nbsp; / &nbsp; 最后一天同时达成</small>
 ${[['现金',s.cash,D.goal],['口碑',s.rep,D.minRep],['人次',s.heads,D.minAudience]].map(([title,x,goal],i)=>'<div><b>'+title+'</b><span><i style="width:'+clip(100*x/goal,0,100)+'%"></i></span><em>'+num(x)+' <small>/ '+num(goal)+'</small></em></div>').join('')}
 </div></section>`
}
function card(f){
 let k=f.id;return `<button draggable="true" class="film" data-c="film" data-i="${k}" aria-pressed="${active===k}" aria-label="${f.title}，${f.kind}，时长${f.mins}分钟，场租${f.fee}元"><img draggable="false" src="${ART['art-'+k]}" alt=""><span class="genre">${f.kind}</span>${W[s.day][3]===k?'<span class="hot">★</span>':''}<span class="ft">${f.title}<small>${f.mins}′ · ¥${f.fee}</small></span></button>`
}
function detail(){
 let f=F[active];return f?`<div class="detail"><span>「${f.title}」</span> ${f.demand.map((x,k)=>['午','昏','晚'][k]+' '+Math.round(x*100)+'%').join('　')}</div>`:'<div class="detail">点选影片查看分时需求</div>'
}
function action(c,i,v,label,cls=''){return '<button class="'+cls+'" data-c="'+c+'" data-i="'+i+'" aria-label="'+label+'" title="'+label+'">'+v+'</button>'}
function ticket(i,x){
 let {r,t}=slot(i),sh=x.shows.find(v=>v.i===i),a=plan[i],f=a&&F[a[0]],h=clock(t),block='';
 if(!a&&active!==null){let q=copy(plan);q[i]=[active,32];block=invalid(q)}
 if(!a)return `<div class="ticket vacancy ${block?'blocked':''}" data-slot="${i}"><button data-c="slot" data-i="${i}" aria-label="${r.name} ${h} 空场"><b>${h}</b><strong>${block?'−':'＋'}</strong><span>${block?'档期冲突':'加入排片'}</span><small>${active!==null?F[active].title:'先选一张海报'}</small></button></div>`;
 return `<div class="ticket" draggable="true" data-slot="${i}">
 <button data-c="slot" data-i="${i}" class="tc" aria-label="${r.name} ${h} ${f.title}，点击替换或查看">
 <img draggable="false" src="${ART['art-'+f.id]}" alt=""><b>${h} <em>— ${clock(t+f.mins)}</em></b><strong>${f.title}</strong></button>
 ${action('remove',i,'×','移除 '+h+' '+f.title,'clear')}
 <div class="occupancy"><span><i style="width:${100*sh.count/r.seats}%"></i></span>${sh.count} / ${r.seats}</div>
 <div class="rate">${action('down',i,'−','降低 '+h+' 票价')}<b>¥${sh.p}</b>${action('up',i,'＋','提高 '+h+' 票价')}</div></div>`
}
function line(a,b,cls=''){return '<div class="line '+cls+'"><span>'+a+'</span><b>'+b+'</b></div>'}
function cash(x){return line('总票房',money(x.gross))+line('影院分账 55%',money(x.take))+line('小卖部净收入',money(x.bonus))+line('租片费',money(-x.fees))+line('每日固定成本',money(-D.cost))+line('今日改造',money(-x.upgrade))+line('当日净变动',(x.profit>0?'+':'')+money(x.profit),'net')}
function view(){
 let d=Math.min(s.day,6),banner=drawStats(d),last=ST.querySelector('.bill');
 let id=s.day+'/'+s.cash+'/'+s.rep+'/'+s.heads;
 if(!last||last.dataset.id!==id){
  ST.innerHTML=banner+'<div id="swap"></div>';ST.querySelector('.bill').dataset.id=id
 }
 let area=$('swap');
 if(s.end){area.innerHTML=finish();return}
 let x=day(s,plan,buy);
 area.innerHTML=`<div class="desk">
 <section class="shelf"><div class="cap"><h2>片库</h2><button data-c="charts">看需求表 ↗</button></div>
 <div class="films">${F.map(card).join('')}</div>${detail()}</section>
 <section class="program"><div class="cap"><h2>今日排片</h2><div><button data-c="undo" ${trail.length?'':'disabled'}>撤销</button><button data-c="base">推荐</button><button data-c="clear">清空</button></div></div>
 <div class="instruction"><b>${active!==null?F[active].title:'未选片'}</b>　选海报后点场次，或拖动换场</div>
 ${R.map((r,h)=>'<div class="room"><b>'+r.name+'</b> '+r.seats+' 座 <span></span><small>'+['午后开场','错峰 25 分钟'][h]+'</small></div><div class="slots">'+[0,1,2].map(i=>ticket(i+h*3,x)).join('')+'</div>').join('')}
 <div class="constraints">每部一份拷贝 · 同厅清场 18 分钟 · 重复排片需求降 29%</div>
 </section>
 <section class="account"><div class="cap"><h2>票房预估</h2><span class="label">±8% 客流</span></div>
 <div class="torn">${line('预计入场',x.heads+' 人')}${line('口碑变化',sg(x.deltaRep))}${cash(x)}</div>
 <div class="upgrades">${D.upgrades.map(([title,price,exp],k)=>'<button class="upgrade" aria-pressed="'+(s.built[k]||buy[k])+'" data-c="buy" data-i="'+k+'" '+(s.built[k]?'disabled':'')+'><span>'+(s.built[k]||buy[k]?'✓':'＋')+'</span><div>'+title+'<small>'+exp.split('，')[0]+'</small></div><b>'+(s.built[k]?'已启用':money(price))+'</b></button>').join('')}</div>
 <button class="cta" data-c="open">今晚开映 <span>→</span></button></section>
 </div>`
}
function edit(p,b=buy){
 let err=invalid(p);if(err){msg(err);return false}
 try{day(s,p,b)}catch(e){msg(e.message);return false}
 if(JSON.stringify([p,b])===JSON.stringify([plan,buy]))return false;
 trail.push(copy([plan,buy]));if(trail.length>60)trail.shift();plan=p;buy=b;save();view();return true
}
function place(i,k){
 if(k===null){msg('先从片库选一张海报');return}
 let p=copy(plan);p[i]=[k,p[i]?p[i][1]:32];if(edit(p))msg(slot(i).r.name+' '+clock(slot(i).t)+' 已排入《'+F[k].title+'》')
}
function table(h,rows){return '<div class="scroll"><table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function shows(x,real=false){return table(['厅 / 时间','影片','票价',real?'人次':'预计','分账后毛利'],x.shows.map(a=>[slot(a.i).r.name+' '+clock(a.t),F[a.id].title+(a.repeat?' *':''),a.p,a.count,money(a.margin)]))+(x.shows.some(a=>a.repeat)?'<small>* 该片再次放映，基础需求打七一折。</small>':'')}
function receipt(i){
 let a=stats[i],r=rounds[i],p=replay(rounds.slice(0,i)).s,f=day(p,r.plan,r.buy);
 dialog(W[i][0]+' · 结算单',`<p>实际客流 ${a.heads} 人，较预估 ${sg(a.heads-f.heads)} 人。口碑 ${sg(a.deltaRep)}。</p>${shows(a,true)}<div class="summary">${cash(a)}${line('结余',money(a.next.cash))}</div><button class="cta" data-c="close">${s.end?'查看结局':i===stats.length-1?'回到排片台':'继续经营'}</button>`,'BOX OFFICE / '+hex(i+1))
}
function history(){
 dialog('经营账簿',stats.length?table(['日期','人次','口碑','净变动','现金'],stats.map((a,i)=>[action('receipt',i,W[i][0]+' ↗','查看第 '+(i+1)+' 天'),a.heads,a.next.rep,money(a.profit),money(a.next.cash)]))+'<p>点日期复核当天实际场次和结算明细。</p>':'<p>第一天结束时，账簿会写入实际到场人数与分账明细。</p>')
}
function finish(){
 let key=s.end,ok=key==='续约';
 let titles={'续约':'灯牌，再亮一年。','停业':'影院没能等到天亮。','落幕':'最后一场，散场。'};
 return '<section class="finish"><small>THE END　/　'+key+'</small><h2>'+titles[key]+'</h2><p>'+(ok?'房东递来下一季的钥匙。街坊在售票窗前排起了队。':s.cash<0?'现金为负，未能支付当日成本。试试把高需求影片放进一厅。':'还有指标没有达标。试试保留一场低票价，利用小厅补上客流。')+'</p>'+table(['七夜续约','实际','目标','结果'],[['现金',s.cash,D.goal],['口碑',s.rep,D.minRep],['累计人次',s.heads,D.minAudience]].map(([a,b,c])=>[a,num(b),num(c),b>=c?'达成':'未达成']))+'<div class="row"><button data-c="history">查看账簿</button><button data-c="export">保存战报</button><button class="cta" data-c="new">再来一周</button></div></section>'
}
function manual(){
 dialog('放映手册',`<h3>七天后，留下这家老影院。</h3><p>周日结算后现金至少 ${money(D.goal)}、口碑达到 ${D.minRep}、观众累计 ${num(D.minAudience)} 人即可续约。任何一天结余为负都将立即停业。</p>
 <h3>01　排片与换场</h3><p>点海报，点空档加入，点已有影片替换。桌面还可拖动换场或按 Tab、回车操作。票价 24、32 或 40 元，预览按基础客流估算。点击「今晚开映」二次确认后结算，当日不可撤回。</p>
 <h3>02　单份拷贝与清场</h3><p>同片不能同时放映。每厅映后需留 18 分钟。186 分钟的长片放在前两档会占掉同厅下一档。小厅晚 25 分钟开场。当天第二次起同片需求乘 0.71。越贵则越少人，分时需求、当日事件、口碑和影厅都会影响客流。结算时基础需求会有固定种子的 ±8% 浮动，再取整及截到座位数。</p>
 <h3>03　分账与口碑</h3><p>每场取票房 55% 向下取整，扣租片费。每天固定成本 ${money(D.cost)}。改造在今天开门前付清，效果永久。至少 4 部片口碑 +2，至多 2 部 −2。至少 1 场低价 +1，至少 3 场高价 −3。入场率低于一半再 −1，翻新 +1。空场日一律 −7。</p>
 <p>客流预估中的差异可以用「片库 → 看需求表」核对。存档只在此浏览器内，转移设备请先导出。</p><button class="cta" data-c="close">回放映室</button>`)
}
function charts(){
 dialog('分时需求',table(['影片','基数','午后','傍晚','夜间','调价幅度'],F.map(f=>[f.title,f.base,...f.demand.map(x=>Math.round(100*x)+'%'),Math.round(100*f.slope)+'%']))+
 '<p>相对基准价 32 元，降价一档需求增加相应幅度，升价则反向。一厅系数 1.08，小厅 0.79。口碑每高于 62 一点增加 0.8%，低于则反向。</p>'+table(['日期','街区事件','推荐影片','活动加成','全场系数'],W.map(w=>[w[0],w[1],F[w[3]].title,'+'+Math.round((w[4]-1)*100)+'%',w[5]]))+'<p>各项系数相乘。满座后多余的观众会离场。</p>')
}
function control(c,i){
 let p=copy(plan);
 if(c==='film'){active=i;view()}
 if(c==='slot'){if(p[i]&&(p[i][0]===active||active===null)){let f=F[p[i][0]];dialog(f.title,'<p>'+f.kind+' · '+f.mins+' 分钟 · 每场 '+money(f.fee)+'</p><p>该厅可再次开场时间为 '+clock(slot(i).t+f.mins+D.clean)+'。如需换片，在片库选另一张海报，再点这里。</p><button class="cta" data-c="close">知道了</button>')}else place(i,active)}
 if(c==='remove'){p[i]=null;edit(p)}
 if(c==='up'||c==='down'){let j=PR.indexOf(p[i][1])+(c==='up'?1:-1);if(PR[j]){p[i][1]=PR[j];edit(p)}else msg('票价范围为 24 至 40 元')}
 if(c==='buy'){let b=copy(buy);b[i]=!b[i];edit(p,b)}
 if(c==='base')edit(basePlan(s.day));
 if(c==='clear')edit(empty());
 if(c==='undo'&&trail.length){[plan,buy]=trail.pop();save();view()}
 if(c==='open'){
  let x=day(s,plan,buy);
  dialog('确认今晚排片',shows(x)+line('预计结余',money(x.next.cash),'net')+'<p>'+(x.next.cash<0?'预计现金为负，有停业风险。':'')+(x.shows.length?'确认后会记录实际入场人数，不能撤销。':'今晚没有排片。仍会扣除固定成本，口碑下降 7 点。')+'</p><div class="row"><button data-c="close">再改一改</button><button class="cta" data-c="commit">确认开映</button></div>')
 }
 if(c==='commit'&&!s.end&&DL.open){
  let r=copy([...rounds,{plan,buy}]);let t=replay(r);
  use({...t,rounds:r,plan:t.s.end?empty():basePlan(t.s.day),buy:[false,false]});
  save();view();receipt(stats.length-1)
 }
 if(c==='help')manual();if(c==='history')history();if(c==='receipt')receipt(i);
 if(c==='charts')charts();if(c==='close')DL.close();
 if(c==='settings')dialog('进度与迁移','<p>导出的 JSON 保存已结算记录和当日排片。导入时将逐天重算，不读取外部余额或口碑。</p><div class="row"><button data-c="export">导出 JSON</button><button data-c="import">导入备份</button><button data-c="new">重新开始</button></div>');
 if(c==='new')dialog('从周一重新开始？','<p>本机当前进度将被新的一局覆盖。可以先导出备份。</p><div class="row"><button data-c="close">取消</button><button data-c="export">导出</button><button data-c="reset" class="cta">开启新一局</button></div>');
 if(c==='reset'){canSave=true;use({s:initial(),stats:[],rounds:[],plan:basePlan(0),buy:[false,false]});DL.close();view();save()}
 if(c==='import')$('import').click();
 if(c==='load'&&inbox){canSave=true;use(inbox);inbox=null;DL.close();view();save();msg('进度已恢复')}
 if(c==='export'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pack()],{type:'application/json'}));a.download='Swift-day-'+s.day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
}
$('import').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return;
 try{if(f.size>32000)throw Error();inbox=unpack(await f.text());dialog('已核对 '+inbox.s.day+' 天记录','<p>结余 '+money(inbox.s.cash)+'，口碑 '+inbox.s.rep+'。覆盖当前进度吗？</p><div class="row"><button data-c="close">取消</button><button class="cta" data-c="load">恢复备份</button></div>')}
 catch{inbox=null;dialog('存档无法读取','<p>文件版本、大小或排片记录不符。当前进度已保留。</p>')}
};
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-c]');if(!b||b.disabled)return;
 let c=b.dataset.c,i=Number(b.dataset.i);control(c,i);
 if(!DL.open&&!b.isConnected&&e.detail===0){
  let a=Array.from(document.querySelectorAll('main button')).find(v=>v.dataset.c===c&&v.dataset.i===b.dataset.i);
  (a||ST.querySelector('button'))?.focus({preventScroll:true})
 }
});
ST.addEventListener('dragstart',e=>{
 let b=e.target.closest('[draggable="true"]');if(!b){e.preventDefault();return}
 dragFrom=b.classList.contains('film')?{f:+b.dataset.i}:{i:+b.dataset.slot};e.dataTransfer.setData('text/plain',JSON.stringify(dragFrom));e.dataTransfer.effectAllowed='copyMove'
});
ST.addEventListener('dragover',e=>{let t=e.target.closest('[data-slot]');if(dragFrom&&t){e.preventDefault();t.classList.add('over')}});
ST.addEventListener('dragleave',e=>e.target.closest('[data-slot]')?.classList.remove('over'));
ST.addEventListener('drop',e=>{
 let t=e.target.closest('[data-slot]');if(!dragFrom||!t)return;
 e.preventDefault();t.classList.remove('over');let i=+t.dataset.slot,a=dragFrom;dragFrom=null;
 if('f'in a)place(i,a.f);else{let p=copy(plan);[p[i],p[a.i]]=[p[a.i],p[i]];edit(p)}
});
document.addEventListener('dragend',()=>{dragFrom=null;ST.querySelectorAll('.over').forEach(el=>el.classList.remove('over'))});
boot();
