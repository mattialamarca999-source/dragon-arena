const {chromium}=require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async()=>{const rate=+process.argv[2]||4,stub=process.argv[3]||'reale';const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const c=await b.newContext({screen:{width:892,height:412},viewport:{width:800,height:290},hasTouch:true,isMobile:true,deviceScaleFactor:2.6});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log('console',m.text()));
const s=await c.newCDPSession(p);await s.send('Emulation.setCPUThrottlingRate',{rate});
await p.addInitScript(()=>{window.__long=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});window.__f=0;(function k(){window.__f++;requestAnimationFrame(k)})()});
const t0=Date.now();await p.goto('http://localhost:8840/arena/');await p.waitForFunction(()=>!document.getElementById('cover'),null,{timeout:60000}).catch(()=>console.log('COPERTINA MAI TOLTA'));console.log('menu pronto dopo',Date.now()-t0,'ms');
const st=async n=>console.log(n,JSON.stringify(await p.evaluate(()=>{const l=window.__long.splice(0);const f=window.__f;window.__f=0;return{body:document.body.className,home:!document.getElementById('sHome').hidden,vw:innerWidth,vh:innerHeight,scr:screen.width+'x'+screen.height,fs:!!document.fullscreenElement,frame:f,blocchi:l.length,max:Math.max(0,...l.map(x=>x[1])),tot:l.reduce((a,x)=>a+x[1],0)}})));
await p.waitForTimeout(3000);await st('menu');await p.touchscreen.tap(400,120);await p.waitForTimeout(400);
for(const[w,h]of[[800,320],[892,360],[892,412]]){await s.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2.6,mobile:true,screenWidth:892,screenHeight:412});await p.waitForTimeout(120)}
await p.waitForTimeout(3000);await st('dopo tocco');await p.screenshot({path:'/tmp/bl_'+(process.argv[3]||'x')+'.png'});
const r=await(await p.$('#bPlay')).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(5000);await st('dopo Gioca');await b.close()})();
