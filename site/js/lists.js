/* Gluten-free Recipe Book: view 1 (choose recipes) and view 2 (shopping list). Needs core.js and filters.js. */
/* View 1: choose */
function renderChoose(){
  const q=$("q").value.trim().toLowerCase();
  renderFilters(q);
  const list=chooseList(q);
  $("nomatch").hidden=list.length>0;
  $("cards").innerHTML=list.map(r=>`<article class="rc${S.chosen[r.id]?" on":""}">
    <div class="top">${r.svg}<div><span class="sec">${esc(r.cat)}${r.cuisine?" · "+esc(r.cuisine):""}</span><h3><a href="#${r.id}">${esc(r.title)}</a></h3>${r.native?`<span class="sec" lang="${esc(r.native.lang||"zh")}">${esc(r.native.t)}</span> `:""}<span class="chip ${r.status[0]}">${esc(r.status[1])}</span></div></div>
    <div class="tags"><span>${hm(r.total)} total, ${r.hands} min hands-on</span></div>
    ${r.opts?`<div class="tags">Version: ${esc(verName(r))} · <a href="#${r.id}">change</a></div>`:""}
    <div class="diets">${DIETS.filter(d=>r.diets[d.id]).map(d=>`<span class="dt" title="${esc(dietLabel(d,r.diets[d.id]))}">${esc(d.n)}${r.diets[d.id].check.length||r.diets[d.id].without.length?"*":""}</span>`).join("")}</div>
    <div class="act"><label class="pick"><input type="checkbox" data-choose="${r.id}"${S.chosen[r.id]?" checked":""}>Cook today</label>${stepper(r)}</div>
    ${subBox(r)}
    <a href="#${r.id}" style="font:400 14px var(--font-label)">Open the recipe</a>
  </article>`).join("");
  const c=chosen(),subs=cooking().filter(r=>!S.chosen[r.id]);
  const said=rs=>rs.map(r=>`${SUBN[r.id]?batchLabel(r,N(r)):amount(N(r),"")+" "+yl(r,N(r))} of ${r.short.toLowerCase()}`).join(", ");
  $("gosum").textContent=c.length?`Chosen: ${said(c)}.${subs.length?` Also making: ${said(subs)}.`:""}`:"No recipes chosen yet.";
  $("n-chosen").textContent=c.length?`(${c.length})`:"";
}

/* View 2: shopping list. The chosen recipes and the ticked sub-recipes; an ingredient made by a recipe that is being
   cooked is not bought (its buy is the shop-bought fallback). */
function shopItems(){
  const m={},rs=cooking(),made=new Set(rs.map(r=>r.id));
  rs.forEach(r=>{const k=K(r);Object.values(r.I).forEach(it=>{if(!it.buy||made.has(it.rec))return;const[id,q]=it.buy;(m[id]=m[id]||{q:0,for:new Set()}).q+=q*k;m[id].for.add(r.short.toLowerCase())})});
  return m;
}
function renderShop(){
  const m=shopItems(),ids=Object.keys(m);
  if(!ids.length){$("shop").innerHTML=`<p class="empty">Choose at least one recipe first. <a href="#choose">Go to step 1</a>.</p>`;$("shopsum").textContent="";$("n-shop").textContent="";return}
  const left=ids.filter(id=>!S.have[id]).length;
  $("shopsum").textContent=`${left} of ${ids.length} items still to buy`;
  $("n-shop").textContent=`(${left})`;
  $("shop").innerHTML=SECTIONS.map((sec,si)=>{
    const its=ids.filter(id=>C[id].s===si).sort((a,b)=>C[a].n.localeCompare(C[b].n));
    if(!its.length)return "";
    return `<section><h3><span class="si">${SICON[si]||""}</span>${esc(sec)}</h3><ul>${its.map(id=>{const c=C[id],x=hintText(c.hint,m[id].q);return `<li><label><input type="checkbox" ${tk(id,"have")}><span class="tx">${esc(c.n)}${gBadge(id)}${x?` <i style="font:300 14px var(--font-label);font-style:normal;color:var(--muted)">(${esc(x)})</i>`:""}<span class="for">for ${esc([...m[id].for].join(" and "))}</span></span><span class="q">${amount(m[id].q,c.u)}</span></label></li>`}).join("")}</ul></section>`;
  }).join("");
}

