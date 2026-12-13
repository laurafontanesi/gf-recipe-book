/* Gluten-free Recipe Book: loads the data, then routes between the views and handles clicks and changes.
   Loaded last, after util.js, core.js, subs.js, filters.js, lists.js, cook.js, recipe.js, data.js, planner.js and pantry.js. */
(async()=>{
let RB;
try{RB=await loadRecipeBook()}
catch(e){document.querySelector("[data-view=choose]").hidden=false;document.getElementById("cards").innerHTML=`<p class="empty">The recipe data could not be loaded (${String(e.message).replace(/</g,"&lt;")}).</p>`;return}
({SECTIONS,SICON,C,DIETS,CATEGORIES,CUISINES,MAINS,KINDS,NOTES,R,COMBOS,PANTRY}=RB);
R.forEach(prep);
renderVoices();
if(CAN_SAY)speechSynthesis.addEventListener("voiceschanged",renderVoices);
/* Routing */
let view="choose";
function route(){
  const h=location.hash.slice(1),r=R.find(x=>x.id===h),pv=h==="pantry"||h.startsWith("pantry-");
  view=r?"recipe":pv?"pantry":(["choose","shopping","cook"].includes(h)?h:"choose");
  document.querySelectorAll("[data-view]").forEach(s=>s.hidden=s.dataset.view!==view);
  document.querySelectorAll(".steps a").forEach(a=>{if(a.dataset.v===view)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  const card=pv&&PANTRY.items.find(p=>"pantry-"+p.id===h);if(card)S.pantry=card.p;
  renderAll(r);
  const el=card&&document.getElementById(h);
  if(el)el.scrollIntoView({block:"start"});else window.scrollTo(0,0);
}
function renderAll(r){
  renderChoose();renderShop();
  if(view==="cook")renderCook();
  if(view==="pantry")$("pantry").innerHTML=renderPantry(PANTRY,R,esc,zh,PANTRY.pantries.some(t=>t.id===S.pantry)?S.pantry:PANTRY.pantries[0].id,$("pq").value.trim().toLowerCase());
  if(view==="recipe")renderRecipe(r||R.find(x=>x.id===location.hash.slice(1)));
}
function setN(r,n){S.n[r.id]=n;save();renderAll()}
window.addEventListener("hashchange",route);

document.addEventListener("change",e=>{
  const t=e.target,d=t.dataset;
  if(t.id==="voice"){try{localStorage.setItem("rb-voice",t.value)}catch(err){}say("麻婆豆腐")}
  else if(d.tick){if(t.checked)S.ticks[d.tick]=1;else delete S.ticks[d.tick];save();if(view==="cook"){const b=plan.find(s=>s.key===d.tick);if(b)renderCook()}}
  else if(d.have){if(t.checked)S.have[d.have]=1;else delete S.have[d.have];save();renderShop()}
  else if(d.f){if(t.checked){if(SINGLE.includes(d.f))F[d.f].clear();F[d.f].add(t.value)}else F[d.f].delete(t.value);renderChoose()}
  else if(d.choose){if(t.checked)S.chosen[d.choose]=1;else delete S.chosen[d.choose];save();renderAll()}
  else if(d.sub){const m=R.find(x=>x.id===d.sub);if(t.checked)S.sub[d.sub]=m.makes.min<1?"need":"batch";else delete S.sub[d.sub];save();renderAll()}
  else if(d.subn){S.sub[d.subn]=t.value;save();renderAll()}
  else if(d.n){const r=R.find(x=>x.id===d.n);let n=+t.value;if(!(n>0)){n=r.base}setN(r,n)}
  else if(t.id==="sort"){S.sort=t.value;S.desc=false;save();renderChoose()}
  else if(t.id==="start"&&t.value){const[hh,mm]=t.value.split(":").map(Number);startMin=hh*60+mm;renderCook()}
});
document.addEventListener("input",e=>{if(e.target.id==="q")renderChoose();else if(e.target.id==="pq")renderAll()});
/* An open filter dropdown closes on a click outside it, or on Escape */
document.addEventListener("click",e=>{document.querySelectorAll(".dd[open]").forEach(d=>{if(!d.contains(e.target))d.open=false})});
document.addEventListener("keydown",e=>{const d=e.key==="Escape"&&document.querySelector(".dd[open]");if(d){d.open=false;d.querySelector("summary").focus()}});
document.addEventListener("click",e=>{
  const sb=e.target.closest(".say");if(sb){say(sb.dataset.say);return}
  const card=e.target.closest(".opt");
  const b=e.target.closest("button")||card?.querySelector(".optpick");if(!b)return;
  if(b.dataset.d){const r=R.find(x=>x.id===b.dataset.r);setN(r,Math.max(r.step,Math.round((N(r)+(+b.dataset.d)*r.step)/r.step)*r.step))}
  else if(b.dataset.ropt){const r=R.find(x=>x.id===b.dataset.ropt),o=b.dataset.o,c=b.dataset.c;
    S.opt[r.id]={...S.opt[r.id],[o]:c};save();prep(r);renderAll();
    document.querySelector(`[data-ropt="${r.id}"][data-o="${o}"][data-c="${c}"]`)?.focus()}
  else if(b.dataset.pt){S.pantry=b.dataset.pt;save();renderAll()}
  else if(b.id==="sortdir"){S.desc=!S.desc;save();renderChoose()}
  else if(b.id==="clearf"){Object.values(F).forEach(s=>s.clear());renderChoose()}
  else if(b.id==="nowbtn"){const d=new Date();startMin=d.getHours()*60+d.getMinutes();renderCook()}
  else if(b.id==="clearticks"){S.ticks={};save();renderCook()}
  else if(b.id==="clearhave"){S.have={};save();renderShop()}
  else if(b.id==="startover"){S.chosen={};S.n={};S.have={};S.ticks={};S.sub={};save();renderAll()}
  else if(b.id==="copy"){
    const m=shopItems(),txt=SECTIONS.map((sec,si)=>{const its=Object.keys(m).filter(id=>C[id].s===si&&!S.have[id]);return its.length?sec+"\n"+its.map(id=>`- ${C[id].n}: ${amount(m[id].q,C[id].u).replace(/ /g," ")}`).join("\n"):""}).filter(Boolean).join("\n\n");
    navigator.clipboard.writeText(txt||"Nothing left to buy").then(()=>{$("copied").textContent="Copied"},()=>{$("copied").textContent="Copying is blocked here"});
  }
});
route();
})();
