import subprocess,json,sys
def run(n,file,rules={},mods={},seed=1):
    ps=[subprocess.Popen(['node','giro.js',str(n//2),str(seed*2+i),file,json.dumps(rules),json.dumps(mods)],stdout=subprocess.PIPE) for i in(0,1)]
    o=[json.loads(p.communicate()[0]) for p in ps];H=o[0]['H'];T=o[0]['T']
    for k,h in o[1]['H'].items():
        for f in h:H[k][f]+=h[f]
    for f in T:T[f]=[a+b for a,b in zip(T[f],o[1]['T'][f])] if f=='win' else T[f]+o[1]['T'][f]
    return H,T
def show(name,H,T,full=False):
    wr={k:h['w']/h['g']*100 for k,h in H.items()};g=sum(h['g'] for h in H.values());f=sorted(sum((h['first'] for h in H.values()),[]));d=sorted(T['dur'])
    print(f"{name:14} partite {len(d)} | super a testa/partita {sum(h['sup'] for h in H.values())/g:.2f} | prima super {f[len(f)//2]:.0f}s | durata {d[len(d)//2]:.0f}s | vittorie {min(wr.values()):.1f}-{max(wr.values()):.1f}% | lati {T['win'][0]/len(d)*100:.1f}% | bloccate {T['bad']}",flush=True)
    if full: print('   '+'  '.join(f'{k} {v:.1f}' for k,v in sorted(wr.items(),key=lambda x:x[1])))
    return wr
