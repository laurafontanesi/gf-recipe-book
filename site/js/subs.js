/* Gluten-free Recipe Book: sub-recipes, the homemade basics a chosen recipe needs ("Also make"). Needs core.js;
   core.js reads SUBN and batchLabel from here, and lists.js, cook.js and recipe.js call cooking(), planned(),
   subLinks() and subBox(). */
const SUBN={};
/* Sub-recipes. An ingredient with rec is made by another recipe of the book; when that recipe has makes
   ({q, u: what one base amount yields, min: the smallest batch, as a fraction of the base}), the chosen recipe
   offers to make it as well ("Also make"). S.sub[maker id] holds the answer: "need" (just enough, rounded up to
   the maker's step and never below min) or "batch" (whole base amounts). A maker whose own plan takes a day or
   more is made ahead: it goes on the shopping list but not into today's plan. Optional ingredients, and makers
   already ticked "Cook today", get no offer. Amounts convert between ml, tsp and tbsp; grams only match grams. */
const ML={ml:1,tsp:5,tbsp:15};
const toUnit=(q,u,to)=>u===to?q:(ML[u]&&ML[to])?q*ML[u]/ML[to]:null;
const makeAhead=t=>t.total>=1440, aheadDays=t=>Math.max(1,Math.round(t.total/1440));
const roundUp=(n,step)=>Math.ceil(n/step-1e-9)*step;
/* The batch of maker t for a need (in t.makes.u): just enough (to the quarter), or whole base amounts */
const batchFor=(t,need,how)=>{const n=roundUp(Math.max(need/t.makes.q*t.base,t.makes.min*t.base),0.25);return how==="batch"?roundUp(n,t.base):n};
/* A small liquid amount in spoons, as the book writes it: tablespoons up to 5, else teaspoons, else millilitres */
const spoon=(q,u)=>u!=="ml"||q>75?amount(q,u):q%15===0?amount(q/15,"tbsp"):q%5===0?amount(q/5,"tsp"):amount(q,u);
/* A batch of maker t as words: "1 jar (13 cl)", or for a part of a batch its own yield, "½ batch (2 tbsp)" */
const batchLabel=(t,n)=>`${amount(n,"")} ${n%1?yl(t,n).replace(/\s*\(.*\)$/,"")+" ("+spoon(n/t.base*t.makes.q,t.makes.u)+")":yl(t,n)}`;
/* The makers that recipe r needs in its current version and amount: [{t, need, key}], one per maker */
function needsOf(r){
  const out=[];
  for(const [key,it] of Object.entries(r.I)){
    const t=it.rec&&!it.opt&&R.find(x=>x.id===it.rec);if(!t||!t.makes)continue;
    const q=toUnit(it.q*K(r),it.u,t.makes.u);if(q===null)continue;
    const o=out.find(x=>x.t===t);if(o)o.need+=q;else out.push({t,need:q,key});
  }
  return out;
}
/* Every sub-recipe offered for the recipes being cooked, with the chosen recipes that need it, the total need,
   its batch when ticked, and whether it is made ahead. A ticked sub-recipe can need another (five-spice in the
   black bean sauce), so the scan repeats until nothing new is ticked. Sets SUBN for the ticked ones. */
function subOffers(){
  for(const k in SUBN)delete SUBN[k];
  const offers=[];let pool=chosen(),seen=new Set(pool.map(r=>r.id));
  while(pool.length){
    const next=[];
    for(const r of pool)for(const n of needsOf(r)){
      if(S.chosen[n.t.id])continue;
      let o=offers.find(x=>x.t===n.t);if(!o){o={t:n.t,need:0,by:[]};offers.push(o)}
      o.need+=n.need;o.by.push({r,need:n.need});
      if(S.sub[n.t.id]&&!seen.has(n.t.id)){seen.add(n.t.id);next.push(n.t)}
    }
    for(const o of offers)if(S.sub[o.t.id]){o.n=batchFor(o.t,o.need,S.sub[o.t.id]);SUBN[o.t.id]=o.n;o.ahead=makeAhead(o.t)}
    pool=next;
  }
  return offers;
}
/* The recipes to shop for: the chosen ones, then the ticked sub-recipes; and the ones in today's plan (made-ahead left out) */
const cooking=()=>[...chosen(),...subOffers().filter(o=>S.sub[o.t.id]).map(o=>o.t)];
const planned=()=>cooking().filter(r=>S.chosen[r.id]||!makeAhead(r));
/* Which steps wait for a sub-recipe: the first step of each recipe that uses the ingredient (or its first step)
   waits for the sub-recipe's final steps, so the planner finishes the sub-recipe in time */
function subLinks(){
  const links={};
  for(const o of subOffers()){
    if(!S.sub[o.t.id]||o.ahead)continue;
    const ends=o.t.steps.filter(s=>!o.t.steps.some(x=>(x.dep||[]).includes(s.id))).map(s=>o.t.id+":"+s.id);
    for(const {r} of o.by){
      const keys=Object.entries(r.I).filter(([,it])=>it.rec===o.t.id).map(([k])=>`{${k}}`);
      const first=r.steps.find(s=>keys.some(k=>s.x.includes(k)))||r.steps[0];
      links[r.id+":"+first.id]=[...(links[r.id+":"+first.id]||[]),...ends];
    }
  }
  return links;
}
/* The "Also make" box under a chosen recipe: one line per maker it needs, with the batch choice when ticked */
function subBox(r){
  if(!S.chosen[r.id])return "";
  const offers=subOffers().filter(o=>o.by.some(b=>b.r===r));
  return offers.length?`<div class="subs">${offers.map(o=>{
    const t=o.t,on=!!S.sub[t.id],mine=o.by.find(b=>b.r===r).need,others=o.by.length>1;
    const need=`${spoon(mine,t.makes.u)} needed${others?`, ${spoon(o.need,t.makes.u)} in all`:""}`;
    const size=how=>batchLabel(t,batchFor(t,o.need,how));
    const pick=on&&t.makes.min<1?`<span class="subopt" role="group" aria-label="How much ${esc(t.short)}">${[["need","just enough"],["batch","a full batch"]].map(([v,l])=>`<label><input type="radio" name="sub-${t.id}-${r.id}" data-subn="${t.id}" value="${v}"${S.sub[t.id]===v?" checked":""}>${l} (${esc(size(v))})</label>`).join("")}</span>`:on?`<span class="subopt">${esc(size("batch"))}</span>`:"";
    const ahead=on&&makeAhead(t)?`<small class="ahead">make ahead: start about ${aheadDays(t)} day${aheadDays(t)>1?"s":""} before</small>`:"";
    return `<div class="sub"><label class="pick"><input type="checkbox" data-sub="${t.id}"${on?" checked":""}>Also make: <a href="#${t.id}">${esc(t.short)}</a> <small>(${esc(need)})</small></label>${pick}${ahead}</div>`}).join("")}</div>`:"";
}
