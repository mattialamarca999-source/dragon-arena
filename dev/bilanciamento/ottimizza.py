from gira import *
import json,subprocess
base=json.loads(subprocess.run(['node','-e',"const A=require('./sim.js');const o={};for(const k of A.HERO_IDS){const h=A.HEROES[k];o[k]={hp:h.hp,dmg:h.atk.dmg}}console.log(JSON.stringify(o))"],capture_output=True,text=True).stdout)
cur=json.loads(json.dumps(base));R={'supEvery':60};tot=0
show('PRIMA',*run(6000,'sim.js',R,base,seed=11),True);tot+=6000
for it in range(5):
    H,T=run(6000,'sim.js',R,cur,seed=20+it);tot+=6000;wr=show(f'giro {it+1}',H,T)
    for k,v in wr.items():
        e=v-50
        if abs(e)<.9: continue
        f=1-e*(.0075 if it<3 else .005); cur[k]['hp']=round(cur[k]['hp']*f/50)*50
        if abs(e)>2: cur[k]['dmg']=round(cur[k]['dmg']*(1-e*.003)/10)*10
    json.dump(cur,open('nuovi.json','w'))
show('DOPO (semi mai visti)',*run(12000,'sim.js',R,cur,seed=900),True);tot+=12000
for d in base:
    if base[d]!=cur[d]: print(f"   {d}: vita {base[d]['hp']}->{cur[d]['hp']} danno {base[d]['dmg']}->{cur[d]['dmg']}")
print('partite totali',tot)
