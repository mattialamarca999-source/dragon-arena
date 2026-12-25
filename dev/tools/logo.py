BODY="M96 700 L96 520 C92 450 96 392 108 336 C100 226 162 152 256 146 C312 143 350 166 364 204 C388 212 418 224 438 246 C466 276 464 318 438 342 C414 364 376 374 342 380 C318 388 312 410 320 440 C328 474 344 498 356 520 L380 700 Z"
L1="M190 214 C226 204 272 204 306 212 C308 252 296 290 254 294 C208 298 188 262 190 214 Z"
L2="M328 213 C352 208 380 210 402 218 C402 252 392 280 364 282 C338 284 326 250 328 213 Z"
H1="M176 178 C150 140 122 104 74 78 C132 74 204 98 238 150 Z"
H2="M262 150 C256 112 238 72 200 34 C262 44 318 92 326 162 Z"
EAR="M150 262 C110 226 74 206 28 200 C46 226 50 238 50 252 C36 262 28 274 18 292 C42 292 54 298 62 306 C58 322 56 336 58 354 C92 336 124 330 158 332 Z"
def horn(p,i,ridges):
    r=''.join(f'<path d="{d}" fill="none" stroke="#8a3a12" stroke-width="5" opacity=".45" stroke-linecap="round"/>' for d in ridges)
    return f'<clipPath id="{i}"><path d="{p}"/></clipPath><path d="{p}" fill="url(#horn)"/><g clip-path="url(#{i})"><path d="{p}" fill="none" stroke="#7a1f3c" stroke-width="20" filter="url(#b8)" opacity=".55" transform="translate(-7 9)"/>{r}<path d="{p}" fill="none" stroke="#fff3bd" stroke-width="9" filter="url(#b2)" transform="translate(-3 4)" opacity=".9" mask="url(#lit)"/></g>'
def lens(p,i,x,w):
    return f'''<clipPath id="{i}"><path d="{p}"/></clipPath><path d="{p}" fill="url(#lens)"/><g clip-path="url(#{i})">
<ellipse cx="{x+w*.6}" cy="292" rx="{w*.6}" ry="20" fill="#ffe27a" opacity=".75" filter="url(#b8)"/>
<path d="M{x+w*.2} 200 h{w*.2} l{-w*.34} 100 h{-w*.2}Z" fill="#fff" opacity=".34"/><path d="M{x+w*.48} 200 h{w*.07} l{-w*.34} 100 h{-w*.07}Z" fill="#fff" opacity=".28"/>
<path d="{p}" fill="none" stroke="#12051f" stroke-width="16" opacity=".5" filter="url(#b4)"/></g><path d="{p}" fill="none" stroke="url(#frame)" stroke-width="12" stroke-linejoin="round"/>'''
import math
rays=''.join(f'<path d="M322 210L{322+700*math.cos(a):.0f} {210+700*math.sin(a):.0f}L{322+700*math.cos(a+.13):.0f} {210+700*math.sin(a+.13):.0f}Z"/>' for a in [i*math.pi/9 for i in range(18)])
scales=''.join(f'<path d="M{x-11} {y} q11 13 22 0"/>' for x,y in [(150,372),(176,384),(202,392),(140,398),(166,410),(192,418),(218,424),(150,436),(176,446),(202,452),(140,462),(190,480),(164,474),(150,330),(172,346),(146,200),(170,190),(196,182)])
plates=''
for k,(x,y,w) in enumerate([(276,404,48),(270,432,58),(270,462,68),(276,492,78),(282,522,88),(288,552,96)]):
    plates+=f'<path d="M{x} {y} Q{x+w*.55} {y+20} {x+w+30} {y-4} L{x+w+34} {y+24} Q{x+w*.5} {y+46} {x-4} {y+26}Z" fill="url(#plate)"/>'
def make(T): return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024"><defs>
<radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="322" cy="210" r="430"><stop offset="0" stop-color="#ffe489"/><stop offset=".28" stop-color="#ffab3d"/><stop offset=".52" stop-color="#f05a3c"/><stop offset=".76" stop-color="#a02a72"/><stop offset="1" stop-color="#3b1163"/></radialGradient>
<linearGradient id="body" gradientUnits="userSpaceOnUse" x1="360" y1="150" x2="130" y2="500"><stop offset="0" stop-color="#8fe05a"/><stop offset=".35" stop-color="#3dbb5c"/><stop offset=".7" stop-color="#188060"/><stop offset="1" stop-color="#143f5c"/></linearGradient>
<linearGradient id="horn" gradientUnits="userSpaceOnUse" x1="150" y1="60" x2="280" y2="165"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#ffc04a"/><stop offset="1" stop-color="#d06a22"/></linearGradient>
<linearGradient id="ear" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#8a2a7a"/><stop offset=".5" stop-color="#6a1f70"/><stop offset="1" stop-color="#3a1050"/></linearGradient>
<linearGradient id="lens" gradientUnits="userSpaceOnUse" x1="0" y1="206" x2="0" y2="294"><stop offset="0" stop-color="#1c0840"/><stop offset=".45" stop-color="#6a1a66"/><stop offset=".75" stop-color="#e2503f"/><stop offset="1" stop-color="#ffb545"/></linearGradient>
<linearGradient id="frame" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="298"><stop offset="0" stop-color="#3a2452"/><stop offset=".25" stop-color="#170a26"/><stop offset="1" stop-color="#0c0416"/></linearGradient>
<linearGradient id="plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fb765"/><stop offset="1" stop-color="#ffe49a"/></linearGradient>
<linearGradient id="litg" gradientUnits="userSpaceOnUse" x1="120" y1="330" x2="330" y2="200"><stop offset=".2" stop-color="#000"/><stop offset=".8" stop-color="#fff"/></linearGradient><mask id="lit" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="700"><rect width="512" height="700" fill="url(#litg)"/></mask>
<linearGradient id="shg" gradientUnits="userSpaceOnUse" x1="100" y1="0" x2="190" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="shd" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="700"><rect width="512" height="700" fill="url(#shg)"/></mask><radialGradient id="vg" cx=".5" cy=".48" r=".72"><stop offset=".6" stop-color="#2a0a4a" stop-opacity="0"/><stop offset="1" stop-color="#2a0a4a" stop-opacity=".6"/></radialGradient>
{''.join(f'<filter id="b{n}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{n}"/></filter>' for n in (2,4,8,16,26))}
<clipPath id="cb"><path d="{BODY}"/></clipPath><clipPath id="ce"><path d="{EAR}"/></clipPath></defs>
<rect width="512" height="512" fill="url(#sky)"/><g fill="#fff2b0" opacity=".13">{rays}</g>
<circle cx="322" cy="210" r="172" fill="#ffd35c" opacity=".55" filter="url(#b16)"/><circle cx="322" cy="210" r="150" fill="#fff0a8"/>
<rect width="512" height="512" fill="url(#vg)"/>
<g transform="{T}">
<g filter="url(#b16)" opacity=".5"><path d="{BODY}" fill="#4a0f4e" transform="translate(-12 14)"/></g>
{horn(H1,'h1',['M140 92 Q136 116 122 122','M172 104 Q172 134 152 146','M204 122 Q206 150 184 166'])}
<path d="{EAR}" fill="url(#ear)"/><g clip-path="url(#ce)"><g fill="none" stroke="#1d7a5a" stroke-width="11" stroke-linecap="round"><path d="M160 272 Q92 226 28 200"/><path d="M160 292 Q84 280 18 292"/><path d="M160 312 Q98 322 58 354"/></g><g fill="none" stroke="#7fe08a" stroke-width="3" opacity=".7"><path d="M160 268 Q92 222 28 196"/><path d="M160 288 Q84 276 18 288"/></g><path d="M170 220 V350" stroke="#2a0a3a" stroke-width="50" filter="url(#b16)" opacity=".7"/></g>
<path d="{BODY}" fill="url(#body)"/>
<g clip-path="url(#cb)">
<ellipse cx="130" cy="450" rx="80" ry="150" fill="#1c1458" opacity=".5" filter="url(#b26)"/>
{plates}
<path d="M150 398 C220 404 300 398 350 376 L352 420 C300 440 200 440 150 420Z" fill="#0c2f4a" opacity=".62" filter="url(#b8)"/>
<g fill="none" stroke="#0c4a4c" stroke-width="3.5" stroke-linecap="round" opacity=".5">{scales}</g>
<ellipse cx="395" cy="262" rx="62" ry="34" fill="#d8f78a" opacity=".62" filter="url(#b16)"/><ellipse cx="270" cy="168" rx="80" ry="20" fill="#e4fa94" opacity=".6" filter="url(#b8)"/>
<path d="M176 214 C220 200 380 196 412 228 C410 270 392 306 360 306 C330 306 320 290 312 276 C300 312 262 322 236 316 C200 310 180 270 176 214Z" fill="#0b3b46" opacity=".5" filter="url(#b8)"/>
<path d="M460 318 C424 350 330 372 236 336 C240 380 330 400 440 370Z" fill="#0d5a4e" opacity=".7" filter="url(#b4)"/>
<ellipse cx="206" cy="338" rx="42" ry="24" fill="#ffd36a" opacity=".22" filter="url(#b8)"/>
<path d="{BODY}" fill="none" stroke="#ffb84a" stroke-width="26" filter="url(#b8)" opacity=".85" mask="url(#lit)"/><path d="{BODY}" fill="none" stroke="#fff3b8" stroke-width="9" filter="url(#b2)" mask="url(#lit)"/>
<path d="{BODY}" fill="none" stroke="#8a6cff" stroke-width="9" filter="url(#b4)" opacity=".5" mask="url(#shd)"/>
</g>
{horn(H2,'h2',['M250 66 Q250 88 236 94','M278 86 Q280 112 252 122','M302 114 Q300 138 262 146'])}
<path d="M316 356 C322 372 326 384 333 393 C341 382 345 368 347 350Z" fill="#fff8e2"/><path d="M316 356 C322 372 326 384 333 393 C332 378 330 366 330 354Z" fill="#d9b79a"/>
<path d="M452 312 C424 346 330 372 240 330 C232 326 226 318 226 308" fill="none" stroke="#08333a" stroke-width="7.5" stroke-linecap="round"/>
<ellipse cx="428" cy="268" rx="10" ry="6.5" transform="rotate(38 428 268)" fill="#0a3b3c"/><ellipse cx="396" cy="262" rx="0" ry="0"/>
<path d="M192 226 L122 244" stroke="#170a26" stroke-width="15" stroke-linecap="round"/><path d="M190 222 L126 239" stroke="#6a4a8a" stroke-width="3" stroke-linecap="round"/>
<path d="M300 226 Q316 214 332 225" fill="none" stroke="#170a26" stroke-width="13"/>
{lens(L1,'l1',186,122)}{lens(L2,'l2',326,78)}
<path d="M190 208 C226 198 272 198 308 206 M328 207 C352 202 380 204 402 212" fill="none" stroke="#ffb45a" stroke-width="3" stroke-linecap="round" opacity=".85"/>
</g></svg>'''
open('D2.svg','w').write(make('translate(18 26) scale(.95)'))
open('D2m.svg','w').write(make('translate(52 74) scale(.8)'))
