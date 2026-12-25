const {chromium}=require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const [nome,seq,primo] of [['Gioca subito',[[800,290],[840,350],[892,412]],'gioca'],['verticale poi gira',[[412,700],[412,892],[892,412]],'centro'],['gira 6 volte',[[892,412],[412,892],[892,412],[412,892],[892,412],[800,290],[892,412]],'centro']]){
const c=await b.newContext({viewport:{width:seq[0][0],height:seq[0][1]},screen:{width:892,height:412},hasTouch:true,isMobile:true,deviceScaleFactor:2.6});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const s=await c.newCDPSession(p);await s.send('Emulation.setCPUThrottlingRate',{rate:4});
const D=(w,h)=>s.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2.6,mobile:true,screenWidth:892,screenHeight:412});
await p.goto('http://localhost:8840/arena/');await D(...seq[0]);await p.waitForFunction(()=>!document.getElementById('cover'));await p.waitForTimeout(1500);
const tap=async()=>{const r=await p.evaluate(()=>{const r=document.getElementById('bPlay').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.touchscreen.tap(...r)};
if(primo=='gioca')await tap();else await p.touchscreen.tap(200,130);
for(const q of seq.slice(1)){await p.waitForTimeout(150);await D(...q)}
await p.waitForTimeout(2500);if(primo!='gioca'){await tap()}await p.waitForTimeout(5000);
const st=()=>p.evaluate(()=>({corpo:document.body.className,t:window.__DWA&&__DWA.match?+__DWA.match.S.t.toFixed(1):null,vw:innerWidth,vh:innerHeight,cv:[cv.getBoundingClientRect().width,cv.getBoundingClientRect().height]}));
const a=await st();await p.waitForTimeout(2000);const z=await st();console.log(nome,JSON.stringify(a),'→ t',z.t,er.length?er:'nessun errore');await c.close()}await b.close()})();
