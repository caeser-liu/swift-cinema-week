const D=DATA,F=D.films,R=D.rooms,W=D.days,T=D.slots,PR=D.rates;
const clip=(v,a,b)=>Math.min(b,Math.max(a,v)),copy=x=>JSON.parse(JSON.stringify(x));
const empty=()=>[null,null,null,null,null,null],initial=()=>({day:0,cash:D.startCash,rep:D.startRep,heads:0,built:[false,false],end:''});
function noise(d,i,id){let x=(D.seed+d*907+i*71+id*1459)>>>0;x=(Math.imul(1664525,x)+1013904223)>>>0;x=(Math.imul(1664525,x)+1013904223)>>>0;return ((x>>>8)%17)-8}
function clock(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function slot(i){let h=Math.floor(i/3),k=i%3,r=R[h];return {h,k,r,t:T[k]+r.delta}}
function invalid(a){
 if(!Array.isArray(a)||a.length!==6)return '场次不正确';
 for(let i=0;i<6;i++)if(a[i]!==null){
  if(!Array.isArray(a[i])||a[i].length!==2||!Number.isInteger(a[i][0])||!F[a[i][0]]||!PR.includes(a[i][1]))return '场次数据不正确';
  let u=slot(i),f=F[a[i][0]],end=u.t+f.mins;
  if(end+D.clean>D.close)return '散场清洁超过打烊时间';
  for(let j=0;j<6;j++)if(i!==j&&a[j]!==null){
   let v=slot(j);
   if(v.t>=u.t&&u.h===v.h&&v.t<end+D.clean)return u.r.name+'要清场到 '+clock(end+D.clean)+'，请留空下一档';
   if(v.t>=u.t&&v.t<end&&a[j]&&a[i][0]===a[j][0])return '《'+f.title+'》只有一份拷贝，放映时间重叠';
  }
 }
 return '';
}
function upgradeCost(s,b){if(!Array.isArray(b)||b.length!==2||b.some((x,k)=>typeof x!=='boolean'||x&&s.built[k]))throw Error('设备选择不正确');return b.reduce((sum,x,k)=>sum+(x?D.upgrades[k][1]:0),0)}
function day(s,plan,buy=[false,false],settle=false){
 if(s.end||s.day>=7)throw Error('本轮结束');
 let err=invalid(plan);if(err)throw Error(err);
 let upgrade=upgradeCost(s,buy);if(upgrade>s.cash)throw Error('开门前的现金不足以装修');
 let built=s.built.map((x,k)=>x||buy[k]),w=W[s.day],shows=[],heads=0,gross=0,take=0,fees=0,bonus=0,seats=0,low=0,high=0,seen=new Set();
 for(let i of [0,3,1,4,2,5])if(plan[i]){
  let [id,p]=plan[i],f=F[id],{h,k,r,t}=slot(i);
  let n=f.base*r.boost*f.demand[k]*w[5]*(id===w[3]?w[4]:1)*(1+(s.rep-62)*0.008)*(1+(32-p)/8*f.slope)*(seen.has(id)?.71:1);
  let delta=settle?noise(s.day,i,id):0, count=clip(Math.round(n*(100+delta)/100),0,r.seats);
  let total=p*count,net=Math.floor(total*D.share/100),extra=built[0]?count:0;
  shows.push({i,id,p,t,count,total,net,extra,fee:f.fee,margin:net+extra-f.fee,delta,repeat:seen.has(id)});
  heads+=count;gross+=total;take+=net;fees+=f.fee;bonus+=extra;seats+=r.seats;low+=+(p===24);high+=+(p===40);seen.add(id);
 }
 let count=shows.length,deltaRep=count? (seen.size>=4?2:seen.size<=2?-2:0)+(low?1:0)-(high>=3?3:0)+(heads*2<seats?-1:0)+(built[1]?1:0):-7;
 let profit=take+bonus-fees-D.cost-upgrade;
 let next={day:s.day+1,cash:s.cash+profit,rep:clip(s.rep+deltaRep,0,100),heads:s.heads+heads,built,end:''};
 if(next.cash<0)next.end='停业';
 else if(next.day===7)next.end=next.cash>=D.goal&&next.rep>=D.minRep&&next.heads>=D.minAudience?'续约':'落幕';
 return {shows,days:s.day+1,heads,gross,take,fees,bonus,upgrade,seats,profit,deltaRep:next.rep-s.rep,next}
}
function replay(rounds){
 if(!Array.isArray(rounds)||rounds.length>7)throw Error('日志损坏');
 let s=initial(),stats=[];
 for(let r of rounds){
  if(!r||!r.buy||!r.plan)throw Error('缺少结算项目');
  let x=day(s,r.plan,r.buy,true);stats.push(x);s=x.next;
 }
 return {s,stats}
}
function basePlan(d){
 let lead=W[d][3];
 let x=[[0,32],[4,32],[1,32],null,null,[2,32]];
 if(lead===3)x[0]=[3,32];if(lead===5)x[5]=[5,32];return x
}
function unpack(text){
 let a=JSON.parse(text);if(a.version!==1)throw Error('存档版本不符');
 let {s,stats}=replay(a.rounds);if(invalid(a.plan))throw Error('排片不正确');
 if(!s.end)day(s,a.plan,a.buy);else if(a.plan.some(Boolean)||upgradeCost(s,a.buy))throw Error('已结局存档异常');
 return {s,stats,rounds:a.rounds,plan:a.plan,buy:a.buy}
}