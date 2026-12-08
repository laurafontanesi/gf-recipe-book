/* Gluten-free Recipe Book: loads the data files (data/*.json and icons/*.svg) and the number formatting
   that the page and the hints share. The data format is described in docs/data-format.md. */

const FR={0.25:"¼",0.5:"½",0.75:"¾"};
/* An amount as the page shows it: grams and millilitres rounded, everything else in quarters. */
function amount(q,u){
  if((u==="g"||u==="ml")&&q>=1000)return Math.round(q/100)/10+(u==="g"?" kg":" l");
  if(u==="g"||u==="ml")return (q>=20?Math.round(q/5)*5:Math.round(q))+" "+u;
  const r=Math.round(q*4)/4,w=Math.floor(r),f=+(r-w).toFixed(2);
  const t=((w||!FR[f])?String(w):"")+(FR[f]||"");
  const un=u==="bag"?(r>1?"bags":"bag"):u==="bar"?(r>1?"bars":"bar"):u;
  return (t||"0")+(un?" "+un:"");
}

/* A hint is a short note worked out from a quantity q:
   {text: "singular|plural" with {n}, per: q per unit of n, round: "round", "ceil" or "quarter", min, fractionOnly}. */
function hintText(h,q){
  if(!h)return "";
  if(h.fractionOnly&&q%1===0)return "";
  let n=q/(h.per||1);
  n=h.round==="ceil"?Math.ceil(n-1e-9):h.round==="round"?Math.round(n):h.round==="quarter"?Math.round(n*4)/4:n;
  if(h.min)n=Math.max(h.min,n);
  const [one,many]=h.text.split("|");
  return ((n>1&&many)?many:one).replace("{n}",h.round==="quarter"?amount(n,""):String(n));
}

/* Reads every data file. Catalogue sections are stored by name and used by index;
   icon file names are replaced by the drawings themselves. */
async function loadRecipeBook(){
  const get=async(path,asText)=>{const res=await fetch(path);if(!res.ok)throw new Error(`${path}: ${res.status}`);return asText?res.text():res.json()};
  const icon=file=>get("icons/"+file,true);
  const [cat,DIETS,notes,COMBOS,CATEGORIES,CUISINES,MAINS,ids,PANTRY]=await Promise.all(["catalogue","diets","notes","combos","categories","cuisines","mains","recipes/index","pantry/index"].map(n=>get(`data/${n}.json`)));
  /* The pantry's cards: one file per pantry tab; each card gets its pantry id p from the file it is in */
  PANTRY.items=(await Promise.all(PANTRY.pantries.map(async pt=>(await get(`data/pantry/${pt.id}.json`)).map(p=>({...p,p:pt.id}))))).flat();
  const SECTIONS=cat.sections.map(s=>s.n),SICON=await Promise.all(cat.sections.map(s=>icon(s.icon)));
  const KINDS={};
  for(const [k,v] of Object.entries(notes.kinds))KINDS[k]={...v,svg:await icon(v.icon)};
  const C={};
  for(const [id,c] of Object.entries(cat.items))C[id]={...c,s:SECTIONS.indexOf(c.s)};
  for(const p of PANTRY.items)for(const k of p.kinds||[])if(k.svg)k.svg=await icon(k.svg);
  const R=await Promise.all(ids.map(async id=>{
    const r=await get(`data/recipes/${id}.json`);
    r.svg=await icon(r.svg);
    for(const o of r.opts||[])for(const c of o.c)if(c.svg)c.svg=await icon(c.svg);
    return r;
  }));
  return {SECTIONS,SICON,C,DIETS,CATEGORIES,CUISINES,MAINS,KINDS,NOTES:notes.notes,R,COMBOS,PANTRY};
}
