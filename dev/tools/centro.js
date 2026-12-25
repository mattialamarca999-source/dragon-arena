const {chromium}=require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
const U=process.argv[2]||'http://localhost:8840/arena/';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});let bad=0,tot=0;const shots=[];
for(const [n,w,h,l,r] of [['barra di Chrome',817,300,0,0],['barra + foro sx',817,300,46,0],['intero, foro sx',913,412,46,0],['intero, foro dx',913,412,0,46],['intero, senza foro',913,412,0,0],['telefono piccolo, foro',740,360,32,0],['schermo largo 20:9',960,412,40,0]]){
const c=await b.newContext({viewport:{width:w,height:h},screen:{width:Math.max(w,913),height:412},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const s=await c.newCDPSession(p);
await s.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:l,right:r,top:0,bottom:0}});
await p.goto(U);await p.waitForTimeout(2200);const m=Math.max(l,r);
const chk=async(sch,sel,lati)=>{const o=await p.evaluate(([sel,lati,m])=>{const W=innerWidth,H=innerHeight,o=[];for(const q of sel){const e=document.querySelector(q);if(!e){o.push(q+' manca');continue}const r=e.getBoundingClientRect(),d=(r.left+r.right)/2-W/2;if(!r.width)o.push(q+' vuoto');else if(Math.abs(d)>1.5)o.push(q+' fuori centro di '+d.toFixed(1))}for(const q of lati){const r=document.querySelector(q).getBoundingClientRect();if(r.left<m-1||r.right>W-m+1||r.top<-1||r.bottom>H+1)o.push(q+' fuori schermo/foro '+[r.left,r.right,r.top,r.bottom].map(Math.round))}return o},[sel,lati,m]);tot++;if(o.length){bad++;console.log('  NO',n,'·',sch,o.join(' | '))}};
await chk('menu',['#bPlay','.htab','.logo2','#hbg','#hcv'].slice(0,4),['#bPlay','#bPick','#bHelp','#bSet','.hLinks','.htab']);
const lr=await p.evaluate(()=>[document.getElementById('bPick').getBoundingClientRect().left,innerWidth-document.getElementById('bHelp').getBoundingClientRect().right].map(Math.round));tot++;if(Math.abs(lr[0]-lr[1])>1){bad++;console.log('  NO',n,'margini diversi',lr)}
await p.screenshot({path:`/tmp/c_${shots.length}.png`});shots.push(n);
const clk=i=>p.evaluate(i=>document.getElementById(i).click(),i);
await clk('bPick');await p.waitForTimeout(500);await chk('cattivi',['.pick'],[]);await clk('pickBack');await p.waitForTimeout(300);
await clk('bHelp');await p.waitForTimeout(400);await chk('aiuto',['.help'],[]);await clk('helpBack');await p.waitForTimeout(300);
await clk('bSet');await p.waitForTimeout(400);await chk('impostazioni',['.set'],[]);await clk('setBack');await p.waitForTimeout(300);
await clk('bPlay');await p.waitForTimeout(4800);
const M=await p.evaluate(()=>{const r=document.getElementById('cv').getBoundingClientRect();return{cv:[r.left,r.top,r.width,r.height],w:innerWidth,h:innerHeight,cls:document.body.className}});tot++;if(M.cv.join()!=[0,0,M.w,M.h].join()||!/match/.test(M.cls)){bad++;console.log('  NO',n,'· partita',JSON.stringify(M))}
if(n.includes('foro sx')&&w==913)await p.screenshot({path:'/tmp/c_match.png'});
if(er.length){bad++;console.log('  ERR',n,er)}console.log(n,'fatto');await c.close()}
console.log(`controlli ${tot}, falliti ${bad}`);await b.close()})();
