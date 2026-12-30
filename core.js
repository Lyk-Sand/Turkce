/* Core: course data, saved progress, schedule, sound, word display. */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=a=>a[Math.random()*a.length|0],shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const WEEKS=DATA.weeks,LEX=DATA.lex,DAYS=WEEKS.length*5,PASS=.8;
// every sentence gets a stable id: week*100 + day*10 + line
const ALL=[],BY={};let lastQ=null;
WEEKS.forEach((w,wi)=>w.d.forEach((d,di)=>{lastQ=null;d.s.forEach((s,i)=>{const o={id:wi*100+di*10+i,w:wi,d:di,k:s[0],home:s[1],m:s[2],en:s[3],note:s[4]};
  if(s[0]==='Q'){lastQ=o;o.ans=[]}else if(s[0]==='A'&&lastQ){o.q=lastQ.id;lastQ.ans.push(o.id)}else if(s[0]==='-')lastQ=null;ALL.push(o);BY[o.id]=o})}));
// work out which words are new in each sentence, so they can be highlighted
{const seen=new Set();for(const s of ALL){s.words=s.m.split(/\s+/).filter(t=>/[\p{L}\d]/u.test(t)).map(t=>parse(t,LEX));s.text=plain(s.m);s.fresh=s.words.map(w=>{if(!w.key||seen.has(w.key)||'eq'.includes(w.pos)&&w.key.length<3)return false;seen.add(w.key);return true})}}
const dayS=(w,d)=>ALL.filter(s=>s.w===w&&s.d===d),weekS=w=>ALL.filter(s=>s.w===w);

/* ---------- saved progress ---------- */
const KEY='turkce-v1';
const blank=()=>({v:2,start:null,done:{},parts:{},warm:{},tests:{},srs:{},xp:0,home:{},missions:{},skill:{},log:{},ghost:'',set:{col:'both',speed:1,sfx:true,voice:'',src:'built',mic:0},run:null,at:0});
/* Loads any saved progress. Version 1 used every fifth day for the test; now it's a lesson and the test stands on its own. */
function adopt(j){const o=Object.assign(blank(),j,{set:Object.assign(blank().set,j.set)});if(!(j.v>=2)){for(let w=0;w<WEEKS.length;w++){const i=w*5+4,p=o.parts[i];if(p){o.warm[w]=[p[0]||0,p[1]||0];delete o.parts[i]}}
  if(o.run&&o.run.type==='part'&&o.run.day%5===4)Object.assign(o.run,{type:'warm',w:o.run.day/5|0});o.v=2}return o}
let S=blank();try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.v)S=adopt(j)}catch(e){}
let cloud=null,cloudT=0,canSave=true;
function save(){S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S));canSave=true}catch(e){canSave=false}if(cloud){clearTimeout(cloudT);cloudT=setTimeout(()=>cloud.set({json:JSON.stringify(S),at:S.at}).catch(()=>{}),2500)}}
// When this runs as a Claude page, progress also follows the account between phone and iPad.
(async()=>{try{if(!window.claude||!claude.use)return;const db=await claude.use('db'),u=await claude.use('user');if(!db||!u)return;const id=await u.id();if(!id)return;const ref=db.doc('data/users/'+id+'/progress');const sn=await ref.get();if(sn.metadata&&sn.metadata.fromCache)return;
  const r=sn.exists?sn.data():null;if(r&&r.at>S.at&&$('#run').hidden){S=adopt(JSON.parse(r.json));try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}cloud=ref;show(tab)}else{cloud=ref;if(S.start&&(!r||S.at>r.at))save()}}catch(e){}})();

/* ---------- schedule: Monday to Friday, no pauses ---------- */
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dt=s=>{const[a,b,c]=s.split('-');return new Date(+a,b-1,+c,12)};
const today=()=>iso(window.NOW?new Date(window.NOW):new Date());
const add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)},wkd=s=>{const g=dt(s).getDay();return g>0&&g<6};
const nice=(s,o={weekday:'long',month:'long',day:'numeric'})=>dt(s).toLocaleDateString('en-US',o);
function schedDate(i){let s=S.start,n=-1;for(;;){if(wkd(s)&&++n===i)return s;s=add(s,1)}} // date lesson i falls on
function due(upTo){let n=0,s=S.start;while(s<=upTo&&n<DAYS){if(wkd(s))n++;s=add(s,1)}return n}
const doneN=()=>Object.keys(S.done).length;
const passed=w=>!!(S.tests[w]&&S.tests[w].pass);
/* where you are: the first unfinished lesson, or the week's test once its five lessons are done */
function pos(){for(let w=0;w<WEEKS.length;w++){for(let k=0;k<5;k++)if(!S.done[w*5+k])return{w,k,day:w*5+k};if(!passed(w))return{w,test:1}}return null}
function pace(){const t=today(),d=doneN(),before=due(add(t,-1)),incl=due(t);if(d<before)return{n:before-d,k:'behind'};if(d>incl)return{n:d-incl,k:'ahead'};return{n:0,k:'even',did:d>=incl&&incl>0,wait:incl===0}}
const log=()=>S.log[today()]=S.log[today()]||{xp:0,a:0,d:0};
const lvl=x=>Math.floor(Math.sqrt(x/150))+1,lvlAt=l=>150*(l-1)*(l-1);
const RANK=[[1,'Visitor'],[5,'Regular'],[9,'Neighbor'],[13,'Local'],[18,'İstanbullu']],rank=l=>RANK.filter(r=>r[0]<=l).pop()[1];
function xp(n){const a=lvl(S.xp);S.xp+=n;log().xp+=n;const b=lvl(S.xp);if(b>a){const p=DATA.bonus.find(x=>x.l>a&&x.l<=b);toast(p?`Level ${b}. Unlocked: ${p.t}`:`Level ${b}`)}}
function mark(i){if(!S.done[i]){S.done[i]=today();log().d++;xp(50)}}
/* spaced review: right answers push a sentence further away */
const GAP=[0,1,3,7,16,35,70];
function srs(id,ok){const r=S.srs[id]||{b:0,d:today()};r.b=ok?Math.min(6,r.b+(r.d<=today()||r.b===0?1:0)):Math.max(0,r.b-2);r.d=add(today(),GAP[r.b]);S.srs[id]=r}
const dueS=()=>Object.keys(S.srs).filter(i=>BY[i]&&S.srs[i].d<=today()).sort((a,b)=>S.srs[a].b-S.srs[b].b).map(Number);
function skill(k,ok){const s=S.skill[k]=S.skill[k]||[0,0];s[0]=s[0]*.985+(ok?1:0);s[1]=s[1]*.985+1}

/* ---------- sound ---------- */
/* Effects are ordinary audio clips, not Web Audio. iPhones quietly pause Web Audio in Home Screen apps,
   which is why the ding used to go missing and then turn up when the app was reopened. */
const FXU={},FX={};for(const k in SFX){const b=atob(SFX[k][1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);FXU[k]=URL.createObjectURL(new Blob([u],{type:SFX[k][0]}))}
const fxNew=k=>{const a=new Audio();a.preload='auto';a.src=FXU[k];return FX[k]=a};for(const k in SFX)fxNew(k);
function sound(k){if(!S.set.sfx||!FX[k])return;const a=FX[k];let tried=false;const again=()=>{if(tried)return;tried=true;try{a.pause()}catch(e){}const p=fxNew(k).play();p&&p.catch(()=>{})};
  try{a.currentTime=0;const p=a.play();p&&p.catch(again)}catch(e){again()}setTimeout(()=>{if(FX[k]===a&&!a.ended&&a.currentTime===0)again()},260)} // didn't start? play a fresh copy
const ping=ok=>sound(ok?'ok':'no'),quietFx=()=>['part','day'].forEach(k=>FX[k].pause());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)for(const k in SFX)fxNew(k)});
/* turns an audio file into samples without needing a live audio engine */
async function decode(ab){const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;let c;try{c=new C(1,1,22050)}catch(e){c=new C(1,1,44100)}return new Promise((ok,no)=>{const p=c.decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)})}
/* iPhones hand over the voice list late, and Safari often leaves out voices the person downloaded.
   So: keep checking for a while, and never treat an empty list as proof that Turkish won't play. */
let voices=[],voicesSettled=false;const synth=window.speechSynthesis;
const vRank=v=>/premium/i.test(v.voiceURI+v.name)?0:/enhanced/i.test(v.voiceURI+v.name)?1:/eloquence|super-compact/i.test(v.voiceURI)?3:2;
function loadV(){const n=voices.length;try{voices=synth?synth.getVoices().filter(v=>/^tr\b|^tr[-_]|^tur/i.test(v.lang)).sort((a,b)=>vRank(a)-vRank(b)):[]}catch(e){voices=[]}if(voices.length!==n&&typeof paintVoice==='function')paintVoice()}
if(synth){loadV();if(synth.addEventListener)synth.addEventListener('voiceschanged',loadV);else synth.onvoiceschanged=loadV;[200,700,1500,3000].forEach(t=>setTimeout(loadV,t))}
setTimeout(()=>{voicesSettled=true;if(typeof paintVoice==='function')paintVoice()},3300);
const SAY={slm:'selam',nbr:'naber',tmm:'tamam','tşkler':'teşekkürler',kib:'kendine iyi bak',tv:'televizyon'};
let CL={},CLIPS=[],playing=null,refLen={};
const norm=s=>s.normalize('NFC').toLocaleLowerCase('tr').replace(/\u0307/g,'').replace(/['’‘ʼ`´]/g,'').replace(/[^\p{L}\p{N}\s-]/gu,' ').replace(/\s+/g,' ').trim();
/* ---------- built-in voice: MP3s holding every phrase and word, cut up with the index in voice.js ---------- */
let VB=null,vState=typeof VOICE==='undefined'?'none':'loading',vLoad=null;
function getVoice(){if(vState==='none'||VB)return;vState='loading';vLoad=Promise.all(VOICE_FILES.map(f=>fetch(f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}))).then(a=>{const u=new Uint8Array(a.reduce((n,b)=>n+b.byteLength,0));let o=0;a.forEach(b=>{u.set(new Uint8Array(b),o);o+=b.byteLength});VB=u.buffer;vState='ready';if(typeof paintVoice==='function')paintVoice()}).catch(()=>{vState='failed';if(typeof paintVoice==='function')paintVoice()})}
getVoice();
const inBuilt=k=>vState!=='none'&&S.set.src!=='phone'&&VOICE[k];
/* best recording for a line: a real clip if you added one, then the built-in voice */
function clipOf(text){const k=norm(text),c=CL[k];if(c)return c;const v=inBuilt(k);if(!v||!VB)return null;return{b:new Blob([VB.slice(v[0],v[0]+v[1])],{type:'audio/mpeg'}),d:v[2]/100}}
// one player, reused, so iPhones let it speak again after the first tap
const player=new Audio();player.preload='auto';let pUrl='',pDone=null,primed=false;player.onended=()=>{playing=null;const f=pDone;pDone=null;f&&f()};
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function prime(){if(primed)return;primed=true;if(!playing){player.src=SILENT;player.play().catch(()=>{})}}
document.addEventListener('pointerup',prime,{once:true,capture:true});
function playBlob(b){hush();primed=true;playing=b;if(pUrl)URL.revokeObjectURL(pUrl);player.src=pUrl=URL.createObjectURL(b);player.defaultPlaybackRate=player.playbackRate=1;player.play().catch(()=>{})}
let busy=false;function hush(){pDone=null;try{if(synth&&(synth.speaking||synth.pending)){busy=true;synth.cancel()}}catch(e){}if(playing){player.pause();playing=null}}
function say(text,rate=1,done){hush();rate*=S.set.speed;const k=norm(text);
  if(!CL[k]&&inBuilt(k)&&!VB&&vState==='loading'){const me=playing={};player.pause();vLoad.then(()=>{if(playing===me){playing=null;say(text,rate/S.set.speed,done)}});return}
  const c=clipOf(text);if(c){primed=true;playing=c;pDone=done||null;if(pUrl)URL.revokeObjectURL(pUrl);player.src=pUrl=URL.createObjectURL(c.b);player.defaultPlaybackRate=player.playbackRate=rate;player.preservesPitch=player.webkitPreservesPitch=true;player.play().catch(()=>{});return}
  phoneSay(text,k,rate,done)}
/* the phone's own voice: used if you choose it, or if a line has no recording */
function phoneSay(text,k,rate,done){if(!synth)return done&&done();loadV();const u=new SpeechSynthesisUtterance(text.split(/(\s+)/).map(w=>{const k=norm(w);return SAY[k]?w.toLocaleLowerCase('tr').replace(k,SAY[k]):w}).join(''));
  u.lang='tr-TR';const v=voices.find(v=>v.voiceURI===S.set.voice)||voices[0];if(v)u.voice=v;u.rate=rate;let t0=0;u.onstart=()=>t0=performance.now();u.onend=()=>{if(t0)refLen[text]=(performance.now()-t0)/1000*rate;done&&done()};window._u=u;const go=()=>{try{synth.resume()}catch(e){}synth.speak(u)};if(busy){busy=false;setTimeout(go,40)}else go()}
const paceFor=w=>w<4?.8:w<9?.92:w<15?1.04:1.14; // listening speeds up as weeks go by

/* ---------- showing Turkish ---------- */
const I={snd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
 ok:'<svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'};
let POP=[];
function wordH(w,key){const m=S.set.col,job=m==='both'||m==='job',end=m==='both'||m==='end';POP.push(w);
  return `<span class="w${key?' key':''}" role="button" tabindex="0" data-w="${POP.length-1}">${esc(w.pre)}${w.segs.map((g,i)=>i===0?`<span class="${job?'g'+w.pos:''}">${esc(g.s)}</span>`:`<span class="${end?'e e'+g.g:job?'g'+w.pos:''}">${esc(g.s.replace(/^[+~]/,''))}</span>`).join('')}${esc(w.post)}</span>`}
const trH=(s,cls='',hl=true)=>`<div class="tr ${cls}" lang="tr">${s.words.map((w,i)=>wordH(w,hl&&s.fresh&&s.fresh[i])).join(' ')}</div>`;
const mk=(m,en,note)=>({m,en,note:note||'',text:plain(m),words:m.split(/\s+/).map(t=>parse(t,LEX)),fresh:[]});
const sndB=(text,label='Listen',cls='',rate=1)=>`<button class="snd ${cls}" data-say="${esc(text)}" data-rate="${rate}">${I.snd}${label}</button>`;
const colSeg=()=>`<div class="seg" role="group" aria-label="Word colors">${[['both','Both'],['job','By job'],['end','Endings'],['off','Off']].map(([k,t])=>`<button data-col="${k}" aria-pressed="${S.set.col===k}">${t}</button>`).join('')}</div>`;
const colKey=()=>S.set.col==='off'?'':`<p class="sm key">${S.set.col!=='end'?'<span class="gv">verb</span> · <span class="gn">noun</span> · <span class="gj">describing</span> · <span class="gc">connector</span> · <span class="gq">question</span>':''}${S.set.col==='both'?'<br>':''}${S.set.col!=='job'?'<span class="e et">time</span> · <span class="e ep">person</span> · <span class="e ec">place</span> · <span class="e eo">whose</span> · <span class="e en">not</span>':''}</p>`;
const JOB={v:'verb',n:'noun',p:'person or thing',j:'describing word',c:'connector',q:'question word',e:'set word'};
function popW(w){const t=w.segs.map(g=>g.s.replace(/^[+~]/,'')).join('');pop(`<div class="row"><div class="grow"><div class="tr" lang="tr">${esc(t)}</div><p class="dim">${JOB[w.pos]||''}</p></div>${sndB(t,'','',.8)}</div>
 ${w.segs.map((g,i)=>`<div class="row" style="align-items:baseline"><b class="${i?'e e'+g.g:'g'+w.pos}" lang="tr" style="font-size:22px;min-width:4.4em">${i?'-':''}${esc(g.s.replace(/^[+~]/,''))}</b><span class="grow">${esc(g.m||'')}</span></div>`).join('')}<button data-close>Close</button>`);say(t,.85)}
function pop(h){$('#popin').innerHTML=h;$('#pop').hidden=$('#veil').hidden=false;$('#pop').scrollTop=0}
const unpop=()=>{$('#pop').hidden=$('#veil').hidden=true};
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>{e.style.opacity=0;setTimeout(()=>e.hidden=true,300)},2400)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-say],[data-w],[data-col],[data-close]');if(!b){if(e.target.id==='veil')unpop();return}
  if(b.dataset.say!==undefined)say(b.dataset.say,+b.dataset.rate||1);else if(b.dataset.w!==undefined)popW(POP[b.dataset.w]);else if(b.dataset.col){S.set.col=b.dataset.col;save();if(!$('#run').hidden)redraw();else show(tab,true)}else unpop()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.w!==undefined){e.preventDefault();popW(POP[e.target.dataset.w])}if(e.key==='Escape')unpop()});

/* ---------- optional pack of real recordings, kept in the browser's database ---------- */
const idb=f=>new Promise((ok,no)=>{const r=indexedDB.open('turkce-clips',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onerror=()=>no(r.error);r.onsuccess=()=>{const t=r.result.transaction('c','readwrite'),q=f(t.objectStore('c'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)}});
function useClips(list){CLIPS=list.map(c=>({t:c.t,b:c.b}));CL={};CLIPS.forEach(c=>CL[norm(c.t)]=c)}
async function loadPack(file){const j=JSON.parse(await file.text());if(!j||!Array.isArray(j.clips))throw Error('not a clip pack');const list=j.clips.filter(c=>typeof c.t==='string'&&typeof c.a==='string').map(c=>{const b=atob(c.a),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return{t:c.t.slice(0,300),b:new Blob([u],{type:/^audio\/[\w.+-]+$/.test(c.m)?c.m:'audio/mpeg'})}});await idb(s=>s.put(list,'pack'));useClips(list);return list.length}
idb(s=>s.get('pack')).then(l=>{if(l&&l.length)useClips(l)}).catch(()=>{});
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}
if(!window.claude&&'serviceWorker'in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
