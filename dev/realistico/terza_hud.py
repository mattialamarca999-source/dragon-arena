import json,base64
L=json.load(open('T.json'));b=lambda f,m:f"data:{m};base64,"+base64.b64encode(open(f,'rb').read()).decode()
T=[('A','Alle spalle, da vicino','Vedi il cielo e gli avversari in faccia. La più immersiva, vedi meno campo ai lati.'),('B','Alle spalle, più alta','Vedi bene il tuo cattivo e anche chi arriva dai lati.'),('C','Dall’alto, dietro','Vedi più campo di tutte. La più vicina al gioco di adesso.')]
h=f"""<meta charset=utf-8><style>@font-face{{font-family:L;src:url({b('lilita-one.woff','font/woff')})}}@font-face{{font-family:N;src:url({b('nunito.woff','font/woff')})}}
body{{margin:0;width:1098px;background:#1c1530;color:#fff;font-family:N}}.t{{padding:20px 26px 12px;display:flex;gap:18px;align-items:center}}.t b{{font:44px L;color:#ffc83a}}.t i{{font:30px L;display:block}}.t span{{font-size:23px;font-weight:700;color:#d9d0f0}}
.s{{position:relative;width:1098px;height:494px;overflow:hidden}}.s>img{{width:100%;display:block}}.p{{position:absolute}}.r{{border-radius:50%;border:4px solid #1c1a24;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-family:L}}
.bar{{width:74px;height:10px;background:#ff5a4a;border:3px solid #1c1a24;transform:translate(-50%,-100%)}}</style>"""
for i,(k,a,d) in enumerate(T):
    bars=''.join(f'<div class="p bar" style="left:{x}px;top:{y}px"></div>' for x,y in L[i])
    h+=f"""<div class=t><b>{k}</b><div><i>{a}</i><span>{d}</span></div></div><div class=s><img src="{b(f'T{i+5}.png','image/png')}">{bars}
<div class=p style="left:24px;top:16px;background:#1c1a24e0;border-radius:14px;padding:6px 26px;font:30px L;white-space:pre"><span style="color:#6ab8ff">3</span>   2:41   <span style="color:#ff7a6a">2</span></div>
<div class="p r" style="left:60px;bottom:46px;width:150px;height:150px;background:#ffffff22;border-color:#ffffff55"><div class=r style="width:62px;height:62px;background:#ffffff88;border:0;transform:translateY(-34px)"></div></div>
<div class="p r" style="right:46px;bottom:36px;width:128px;height:128px;background:#ff7a2a;font-size:52px;color:#1c1a24">✦</div><div class="p r" style="right:190px;bottom:28px;width:98px;height:98px;background:#ffd35a;color:#1c1a24;font-size:24px">SUPER</div></div>"""
open('T.html','w').write(h)
