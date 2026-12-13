/* Gluten-free Recipe Book: the recipe page. Needs core.js. */
/* Recipe page */
function renderRecipe(r){
  const k=K(r);
  const v=ver(r);
  const opts=r.opts?`<div class="opts"><h3>Your version</h3>${r.opts.map(o=>`<p class="grp">${esc(o.n)}</p><div class="optgrid" role="group" aria-label="${esc(o.n)}">${o.c.map(c=>`<div class="opt${c.svg?" ic":""}${v[o.id]===c.id?" on":""}"><button type="button" class="optpick" data-ropt="${r.id}" data-o="${o.id}" data-c="${c.id}" aria-pressed="${v[o.id]===c.id}">${c.svg?`<span class="oi">${c.svg}</span>`:""}<b>${esc(c.n)}</b></button>${c.d?`<small>${zh(c.d)}</small>`:""}</div>`).join("")}</div>`).join("")}</div>`:"";
  const ing=r.groups.filter(g=>Object.values(r.I).some(x=>x.g===g)).map(g=>`<p class="grp">${esc(g)}</p><ul>${Object.entries(r.I).filter(([,v])=>v.g===g).map(([key,v])=>{const note=v.hint?hintText(v.hint,v.q*k):v.note;return `<li><label><input type="checkbox" ${tk("i:"+r.id+":"+key,"tick")}><span class="n tx">${esc(v.n)}${note?` <i>(${esc(note)})</i>`:""}${labelBadge(v)}${makeLink(v)}${pantryLink(v)}</span><span class="q">${amount(v.q*k,v.u)}</span></label></li>`}).join("")}</ul>`).join("");
  const meth=r.steps.map((s,i)=>{const so=r.solo[s.id];return `<li><label><input type="checkbox" ${tk(r.id+":"+s.id,"tick")}><span class="no">${i+1}</span><span class="tx"><strong>${esc(s.t)}</strong>${stepText(r,s.x)}<span class="m">at ${since(so.st)} · ${dur(s)}</span></span></label></li>`}).join("");
  $("recipe").innerHTML=`<a href="#choose" style="font:400 15px var(--font-label)">← All recipes</a>
  <div class="rtop">${r.svg}<div>
  <p class="sec" style="margin:10px 0 0">${esc(r.cat)}${r.cuisine?" · "+esc(r.cuisine):""}</p><h2 style="font-size:clamp(28px,4vw,40px);margin:2px 0 8px">${esc(r.title)}</h2>
  ${r.native?`<p class="nat"><span class="nt">${zh(r.native.t)}</span>${r.native.r?` ${esc(r.native.r)}`:""}${r.native.m?`: ${esc(r.native.m)}`:""}</p>`:""}
  <span class="chip ${r.status[0]}">${esc(r.status[1])}</span></div></div>
  <p class="lede" style="margin-top:12px">${esc(r.intro)}</p>
  ${usedIn(r)}${inPantry(r)}
  ${r.source?`<p class="src">Adapted from ${r.source.url?`<a href="${esc(r.source.url)}" target="_blank" rel="noopener">${esc(r.source.t)}</a>`:esc(r.source.t)}${r.source.by?`, ${esc(r.source.by)}`:""}</p>`:""}
  <ul class="facts">${r.facts.map(([a,b])=>`<li><b>${esc(a)}</b>${esc(b)}</li>`).join("")}<li><b>Hands-on</b>${r.hands} min</li><li><b>${r.oven?"Total, with cooling":"Total"}</b>${hm(r.total)}</li></ul>
  <p style="margin:-8px 0 20px;max-width:80ch"><span class="sec">Suitable for:</span> ${esc(DIETS.filter(d=>r.diets[d.id]).map(d=>dietLabel(d,r.diets[d.id])).join("; ")||"none of the listed diets")}.</p>
  <div class="go" style="margin:0 0 22px"><label class="pick"><input type="checkbox" data-choose="${r.id}"${S.chosen[r.id]?" checked":""}>Cook today</label>${stepper(r)}</div>
  ${subBox(r)}
  ${opts}
  <div class="adv"><h3>Before you start</h3><ul>${r.ahead.map(a=>`<li>${esc(a)}</li>`).join("")}<li>Equipment: ${esc(r.equip.join(", "))}.</li></ul></div>
  <div class="two"><div class="ing"><h3>Ingredients</h3>${ing}<p class="scalenote">The amount you set changes the quantities here and in the method, not the times. ${esc(r.scaleNote)}</p></div>
  <div class="meth"><h3>Method</h3><ol>${meth}</ol></div></div>
  ${(()=>{const ids=new Set(Object.values(r.I).filter(i=>i.buy).map(i=>i.buy[0]));
    const ns=[...r.notes,...NOTES.filter(n=>(n.ing||[]).some(id=>ids.has(id))||(n.cats||[]).includes(r.cat))].sort((x,y)=>(y.k==="warning")-(x.k==="warning"));
    return ns.length?`<div class="more"><h3>Notes</h3><div class="notegrid">${ns.map(n=>`<div class="note"><span class="ni">${KINDS[n.k].svg}</span><div><small>${esc(KINDS[n.k].n)}</small><b>${zh(n.t)}</b><p>${zh(n.d)}</p></div></div>`).join("")}</div></div>`:""})()}
  ${r.history?`<div class="more"><h3>Version history</h3><table class="stack"><thead><tr><th>Version</th><th>Date</th><th>Changes</th><th>Result</th></tr></thead><tbody>${r.history.map(x=>`<tr><td data-l="Version">${esc(x[0])}</td><td data-l="Date" style="white-space:nowrap">${esc(x[1])}</td><td data-l="Changes">${esc(x[2])}</td><td data-l="Result">${esc(x[3])}</td></tr>`).join("")}</tbody></table></div>`:""}`;
}

