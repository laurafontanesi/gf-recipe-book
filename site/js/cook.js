/* Gluten-free Recipe Book: view 3, the cooking plan, with its time chart. Needs core.js and planner.js. */
/* View 3: cooking plan */
const d0=new Date();let startMin=Math.ceil((d0.getHours()*60+d0.getMinutes()+5)/15)*15%1440;
const clock=m=>{const a=startMin+m,d=Math.floor(a/1440),t=(a%1440+1440)%1440;return `${d>0?`day ${d+1}, `:""}${pad(Math.floor(t/60))}:${pad(t%60)}`};
let plan=[];
function card(s){
  const r=s.r;
  return `<div class="card" style="--c:${r.col}"><label><input type="checkbox" ${tk(s.key,"tick")}><span class="tx"><span class="rn">${esc(r.short)}</span><strong><span class="no">${s.n}</span>${esc(s.t)}</strong><p>${stepText(r,s.x)}</p><span class="m">${dur(s)}${s.w?`, until ${clock(s.e)}`:""}</span></span></label></div>`;
}
function renderCook(){
  const rs=planned(),links=subLinks();
  $("cookempty").hidden=chosen().length>0;$("cookbody").hidden=!chosen().length;
  if(!chosen().length)return;
  $("start").value=clock(0);
  plan=schedule(rs,links);
  rs.forEach(r=>plan.filter(s=>s.r===r).sort((x,y)=>x.st-y.st).forEach((s,i)=>s.n=i+1));
  const end=Math.max(...plan.map(s=>s.e)),hands=plan.reduce((t,s)=>t+s.a,0),ov=plan.filter(s=>s.ov);
  $("tiles").innerHTML=[["Start",clock(0)],...(ov.length?[["Out of the oven",clock(Math.max(...ov.map(s=>s.e)))]]:[]),["Ready",clock(end)],["Hands-on",hands+" min"],["Total",hm(end)]].map(([a,b])=>`<div class="tile"><b>${a}</b><span>${b}</span></div>`).join("");
  const ahead=rs.flatMap(r=>r.ahead.map(a=>`<li><span class="rn" style="--c:${r.col}">${esc(r.short)}:</span> ${esc(a)}</li>`));
  cooking().filter(r=>!rs.includes(r)).forEach(r=>ahead.unshift(`<li><span class="rn" style="--c:${r.col}">Make ahead:</span> start ${esc(batchLabel(r,N(r)))} of <a href="#${r.id}">${esc(r.short.toLowerCase())}</a> about ${aheadDays(r)} day${aheadDays(r)>1?"s":""} before; it is on the shopping list.</li>`));
  COMBOS.filter(c=>c.ids.every(id=>S.chosen[id])).forEach(c=>ahead.push(`<li><span class="rn" style="--c:var(--maroon)">Together:</span> ${esc(c.t)}</li>`));
  const eq=[...new Set(rs.flatMap(r=>r.equip))];
  $("adv").innerHTML=`<h3>Before you start</h3><ul>${ahead.join("")}<li><span class="rn" style="--c:var(--pine)">Equipment:</span> ${esc(eq.join(", "))}.</li></ul>`;
  /* overview */
  const span=Math.ceil(end/15)*15,step=span>4320?1440:span>1440?360:span>180?30:15,P=m=>(m/span*100).toFixed(3)+"%";
  let ax="",gl="";for(let m=0;m<=span;m+=step){ax+=`<span class="${(m/step)%2?"mi":""}" style="left:${P(m)}">${clock(m)}</span>`;gl+=`<i class="gl" style="left:${P(m)}"></i>`}
  $("gantt").innerHTML=`<div class="axis">${ax}</div>`+rs.map(r=>{
    const ss=plan.filter(s=>s.r===r).sort((a,b)=>a.st-b.st),rows=[];
    ss.forEach(s=>{let row=rows.find(x=>x.end<=s.st);if(!row){row={end:0,items:[]};rows.push(row)}row.items.push(s);row.end=s.e});
    return `<div class="lane" style="--c:${r.col}"><b>${esc(r.short)}</b><div class="track">${gl}${rows.map(row=>`<div class="row">${row.items.map(s=>{const L=s.e-s.st||1;return `<div class="barx${s.ov||s.pre?" oven":""}${S.ticks[s.key]?" done":""}" style="left:${P(s.st)};width:${P(L)}" title="${esc(s.n+". "+s.t+" ("+clock(s.st)+"–"+clock(s.e)+")")}"><span class="on" style="width:${(s.a/L*100).toFixed(1)}%"></span><span class="off"></span><em>${s.n}</em></div>`}).join("")}</div>`).join("")}</div></div>`;
  }).join("")+`<div class="now" id="nowline" hidden></div>`;
  $("gantt").dataset.span=span;
  /* parallel columns */
  const order=[...plan].sort((a,b)=>a.st-b.st||rs.indexOf(a.r)-rs.indexOf(b.r));
  let h=`<div class="ch x"></div>`+rs.map(r=>`<div class="ch" style="--c:${r.col}">${esc(r.short)}<small>${esc(SUBN[r.id]?batchLabel(r,N(r)):amount(N(r),"")+" "+yl(r,N(r)))}${r.opts?" · "+esc(verName(r)):""}${S.chosen[r.id]?"":" · for "+esc(chosen().filter(x=>Object.values(x.I).some(i=>i.rec===r.id)).map(x=>x.short.toLowerCase()).join(", "))}</small></div>`).join("");
  const shown=new Set();
  order.forEach(s=>{
    h+=`<div class="tm">${clock(s.st)}</div>`;
    rs.forEach(r=>{
      if(s.r===r){h+=`<div class="cell" style="--c:${r.col}">${card(s)}</div>`;return}
      const w=plan.find(x=>x.r===r&&x.w&&x.st+x.a<=s.st&&s.st<x.e);
      if(w){const first=!shown.has(w.key);shown.add(w.key);h+=`<div class="cell x" style="--c:${r.col}"><div class="wait">${first?`${esc(w.wl||"waiting")} until ${clock(w.e)}`:`still ${esc(w.wl||"waiting")}`}</div></div>`}
      else h+=`<div class="cell x"></div>`;
    });
  });
  $("cols").style.setProperty("--n",rs.length);
  $("cols").innerHTML=h;
  nowLine();fitLabels();
}
function fitLabels(){document.querySelectorAll(".barx").forEach(b=>{const e=b.querySelector("em");e.hidden=false;e.hidden=e.offsetWidth+2>b.offsetWidth})}
function nowLine(){
  const el=$("nowline"),span=+($("gantt").dataset.span||0);if(!el||!span)return;
  const d=new Date();let m=d.getHours()*60+d.getMinutes()-startMin;if(m<-720)m+=1440;
  if(m<0||m>span){el.hidden=true;return}
  el.hidden=false;el.style.left=`calc(var(--lab) + (100% - var(--lab)) * ${m/span})`;
}
const nowTimer=setInterval(nowLine,60000);
const ganttRO=new ResizeObserver(fitLabels);ganttRO.observe($("gantt"));

