// giro.js partite seme sim.js JSONregole JSONcattivi -> riassunto JSON
const [,,N,seed,file,rules,mods]=process.argv;const A=require(require('path').resolve(file));Object.assign(A.RULES,JSON.parse(rules||'{}'));
const M=JSON.parse(mods||'{}');for(const k in M){const h=A.HEROES[k];if(M[k].hp)h.hp=M[k].hp;if(M[k].dmg)h.atk.dmg=M[k].dmg;if(M[k].cost)h.sup.cost=M[k].cost}
const ids=A.HERO_IDS;let s=(+seed*7919+12345)%2147483648;const rnd=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
const H={};for(const k of ids)H[k]={g:0,w:0,sup:0,kills:0,first:[],dmg:0};const T={dur:[],win:[0,0,0],bad:0,reg:0,uova:0};
for(let g=0;g<+N;g++){const pick=()=>{const a=ids.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,3)};
 const S=A.createArena({seed:+seed*100000+g,teams:[pick(),pick()],human:false,diff:'normale',allyDiff:'normale'});let n=0;const full=S.units.map(()=>-1),pr=S.units.map(()=>0);
 while(!S.over&&n<24000){S.step(null);n++;for(const e of S.ev)if(e.type==='regen')T.reg++;S.ev.length=0;S.units.forEach((u,i)=>{if(full[i]<0&&u.sup>=1)full[i]=S.t;if(pr[i]>=1&&u.sup<.9)H[u.k].sup++;pr[i]=u.sup})}
 if(!S.over){T.bad++;continue}const r=S.result;T.dur.push(r.t);T.win[r.win<0?2:r.win]++;if(r.why==='uova')T.uova++;S.units.forEach((u,i)=>{const h=H[u.k];h.g++;if(r.win===u.team)h.w++;h.kills+=u.stats.kills;h.dmg+=u.stats.dmg;if(full[i]>=0)h.first.push(full[i])})}
console.log(JSON.stringify({H,T}));
