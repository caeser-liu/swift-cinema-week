"""Independent reconstruction of cash, realised audience and retention from plans."""
import math,json,sys
from pathlib import Path
from decimal import Decimal as Q,ROUND_HALF_UP
base=Path(__file__).resolve().parents[1]
D=json.loads((base/'inputs/economy.json').read_text('utf8'),parse_float=Q)
F=D['films']
def compute(seq):
 cash,rep,total=2800,62,0
 perks=[False,False]; result=[]
 for d,step in enumerate(seq):
  if d>=7 or cash<0:raise ValueError('Already closed')
  w=D['days'][d];a=step['plan'];buy=step['buy']
  start=cash
  for j,flag in enumerate(buy):
   if flag:
    assert not perks[j]
    perks[j]=True
    cash-=[1100,920][j]
  assert cash>=0
  cap=gross=heads=take=fee=snacks=cheap=premium=0;films=set();lines=[];leased={};locked=[0,0]
  for k in range(3):
   for h in range(2):
    i=h*3+k
    if not a[i]:continue
    fid,rate=a[i];f=F[fid];t=[780,960,1155][k]+25*h
    assert t>=locked[h] and t>=leased.get(fid,0)
    leased[fid]=t+f['mins'];locked[h]=leased[fid]+18
    assert locked[h]<=1410
    # Affine form of two 32-bit congruence iterations.
    A=1664525;B=1013904223
    initial=1329321+907*d+71*i+1459*fid
    noise=((initial*A*A+(A+1)*B)%4294967296)//256%17-8
    want=f['base']*Q([108,79][h])/100*f['demand'][k]*w[5]
    if w[3]==fid:want*=w[4]
    want*=Q(1000+8*(rep-62))/1000*(1-(rate-32)*f['slope']/8)
    repeat=fid in films
    if repeat:want*=Q('0.71')
    want*=Q(100+noise)/100
    seats=[98,58][h];count=min(seats,int(want.quantize(Q(1),rounding=ROUND_HALF_UP)))
    tickets=count*rate
    share=tickets*11//20
    extra=count if perks[0] else 0
    cap+=seats;heads+=count;gross+=tickets;take+=share;snacks+=extra;fee+=f['fee']
    cheap+=rate==24;premium+=rate==40;films.add(fid)
    lines.append(dict(i=i,id=fid,p=rate,t=t,count=count,total=tickets,net=share,extra=extra,fee=f['fee'],margin=share+extra-f['fee'],delta=noise,repeat=repeat))
  if not lines:delta=-7
  else:
   delta=2 if len(films)>3 else (-2 if len(films)<3 else 0)
   delta+=(cheap>0)-3*(premium>=3)-(2*heads<cap)+perks[1]
  upgrade=start-cash;cash+=take+snacks-3320-fee
  total+=heads;prior=rep;rep=min(100,max(0,rep+delta));end=''
  if cash<0:end='停业'
  elif d==6:end='续约' if min(cash-17700,rep-75,total-2650)>=0 else '落幕'
  state=dict(day=d+1,cash=cash,rep=rep,heads=total,built=perks[:],end=end)
  result.append(dict(shows=lines,days=d+1,heads=heads,gross=gross,take=take,fees=fee,bonus=snacks,upgrade=upgrade,seats=cap,profit=cash-start,deltaRep=rep-prior,next=state))
 return result
def test():
 trials=json.loads((base/'inputs/replays.json').read_text('utf8'))
 for case in trials:
  stats=compute(case['rounds'])
  last=stats[-1]['next']
  assert [last[k] for k in ['cash','rep','heads','end']]==case['expected']
  print(case['key'],len(stats),last['cash'],last['rep'],last['heads'],last['end'])
if __name__=='__main__':test()
