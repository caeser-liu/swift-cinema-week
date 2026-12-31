"""Run the complete interaction and replay audit. Add --capture only in a working copy."""
import os,json,sys,hashlib,random
from pathlib import Path
from playwright.sync_api import sync_playwright
from oracle import compute,base
proof=base/'acceptance/screens'
capture='--capture' in sys.argv
cases=json.loads((base/'inputs/replays.json').read_text(encoding='utf8'))
url=(base/'reference/index.html').as_uri();checks=[];issues=[];traffic=[]
def check(ok,msg):
 if not ok:raise AssertionError(msg)
 checks.append(msg);print('%02d PASS '%len(checks)+msg,flush=True)
def flow(b):
 p=b.new_page(viewport={'width':1440,'height':920})
 p.set_default_timeout(3500)
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('request',lambda r:traffic.append(r.url) if r.url.startswith(('https:','http:')) else None)
 p.goto(url)
 js=p.evaluate
 def loc(c,i=None):
  return p.locator('[data-c="'+c+'"]'+('[data-i="'+str(i)+'"]' if i is not None else ''))
 def tap(c,i=None):
  if c=='close':p.locator('dialog[open] button.round').click()
  elif p.locator('dialog[open]').count():p.locator('dialog[open]').locator('[data-c="'+c+'"]'+('[data-i="'+str(i)+'"]' if i is not None else '')).click()
  else:loc(c,i).filter(visible=True).click()
 def snap(name):
  if capture:
   p.wait_for_timeout(160)
   p.screenshot(path=proof/(name+'.png'),animations='disabled',full_page=True)
 def restore(k):
  tap('settings')
  inp={'name':'history.json','mimeType':'application/json','buffer':json.dumps(k).encode()}
  p.locator('#import').set_input_files(inp)
  p.wait_for_function("()=>document.getElementById('dialogtitle').textContent!=='进度与迁移'")
 def fresh():
  tap('settings');tap('new');tap('reset')
 check(js("F.length===6 && s.cash===2800 && s.rep===62 && W.length===7"),'campaign starts from the supplied inputs')
 check(js("Array.from(document.images).length===11 && Array.from(document.images).every(x=>x.complete&&x.naturalWidth>0)"),'poster assets and panoramic theatre decoded')
 check(js('day(s,plan).heads===331&&day(s,plan).profit===873'),'opening forecast 331 guests and CNY 873')
 snap('opening')
 for w in [1440,1280,1090,875,768,585,390,320]:
  p.set_viewport_size({'width':w,'height':840})
  check(js("document.documentElement.scrollWidth===innerWidth && Array.from(document.querySelectorAll('.film,.tc,.rate,main section')).every(a=>a.scrollWidth<=a.clientWidth+1)"),'fit layout '+str(w))
  if w==390:snap('phone')
 p.set_viewport_size({'width':1440,'height':920})
 tap('help');check('18 分钟' in p.locator('#panel').inner_text(),'manual and turnover rule')
 p.keyboard.press('Escape');check(not js('DL.open'),'Escape dismisses manuals')
 tap('charts');check(p.locator('dialog tbody tr').count()==13,'6 films and 7 event rows');tap('close')
 tap('history');check('第一天' in p.locator('#panel').inner_text(),'empty ledger');tap('close')
 tap('clear');check(js('!plan.some(Boolean)'),'clear all six');tap('undo')
 check(js('JSON.stringify(plan)===JSON.stringify(basePlan(0))'),'undo restores original')
 tap('film',0);tap('slot',3)
 check(js("plan[3]===null&&$('toast').textContent.includes('拷贝')"),'one print cannot be in both halls')
 tap('film',5);tap('slot',0)
 check(js("plan[0][0]===0&&$('toast').textContent.includes('清场')"),'feature and cleaning block next show')
 tap('remove',1);tap('slot',0)
 check(js('plan[0][0]===5&&plan[1]===null'),'long feature can occupy two windows')
 tap('base');tap('up',0);tap('up',0);check(js('plan[0][1]===40'),'upper ticket clamp')
 tap('down',0);tap('down',0);tap('down',0);check(js('plan[0][1]===24'),'lower ticket clamp')
 tap('base')
 loc('film',3).drag_to(loc('slot',3));check(js('plan[3]?.[0]===3'),'drag poster to screening')
 loc('slot',3).drag_to(loc('slot',4));check(js('plan[4]?.[0]===3&&!plan[3]'),'move between vacancies')
 loc('slot',4).drag_to(loc('slot',1));check(js('plan[1][0]===3&&plan[4][0]===4'),'swap two filled shows')
 tap('base')
 loc('film',2).focus();p.keyboard.press('Enter');loc('slot',4).focus();p.keyboard.press('Enter')
 check(js('plan[4]?.[0]===2'),'keyboard select and schedule')
 check(js('day(s,plan).shows.find(a=>a.i===5).repeat'),'later screening carries fatigue')
 tap('buy',0);tap('buy',1);check(js('day(s,plan,buy).upgrade===2020'),'reserve both improvements')
 p.reload();check(js('buy.every(Boolean)&&plan[4][0]===2'),'reload local progress')
 tap('buy',1);tap('film',3);check(js('active===3'),'repeated poster click keeps selection');tap('slot',3);tap('down',3)
 check(js('JSON.stringify(plan)===JSON.stringify('+json.dumps(cases[1]['rounds'][0]['plan'])+')'),'mixed opening schedule')
 tap('open');tap('close');check(js('s.day===0 && stats.length===0'),'cancel does not settle')
 tap('open');tap('commit')
 check(js('stats')==compute(cases[1]['rounds'][:1]),'realised split, costs, attendance, retained cash')
 snap('receipt')
 tap('close');check(js("document.querySelector('[data-c=buy]').disabled"),'upgrade cannot be bought twice')
 tap('history');tap('receipt',0);check('周一' in p.locator('#dialogtitle').inner_text(),'open an earlier receipt');tap('close')
 for d in range(1,7):
  tap('film',2);tap('slot',4);tap('film',0 if d==2 else 3);tap('slot',3);tap('down',3)
  tap('open');tap('commit')
  check(js('stats')==compute(cases[1]['rounds'][:d+1]),'balanced run through day '+str(d+1))
  tap('close')
 check(js("s.end==='续约'&&s.cash===19229&&s.heads===3176&&s.rep===83"),'balanced week earns renewal')
 snap('renewal')
 with p.expect_download()as dl:tap('export')
 raw=json.loads(dl.value.path().read_text('utf8'));check(raw['rounds']==cases[1]['rounds'],'download seven-day JSON')
 fresh()
 restore({**raw,'cash':999999});tap('load')
 check(js('s.cash===19229'),'recompute replay, ignore injected cash')
 fresh()
 for bad in [{**raw,'version':2},{**raw,'rounds':raw['rounds']*2},{**raw,'plan':[None]},{**raw,'rounds':[raw['rounds'][0]]*2},dict(version=1,rounds=[],plan=[[0,40],[5,40],[1,40],None,None,None],buy=[False,False])]:
  before=js('pack()');restore(bad);check(js("pack()") ==before and '无法读取' in p.locator('#dialogtitle').inner_text(),'reject malformed, impossible or duplicated data');tap('close')
 for c in cases:
  a=js("r=>replay(r).stats",c['rounds'])
  check(a==compute(c['rounds']),'all per-show fields, '+c['key'])
 tap('clear');tap('open');tap('commit');tap('close');check(js("s.end==='停业'&&s.cash===-520"),'insolvent opening stops play')
 fresh()
 for _ in range(7):tap('open');tap('commit');tap('close')
 check(js("s.end==='落幕'&&s.cash===10183"),'default week cannot renew')
 fresh()
 t=js("s=>{s.cash=919;try{day(s,basePlan(0),[false,true])}catch(e){return e.message}}",js('initial()'))
 check('不足' in t,'renovation requires existing cash')
 check(js("noise(1,0,0)===noise(1,0,0) && noise(0,0,0)===-5"),'seeded disturbance')
 rng=random.Random(518);plans=[]
 for _ in range(240):
  pairs=rng.sample(range(5),5)
  row=[[x,rng.choice([24,32,40])]for x in pairs]+[[5,rng.choice([24,32,40])]]
  for k in range(6):
   if rng.randrange(9)==0:row[k]=None
  plans.append([dict(plan=row,buy=[bool(rng.getrandbits(1)),bool(rng.getrandbits(1))])])
 measured=js("xs=>xs.map(x=>replay(x).stats)",plans)
 check(measured==[compute(x)for x in plans],'240 different schedules against independent Decimal oracle')
 p.emulate_media(reduced_motion='reduce');p.reload()
 check(js("document.querySelector('.panorama img').src===ART.still"),'reduced motion shows stationary skyline')
 p.emulate_media(reduced_motion='no-preference')
 p.set_viewport_size({'width':390,'height':800})
 tap('slot',3);tap('down',3);tap('open');tap('commit');tap('close')
 check(js('s.day===1&&stats[0].shows[1].p===24'),'small screen schedule, price and settle')
 touch=b.new_context(viewport={'width':375,'height':760},has_touch=True,is_mobile=True)
 q=touch.new_page();q.on('pageerror',lambda e:issues.append(str(e)))
 q.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable')}})")
 q.goto(url);q.locator('[data-c="slot"][data-i="3"]').tap();q.locator('[data-c="down"][data-i="3"]').tap()
 check(q.evaluate('plan[3][1]===24') and '导出' in q.locator('#write').inner_text(),'touch controls and disabled local storage fallback')
 touch.close()
 check(not issues,'no page errors '+str(issues)[:50]);check(not traffic,'no HTTP traffic')
with sync_playwright()as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM')or None,args=['--disable-dev-shm-usage'])
 try:flow(b)
 finally:b.close()
print('TOTAL',len(checks),'PASS')
