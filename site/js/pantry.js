/* Gluten-free Recipe Book: the Pantry tab, one sub-tab per cuisine (pantries); cards with kinds span two columns. Each card (data/pantry/<tab>.json) names the shopping items it stands
   for (c) and the recipe that makes it at home (rec); the recipes that use it are worked out from those,
   in every version, so the links stay in step with the recipes. A card can list kinds (with drawings)
   and tips (choose, use, keep). Needs data.js. */

/* What the pantry search looks in: the card's name, original name and romanisation, what it is, its kinds and its brands */
const pantryText=p=>[p.n,p.native?.t,p.native?.r,p.what,...(p.kinds||[]).flatMap(k=>[k.n,k.native?.t,k.native?.r]),...(p.brands||[]).map(b=>b.n)].filter(Boolean).join(" ").toLowerCase();
const pantryFound=(p,q)=>!q||pantryText(p).includes(q);
/* Recipes that use a pantry item, apart from the recipe that makes it: those with an ingredient that opens this card */
function pantryUses(p,R,P){
  return R.filter(r=>r.id!==p.rec&&Object.values((r.orig||r).I).some(i=>pantryFor(i,P)===p))
    .sort((a,b)=>a.title.localeCompare(b.title));
}
/* The pantry card for one ingredient: the card of what it is. An ingredient made at home (rec) opens the card of that
   recipe's item, even when its shopping item (a fallback such as chili crisp) has a card of its own; otherwise the
   card of its shopping item */
function pantryFor(it,P){
  return P.items.find(p=>it.rec&&p.rec===it.rec)||P.items.find(p=>it.buy&&p.c.includes(it.buy[0]));
}
/* A brand's physical shops (a map link or none) and online shops, on separate lines */
function shopLine(p,online,label,esc){
  const l=(p.shops||[]).filter(x=>!!x.online===online);
  return l.length?`<p class="pl"><span class="sec">${label}:</span> ${l.map(x=>x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.t)}</a>`:esc(x.t)).join(" · ")}</p>`:"";
}
/* The Pantry tab: the sub-tabs (with "matches of all" counts while a search q is typed), the current tab's line and its cards */
function renderPantry(P,R,esc,zh,cur,q=""){
  const link=r=>`<a href="#${r.id}">${esc(r.title)}</a>`;
  const count=t=>{const all=P.items.filter(p=>p.p===t.id);return q?`${all.filter(p=>pantryFound(p,q)).length} of ${all.length}`:String(all.length)};
  const tabs=`<div class="filters ptabs" role="group" aria-label="Pantry">${P.pantries.map(t=>`<button type="button" class="fchip" data-pt="${t.id}" aria-pressed="${t.id===cur}">${esc(t.n)} (${count(t)})</button>`).join("")}</div>`;
  const pt=P.pantries.find(t=>t.id===cur);
  const body=P.sections.map(sec=>{
    const its=P.items.filter(p=>p.s===sec&&p.p===cur&&pantryFound(p,q));
    if(!its.length)return "";
    return `<section class="pan"><h3>${esc(sec)}</h3><div class="pgrid">${its.map(p=>{
      const mk=p.rec&&R.find(r=>r.id===p.rec),used=pantryUses(p,R,P),sub=p.gn==="contains",chip=(m,k)=>`<span class="gf ${m[k].c}">${esc(m[k].t)}</span>`;
      const line=(label,t)=>t?`<p><span class="sec">${label}:</span> ${zh(t)}</p>`:"";
      return `<article class="pc${(p.kinds||[]).length?" wide":""}" id="pantry-${p.id}">
        <div class="ph"><b>${esc(p.n)}</b>${p.native?` <span class="pn">${zh(p.native.t)} ${esc(p.native.r||"")}</span>`:""}</div>
        ${(mk&&!sub)||p.guide?`<div class="ptop">${mk&&!sub?`<a class="gf home" href="#${mk.id}">${esc(P.make)}: ${esc(mk.short)}</a>`:""}${p.guide?`<a class="gf guide" href="${esc(p.guide.url)}" target="_blank" rel="noopener">Guide: ${esc(p.guide.t)}</a>`:""}</div>`:""}
        ${used.length?`<details class="used"><summary><span class="sec">Used in</span> ${used.length} recipe${used.length>1?"s":""}</summary><ul>${used.map(r=>`<li>${link(r)}</li>`).join("")}</ul></details>`:""}
        ${line("What it is",p.what)}
        ${(p.kinds||[]).length?`<div class="pk">${p.kinds.map(k=>`<div class="pki">${k.svg||""}<div><b>${esc(k.n)}</b> <span class="pn">${zh(k.native.t)} ${esc(k.native.r)}</span> <span class="ktag">${esc(k.tag)}</span><small>${zh(k.d)}</small></div></div>`).join("")}</div>`:""}
        ${line("How it is used",p.how)}${line("Storage",p.keep)}${line("What to look for",p.look)}
        <p><span class="sec">Gluten:</span> ${chip(P.general,p.gn)}${p.gtext?" "+zh(p.gtext):""}</p>
        ${sub&&(p.sub||mk)?`<p><span class="sec">GF substitute:</span> ${p.sub?zh(p.sub):""}${mk?` <a href="#${mk.id}">${esc(mk.title)}</a>`:""}</p>`:""}
        ${(p.brands||[]).map(br=>`<div class="pbrand">${br.n?`<p><span class="sec">Brand:</span> ${zh(br.n)}</p>`:""}<p>${chip(P.brand,br.gf)}${br.why?" "+zh(br.why):""}</p>${shopLine(br,false,"Shops",esc)}${shopLine(br,true,"Buy online",esc)}</div>`).join("")}
        ${p.note?`<p>${zh(p.note)}</p>`:""}
      </article>`}).join("")}</div></section>`;
  }).join("");
  return tabs+(pt.d?`<p class="lede">${zh(pt.d)}</p>`:"")+(body||`<p class="empty">${q?"No pantry card matches this search.":"Nothing here yet."}</p>`);
}
