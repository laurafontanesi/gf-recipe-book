/* Gluten-free Recipe Book: the recipe data, the saved state and what every view needs from them
   (diets, versions, links between recipes and to the pantry, step text). Needs util.js and, for sub-recipes,
   subs.js; the data globals are filled by app.js once data.js has loaded them. */
let SECTIONS,SICON,C,DIETS,CATEGORIES,CUISINES,MAINS,KINDS,NOTES,R,COMBOS,PANTRY;
/* Diet status per recipe: fail, or ok with label checks and optional items to leave out */
function dietOf(r,d){
  const check=new Set(),without=new Set();
  for(const it of Object.values(r.I)){
    if(!it.buy)continue;const c=C[it.buy[0]];
    if((c.has||[]).some(f=>d.no.includes(f))){if(it.opt){without.add(it.n.toLowerCase());continue}return null}
    if((c.may||[]).some(f=>d.no.includes(f)))check.add(c.n.toLowerCase());
  }
  return {check:[...check],without:[...without]};
}
const dietLabel=(d,s)=>d.n+(s.without.length?` without the ${s.without.join(" and ")}`:"")+(s.check.length?` (check the label: ${s.check.join(", ")})`:"");
/* State, kept in this browser only */
let S={chosen:{},n:{},have:{},ticks:{},opt:{},sub:{}};
try{Object.assign(S,JSON.parse(localStorage.getItem("rb-state")||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem("rb-state",JSON.stringify(S))}catch(e){}};
/* How much of r is made: the stepper's amount, or for a sub-recipe the batch worked out in subs.js (SUBN) */
const N=r=>SUBN[r.id]||S.n[r.id]||r.base, K=r=>N(r)/r.base, yl=(r,n)=>n>1?r.yu[1]:r.yu[0];
const chosen=()=>R.filter(r=>S.chosen[r.id]);
const tk=(key,store)=>`data-${store}="${esc(key)}"${S[store==="tick"?"ticks":"have"][key]?" checked":""}`;

/* Versions. r.opts lists the choices; the first of each is the default. An ingredient or step with
   when:{opt:choice or [choices]} exists only in those versions; by:{opt:{choice:{fields}}} replaces fields
   in that version (r.by does the same for intro, facts, ahead, equip, scaleNote, notes, source, native and status). A step whose
   dependency is left out waits for that step's own dependencies instead. */
const ver=r=>Object.fromEntries((r.opts||[]).map(o=>{const c=(S.opt[r.id]||{})[o.id];return [o.id,o.c.some(x=>x.id===c)?c:o.c[0].id]}));
const fits=(x,v)=>!x.when||Object.entries(x.when).every(([o,c])=>[].concat(c).includes(v[o]));
const pick=(x,v)=>Object.entries(x.by||{}).reduce((y,[o,m])=>m[v[o]]?{...y,...m[v[o]]}:y,x);
const verName=r=>{const v=ver(r);return (r.opts||[]).map(o=>o.c.find(c=>c.id===v[o.id]).n).join(", ")};
/* Recipe links. An ingredient with rec names the recipe that makes it: its row suggests that recipe,
   and that recipe lists, under "Used in", every recipe with an ingredient linking to it (in any version). */
const makeLink=v=>{const t=v.rec&&R.find(x=>x.id===v.rec);return t?` <a class="mk" href="#${t.id}">make it: ${esc(t.short)}</a>`:""};
const usedIn=r=>{const u=R.filter(x=>Object.values((x.orig||x).I).some(i=>i.rec===r.id));
  return u.length?`<p class="src">Used in: ${u.map(x=>`<a href="#${x.id}">${esc(x.title)}</a>`).join(", ")}</p>`:""};
/* Pantry links: an ingredient with a pantry card links to it, and a recipe that makes a pantry item says so */
/* Gluten badges of a shopping item (its catalogue field gluten), shown on recipes and on the shopping list:
   "cert" must be certified gluten-free; "check" has brands with gluten, so the label must say gluten-free or list none */
const GBADGE={cert:["glab cert","certified GF","Buy it certified gluten-free"],check:["glab","check the label","Some brands contain gluten: the label must say gluten-free, or list no gluten"]};
const gBadge=id=>{const g=GBADGE[C[id]?.gluten];return g?` <span class="${g[0]}" title="${g[2]}">${g[1]}</span>`:""};
const labelBadge=v=>v.buy?gBadge(v.buy[0]):"";
const pantryLink=v=>{const p=pantryFor(v,PANTRY);return p?` <a class="mk" href="#pantry-${p.id}">pantry</a>`:""};
const inPantry=r=>{const p=PANTRY.items.find(x=>x.rec===r.id);return p?`<p class="src">In the pantry: <a href="#pantry-${p.id}">${esc(p.n)}</a></p>`:""};
function prep(r){
  if(!r.orig)r.orig={I:r.I,steps:r.steps,page:{intro:r.intro,facts:r.facts,ahead:r.ahead,equip:r.equip,scaleNote:r.scaleNote,notes:r.notes,source:r.source,native:r.native,status:r.status}};
  const v=ver(r),o=r.orig;
  Object.assign(r,pick({...o.page,by:r.by},v));
  r.I=Object.fromEntries(Object.entries(o.I).filter(([,x])=>fits(x,v)).map(([k,x])=>[k,pick(x,v)]));
  const all=Object.fromEntries(o.steps.map(s=>[s.id,pick(s,v)]));
  const kept=o.steps.filter(s=>fits(s,v)).map(s=>all[s.id]),ids=new Set(kept.map(s=>s.id));
  const deps=d=>ids.has(d)?[d]:(all[d].dep||[]).flatMap(deps);
  r.steps=kept.map(s=>s.dep?{...s,dep:[...new Set(s.dep.flatMap(deps))]}:s);
  r.diets={};DIETS.forEach(d=>{const s=dietOf(r,d);if(s)r.diets[d.id]=s});
  r.solo={};schedule([r]).forEach(s=>r.solo[s.id]=s);
  r.steps=r.steps.map((s,i)=>[s,i]).sort((x,y)=>r.solo[x[0].id].st-r.solo[y[0].id].st||x[1]-y[1]).map(x=>x[0]);
  r.total=Math.max(...Object.values(r.solo).map(s=>s.e));r.hands=r.steps.reduce((t,s)=>t+s.a,0);
  r.oven=r.steps.some(s=>s.ov||s.pre);
}

function stepText(r,x){
  const k=K(r);
  return esc(x).replace(/\{(\w+)\}/g,(m,key)=>{const it=r.I[key];if(!it)return m;const q=it.q*k,[s,p]=it.t.split("|");return `<span class="amt">${esc((q>1&&p?p:s).replace("#",amount(q,it.u)))}</span>`});
}
const stepper=r=>SUBN[r.id]?`<span class="stepper sub" title="Set under the recipe that needs it">Makes <b>${esc(batchLabel(r,N(r)))}</b> for ${esc(chosen().filter(x=>Object.values(x.I).some(i=>i.rec===r.id)).map(x=>x.short.toLowerCase()).join(", "))}</span>`:`<span class="stepper" role="group" aria-label="How much to make">Makes<button type="button" data-r="${r.id}" data-d="-1" aria-label="Fewer">−</button><input type="number" data-n="${r.id}" value="${N(r)}" min="${r.step}" step="${r.step}" inputmode="decimal" aria-label="How much to make"><button type="button" data-r="${r.id}" data-d="1" aria-label="More">+</button><span data-y="${r.id}">${esc(yl(r,N(r)))}</span></span>`;

