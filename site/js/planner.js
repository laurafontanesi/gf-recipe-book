/* Gluten-free Recipe Book: the cooking-plan scheduler. One cook, one oven.
   schedule(recipes) places every step of the chosen recipes in time (minutes from the start):
   - each step starts as soon as its dependencies are done (prep as early as possible),
   - hands-on steps never overlap, and recipes take turns in the oven (preheating moves next to its first oven step),
   - steps marked last (cook just before serving) are moved to the end,
   - links {step key: [step keys]} adds dependencies across recipes (a step waits for a sub-recipe's last steps). */
function schedule(rs,links={}){
  const P=[];rs.forEach(r=>r.steps.forEach((s,i)=>P.push(Object.assign({},s,{r,n:i+1,key:r.id+":"+s.id,deps:(s.dep||[]).map(d=>r.id+":"+d)}))));
  P.forEach(s=>{for(const d of links[s.key]||[])if(P.some(x=>x.key===d)&&!s.deps.includes(d))s.deps.push(d)});
  const by={};P.forEach(s=>by[s.key]=s);
  const tail=s=>s.tl!==undefined?s.tl:(s.tl=s.a+s.w+Math.max(0,...P.filter(x=>x.deps.includes(s.key)).map(tail)));
  P.forEach(tail);
  const busy=[],done=new Set();let holder=null,freeAt=0,ovenTemp=null;
  const slot=(t,a)=>{if(!a)return t;let mv=true;while(mv){mv=false;for(const[b,e]of busy){if(t<e&&t+a>b){t=e;mv=true}}}return t};
  while(done.size<P.length){
    let best=null;
    for(const s of P){
      if(done.has(s.key)||!s.deps.every(d=>done.has(d)))continue;
      let ready=Math.max(0,...s.deps.map(d=>by[d].e));
      if(s.pre){if(holder&&holder!==s.r.id)continue;ready=Math.max(ready,freeAt)}
      const st=slot(ready,s.a),pr=s.tl+(s.pre?1000:0);
      if(!best||st<best.st||(st===best.st&&pr>best.pr))best={s,st,pr};
    }
    if(!best)break;
    const s=best.s;
    if(s.pre&&ovenTemp!==null&&s.temp){if(ovenTemp>s.temp){s.w=5;s.wl="oven cooling down, door ajar";s.t=`Cool the oven to ${s.temp} \u00b0C`}else if(ovenTemp<s.temp){s.w=Math.min(s.w,10);s.wl="oven heating up";s.t=`Heat the oven up to ${s.temp} \u00b0C`}else s.w=0}
    if(s.pre&&s.temp)ovenTemp=s.temp;
    s.st=best.st;s.e=s.st+s.a+s.w;if(s.a)busy.push([s.st,s.st+s.a]);
    if(s.pre)holder=s.r.id;if(s.rel){holder=null;freeAt=s.e}
    done.add(s.key);
  }
  for(const p of P.filter(x=>x.pre)){
    const b=P.filter(x=>x.r===p.r&&x.ov).sort((x,y)=>x.st-y.st)[0];if(!b)continue;
    let want=b.st-(p.a+p.w);if(want<=p.st)continue;
    const i=busy.findIndex(([x,y])=>x===p.st&&y===p.st+p.a),others=busy.filter((_,j)=>j!==i);
    while(want>p.st&&others.some(([x,y])=>want<y&&want+p.a>x))want--;
    if(i>=0)busy[i]=[want,want+p.a];p.st=want;p.e=want+p.a+p.w;
  }
  /* Steps marked last (cook just before serving) move as late as they can: the latest of them ends when the
     rest of the plan ends, and none overlaps another hands-on step. Their preparation keeps its early place. */
  const L=P.filter(s=>s.last).sort((x,y)=>y.st-x.st);
  if(L.length){
    const T=Math.max(...P.map(s=>s.e));
    const held=P.filter(s=>!s.last&&s.a).map(s=>[s.st,s.st+s.a]);
    const clash=(t,a)=>a>0&&held.some(([x,y])=>t<y&&t+a>x);
    for(const s of L){
      const after=P.filter(x=>x.deps.includes(s.key)).map(x=>x.st);
      const earliest=Math.max(0,...s.deps.map(d=>by[d].e));
      let t=Math.min(T,...after)-(s.a+s.w);
      while(t>earliest&&clash(t,s.a))t--;
      if(t>=s.st&&!clash(t,s.a)){s.st=t;s.e=t+s.a+s.w}
      if(s.a)held.push([s.st,s.st+s.a]);
    }
  }
  return P;
}
