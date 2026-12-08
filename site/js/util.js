/* Gluten-free Recipe Book: small helpers shared by every view: escaping, Chinese terms read aloud, times.
   Loaded first; needs nothing else. */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* Chinese terms: marked as Chinese, each with a read-aloud button when the browser can speak */
const CAN_SAY="speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;
const SPK=`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/><path d="M11 5.5q1.5 2.5 0 5M12.8 4q2.6 4 0 8" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>`;
const zh=s=>esc(s).replace(/[\u3400-\u9fff]+/g,m=>`<span class="zt"><span lang="zh">${m}</span>${CAN_SAY?`<button type="button" class="say" data-say="${m}" aria-label="Read ${m} aloud" title="Read aloud">${SPK}</button>`:""}</span>`);
/* The browser's Chinese voices, best first: downloaded premium or enhanced voices, then natural (neural) ones,
   then Google's, then the rest; mainland Mandarin before other Chinese. The reader's choice is kept in this browser. */
const voiceRank=v=>(/premium/i.test(v.name)?40:/enhanced|natural|neural/i.test(v.name)?30:/google/i.test(v.name)?20:0)+(/^(zh|cmn)[-_](CN|Hans)/i.test(v.lang)?5:0);
const zhVoices=()=>CAN_SAY?speechSynthesis.getVoices().filter(v=>/^(zh|cmn)/i.test(v.lang)).sort((a,b)=>voiceRank(b)-voiceRank(a)||a.name.localeCompare(b.name)):[];
const savedVoice=()=>{try{return localStorage.getItem("rb-voice")||""}catch(e){return ""}};
function say(text){
  speechSynthesis.cancel();
  const vs=zhVoices(),v=vs.find(x=>x.name===savedVoice())||vs[0],u=new SpeechSynthesisUtterance(text);
  u.lang=v?v.lang:"zh-CN";u.rate=0.8;if(v)u.voice=v;
  speechSynthesis.speak(u);
}
/* The "Chinese voice" menu at the foot of the page, shown when the browser has more than one Chinese voice */
function renderVoices(){
  const sel=$("voice"),vs=zhVoices();
  if(!sel)return;
  $("voicepick").hidden=vs.length<2;
  const cur=(vs.find(x=>x.name===savedVoice())||vs[0]||{}).name;
  sel.innerHTML=vs.map(v=>`<option value="${esc(v.name)}"${v.name===cur?" selected":""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("");
}
const pad=n=>String(n).padStart(2,"0");
const hm=m=>m>=1440?`${Math.floor(m/1440)} d ${Math.floor(m%1440/60)} h`:m>=60?`${Math.floor(m/60)} h ${pad(m%60)} min`:`${m} min`;
/* Time since the start of a recipe, as "0:05" or "day 2, 9:30" */
const since=m=>(m>=1440?`day ${Math.floor(m/1440)+1}, `:"")+`${Math.floor(m%1440/60)}:${pad(m%60)}`;
const dur=s=>(s.a?`${hm(s.a)} hands-on`:"")+(s.a&&s.w?", then ":"")+(s.w?`${hm(s.w)} ${s.wl||"hands-off"}`:"");
