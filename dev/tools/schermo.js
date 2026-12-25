const {chromium}=require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const[w,h]of[[800,280],[844,390],[640,300],[390,720]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{window.__fs=0;Element.prototype.requestFullscreen=function(){window.__fs++;return Promise.resolve()}});
await p.goto('http://localhost:8840/arena/');await p.waitForTimeout(2500);
const m=()=>p.evaluate(()=>['hbg','hray','hcv','cv'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return i+' '+[r.left,r.top,r.width,r.height].map(Math.round)}).join(' | '));
console.log(`${w}x${h}`,await m());await p.touchscreen.tap(w/2,h*.35);await p.waitForTimeout(300);const f1=await p.evaluate(()=>window.__fs);
let f2='-';if(w==800){await p.setViewportSize({width:892,height:412});await p.waitForTimeout(2500);console.log('  menu dopo schermo intero',await m());await p.screenshot({path:'/tmp/m_dopo.png'})}if(w>h){{const r=await(await p.$('#bPlay')).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)};await p.waitForTimeout(4500);f2=await p.evaluate(()=>window.__fs);console.log('  partita',await m(),'match',await p.evaluate(()=>document.body.className));await p.screenshot({path:`/tmp/m_${w}x${h}.png`})}
console.log('  schermo intero: primo tocco',f1,'dopo Gioca',f2,'errori',er.length?er:'nessuno');await c.close()}await b.close()})();
