/* Gluten-free Recipe Book: the filters and sort orders of view 1 (choose). Needs core.js; used by lists.js. */

/* Filters: the ticked values of each dropdown; a dropdown with nothing ticked lets everything through. Course takes one
   value at a time (ticking another replaces it). A recipe has one cuisine and one status (of the version chosen on its
   page), so it passes with any ticked one; main ingredients and diets narrow: every ticked one must hold. A recipe must
   pass every dropdown. */
const F={cat:new Set(),cui:new Set(),main:new Set(),diet:new Set(),status:new Set()};
const STATUSES=["Tested","To test"];
const filterLists=()=>[["cat","Course",CATEGORIES.map(c=>[c,c])],["cui","Cuisine",CUISINES.map(c=>[c,c])],
  ["main","Main ingredient",MAINS.map(c=>[c,c])],["diet","Diet",DIETS.map(d=>[d.id,d.n])],["status","Status",STATUSES.map(c=>[c,c])]];
/* Whether recipe r has value v of dropdown f (a course counts when it is the main one or one of the others in also) */
const has=(r,f,v)=>f==="cat"?r.cat===v||(r.also||[]).includes(v):f==="cui"?r.cuisine===v:f==="main"?r.main.includes(v):f==="status"?r.status[1]===v:!!r.diets[v];
const ANY=["cat","cui","status"],ALL=["main","diet"],SINGLE=["cat"];
const passes=(r,f)=>!F[f].size||(ANY.includes(f)?[...F[f]].some(v=>has(r,f,v)):[...F[f]].every(v=>has(r,f,v)));
const found=(r,q)=>!q||[r.title,r.cat,...(r.also||[]),r.cuisine||"",...r.main,...Object.values(r.I).map(i=>i.n||"")].join(" ").toLowerCase().includes(q);
/* Whether r passes the search q and every dropdown except skip */
const matches=(r,q,skip)=>found(r,q)&&[...ANY,...ALL].every(f=>f===skip||passes(r,f));
function pickedLabel(f,opts){const n=opts.filter(([v])=>F[f].has(v)).map(([,t])=>t);return !n.length?"All":n.length<3?n.join(", "):n.length+" picked"}

/* The dropdowns are built once, so an open one stays open while ticking; later calls update the ticks, labels and counts.
   Each option shows how many recipes there would be with it ticked, all other choices kept (for course and cuisine,
   the other ticks of its own dropdown aside); an option that would give none is greyed out. */
function renderFilters(q){
  const box=$("filt");
  if(!box.dataset.built){
    box.innerHTML=filterLists().map(([f,name,opts])=>`<details class="dd" data-dd="${f}"><summary><span class="ddn">${name}</span><span class="ddv"></span></summary><div class="ddl" role="group" aria-label="${name}">${opts.map(([v,t])=>`<label><input type="checkbox" data-f="${f}" value="${esc(v)}"><span class="ddt">${esc(t)}</span><span class="ddc"></span></label>`).join("")}</div></details>`).join("")+`<button type="button" class="linkbtn" id="clearf" hidden>Clear filters</button>`;
    box.dataset.built=1;
  }
  for(const [f,,opts] of filterLists()){
    const d=box.querySelector(`[data-dd="${f}"]`),pool=R.filter(r=>matches(r,q,ANY.includes(f)?f:null));
    d.querySelector(".ddv").textContent=pickedLabel(f,opts);
    d.classList.toggle("set",F[f].size>0);
    d.querySelectorAll("input").forEach(i=>{
      const n=pool.filter(r=>has(r,f,i.value)).length,on=F[f].has(i.value);
      i.checked=on;i.disabled=!n&&!on;
      i.parentNode.classList.toggle("off",i.disabled);
      i.parentNode.querySelector(".ddc").textContent=n;
    });
  }
  $("clearf").hidden=!Object.values(F).some(s=>s.size);
}

/* Sort orders. f compares two recipes in direction d (1, or -1 when flipped); ties go by name, A to Z, in both directions.
   The default groups by cuisine (recipes without one last), then course. up and down label the direction button. */
const byName=(a,b)=>a.title.localeCompare(b.title),catI=r=>CATEGORIES.indexOf(r.cat);
const SORTS={
  cuisine:{f:(a,b,d)=>(!a.cuisine)-(!b.cuisine)||d*(a.cuisine||"").localeCompare(b.cuisine||"")||catI(a)-catI(b)||byName(a,b),up:"A to Z",down:"Z to A"},
  name:{f:(a,b,d)=>d*byName(a,b),up:"A to Z",down:"Z to A"},
  total:{f:(a,b,d)=>d*(a.total-b.total)||byName(a,b),up:"Quickest first",down:"Longest first"},
  hands:{f:(a,b,d)=>d*(a.hands-b.hands)||byName(a,b),up:"Least first",down:"Most first"},
  cat:{f:(a,b,d)=>d*(catI(a)-catI(b))||byName(a,b),up:"Book order",down:"Reversed"},
  tested:{f:(a,b,d)=>d*((a.status[0]!=="ok")-(b.status[0]!=="ok"))||SORTS.cuisine.f(a,b,1),up:"Tested first",down:"To test first"},
  newest:{f:(a,b,d)=>d*(R.indexOf(b)-R.indexOf(a)),up:"Newest first",down:"Oldest first"}};
/* The recipes that pass the search and filters, in the chosen order; also sets the sort controls */
function chooseList(q){
  const so=SORTS[S.sort]?S.sort:"cuisine",d=S.desc?-1:1;
  $("sort").value=so;
  $("sortdir").textContent=S.desc?"↓ "+SORTS[so].down:"↑ "+SORTS[so].up;
  return R.filter(r=>matches(r,q)).sort((a,b)=>SORTS[so].f(a,b,d));
}
