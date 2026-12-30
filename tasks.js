/* Lesson engine: a queue of small tasks. Every task is plain data, so a half-finished lesson survives closing the app. */
let R=null,cu=null,answered=false;
const PARTS=['Learn it','Build it','Hear it, say it'],WARM=['Mix the week','Hold the conversation'];
const pool=w=>ALL.filter(s=>s.w<=Math.max(w,1));
const words=s=>s.words.map(w=>w.segs.map(g=>g.s.replace(/^[+~]/,'')).join(''));
const T=(k,i,x)=>Object.assign({k,i},x);
const some=(a,n)=>shuf(a).slice(0,n);

/* ---------- what goes into each part ---------- */
function partQ(day,p){const w=day/5|0,d=day%5,s=dayS(w,d),q=s.filter(x=>x.ans&&x.ans.length);
  if(p===0){const o=[T('focus',0,{w,d})];s.forEach((x,i)=>{o.push(T('card',x.id));if(i%2)o.push(T('mean',s[i-1].id));});some(s,4).forEach((x,i)=>o.push(T(i%2?'hear':'mean',x.id)));return o}
  if(p===1){const o=shuf(s).map(x=>T('blocks',x.id));some(s.filter(canEnd),3).forEach(x=>o.push(T('end',x.id)));some(s.filter(canBuild),3).forEach(x=>o.push(T('build',x.id)));
    const ty=s.slice().sort((a,b)=>a.words.length-b.words.length).slice(0,4);return mixIn(o,some(ty,3).map(x=>T('type',x.id)))}
  const old=dueS().filter(i=>!s.some(x=>x.id===i)).slice(0,6);
  return [...some(s.filter(canSplit),2).map(x=>T('split',x.id)),...some(s,3).map(x=>T('dict',x.id)),...q.map(x=>T('reply',x.id)),...some(s,3).map(x=>T('shadow',x.id)),...old.map(any)]}
/* optional warm-ups before the week's test */
function warmQ(w,p){const s=weekS(w);if(p===0)return some(s,14).map(x=>any(x.id));return [...some(s.filter(x=>x.ans&&x.ans.length),8).flatMap((x,i)=>[T('reply',x.id),...(i%2?[T('shadow',pick(x.ans))]:[])]),T('mission',0,{w})]}
const any=id=>{const s=BY[id];const k=shuf(['blocks','type','dict','hear','end','mean'].concat(s.ans&&s.ans.length?['reply','reply']:[])).find(k=>k!=='end'||canEnd(s));return T(k,id)};
const mixIn=(a,b)=>{a=a.slice();b.forEach((x,i)=>a.splice(Math.min(a.length,3+i*4),0,x));return a};
function testQ(w){const s=shuf(weekS(w)),o=[];let n=0;const take=(k,c,f=()=>1)=>{for(const x of s){if(!c)break;if(x.u||!f(x))continue;x.u=1;c--;o.push(T(k,x.id))}};
  s.forEach(x=>x.u=0);take('reply',3,x=>x.ans&&x.ans.length);take('hear',3);take('dict',2,x=>x.words.length<8);take('type',2,x=>x.words.length<6);take('end',2,canEnd);take('blocks',3);s.forEach(x=>delete x.u);return shuf(o)}
const endable=w=>w.segs.length>1&&'tpcon'.includes(w.segs[w.segs.length-1].g);
const canEnd=s=>s.words.some(endable),canBuild=s=>s.words.some(w=>w.segs.length>2),canSplit=s=>{const l=words(s).join('').length;return s.words.length>2&&l<30};

/* ---------- running ---------- */
function start(run){hush();quietFx();R=Object.assign({pos:0,ok:0,n:0,miss:[],t0:Date.now()},run);R.total=R.q.length;S.run=R;save();$('#run').hidden=false;document.body.style.overflow='hidden';step()}
function startPart(day,p){start({type:'part',day,part:p,w:day/5|0,title:PARTS[p],q:partQ(day,p)})}
function startWarm(w,p){start({type:'warm',w,part:p,title:WARM[p],q:warmQ(w,p)})}
function startTest(w){const t=S.tests[w];if(t&&t.need&&t.need.length&&!t.pass)return startFix(w);start({type:'test',w,title:'Week '+(w+1)+' test',q:testQ(w)})}
function startFix(w){const q=[];S.tests[w].need.forEach(id=>{if(BY[id])q.push(T('card',id),T('blocks',id),T(pick(['hear','dict']),id))});start({type:'fix',w,title:'Fix what tripped you',q})}
function startReview(){let q=dueS().slice(0,15).map(any);if(q.length<8){const know=Object.keys(S.srs).map(Number).filter(i=>BY[i]&&!q.some(t=>t.i===i));q=q.concat(some(know,12-q.length).map(any))}if(!q.length){toast('Finish a lesson first');return}start({type:'practice',title:'Extra practice',w:(pos()||{w:21}).w,q})}
function startReal(){start({type:'practice',title:'Real voices',w:0,q:some(CLIPS.map((c,i)=>[c,i]).filter(([c])=>{const n=norm(c.t).split(' ').length;return n>1&&n<9}),10).flatMap(([c,i])=>[T('real',0,{c:i}),T('shadow',0,{c:i})])})}
function resume(){R=S.run;if(!R)return;$('#run').hidden=false;document.body.style.overflow='hidden';step()}
function quit(keep){hush();stopRec();if(!keep){S.run=null}save();$('#run').hidden=true;document.body.style.overflow='';R=null;show(view?'course':'today')}
function step(){hush();stopRec();answered=false;if(!R)return;if(R.pos>=R.q.length)return finish();cu=R.q[R.pos];S.run=R;save();draw()}
function topbar(){$('#rtop').innerHTML=`<button id="rx" aria-label="Leave lesson">×</button><div class="bar" role="progressbar" aria-label="Lesson progress"><i style="width:${100*R.pos/R.q.length}%"></i></div><span class="dim sm">${esc(R.title)}</span>`;
  $('#rx').onclick=()=>{pop(`<h2>Leave this lesson?</h2><p class="dim">Your place is saved, so you can pick up from this exact spot.</p><button class="go" id="px">Save and leave</button><button data-close>Keep going</button>`);$('#px').onclick=()=>{unpop();quit(true)}}}
const foot=(h,c='')=>{$('#rfoot').className=c;$('#rf').innerHTML=h};
function draw(){topbar();POP=[];foot('');$('#rbody').scrollTop=0;const v=VIEW[cu.k];$('#rin').innerHTML=v.html(cu);v.bind&&v.bind(cu)}
function redraw(){if(!R)return;if(answered)notes(BY[cu.i],true);else draw()}
/* called when an answer is in */
const SKILL={mean:'Reading',hear:'Listening',dict:'Listening',split:'Listening',reply:'Replying',blocks:'Word order',build:'Endings',end:'Endings',type:'Typing',real:'Listening'};
function done(ok,o={}){if(answered)return;answered=true;const s=cu.c===undefined?BY[cu.i]:null,sk=SKILL[cu.k]||'Reading';
  const undo={srs:s&&S.srs[s.id]?Object.assign({},S.srs[s.id]):null,sk:(S.skill[sk]||[0,0]).slice(),q:R.q.length,miss:R.miss.slice()};
  const score=ok=>{if(ok){R.ok++;if(!cu.again)xp(R.type==='practice'?6:10)}if(s){srs(s.id,ok);skill(sk,ok);if(!ok){if(!R.miss.includes(s.id))R.miss.push(s.id);if(R.type!=='test'&&!cu.again)R.q.push(Object.assign({},T(cu.k,cu.i),{again:1}))}}};
  ping(ok);R.n++;log().a++;score(ok);$('#rin').querySelectorAll('.preh').forEach(e=>e.remove());if(s)notes(s,false,o);
  const next=()=>{R.pos++;step()};
  foot(`<h3>${ok?(o.msg||pick(['Right','Aynen, that\'s it','Spot on','Süper'])):(o.msg||'Not this time')}</h3>${ok?'':'<button class="claim" id="mine">My answer was correct</button>'}<button class="go" id="nx">Continue</button>`,ok?'ok':'no');
  $('#nx').onclick=next;$('#nx').focus({preventScroll:true});
  /* your call wins: take back everything the wrong mark did, then score it as right */
  if($('#mine'))$('#mine').onclick=()=>{if(s){if(undo.srs)S.srs[s.id]=undo.srs;else delete S.srs[s.id];S.skill[sk]=undo.sk}R.q.length=undo.q;R.miss=undo.miss;score(true);ping(true);foot('<h3>Counted as correct</h3><button class="go" id="nx">Continue</button>','ok');$('#nx').onclick=next;save()};save()}
function notes(s,keep,o={}){let e=$('#nt');if(!e){e=document.createElement('div');e.id='nt';e.className='note stack';$('#rin').append(e)}e.innerHTML=`${o.pre||''}${trH(s,'mid')}<p>${esc(s.en)}</p>${s.note?`<p class="dim sm">${esc(s.note)}</p>`:''}<div class="row">${sndB(s.text,'Hear it','',1)}${sndB(s.text,'Slow','',.65)}</div><p class="dim sm">Tap any word for its meaning.</p>`;if(!keep)setTimeout(()=>e.scrollIntoView({behavior:'smooth',block:'nearest'}),60)}
const cont=(label='Continue',f)=>{foot(`<button class="go" id="nx">${label}</button>`);$('#nx').onclick=()=>{if(f&&f()===false)return;R.pos++;step()}};
function hint(t){return `<p class="preh note dim sm">${t}</p>`}

/* ---------- finishing ---------- */
const missH=ids=>`<div class="pan">${ids.map(i=>`<div class="item">${trH(BY[i],'mid',false)}<p class="dim">${esc(BY[i].en)}</p></div>`).join('')}</div>`;
const days=n=>n+(n===1?' day':' days');
/* go to whatever comes next in the course: a lesson part, or the week's test page */
function goOn(){const P=pos();view=null;if(P&&!P.test){S.run=null;startPart(P.day,nextPart(P.day))}else quit()}
function finish(){hush();const r=R,pct=r.n?Math.round(100*r.ok/r.n):100;topbar();$('#rbody').scrollTop=0;let h='',btn='Done',then=()=>quit(),snd='part';
  if(r.type==='part'){const p=S.parts[r.day]=S.parts[r.day]||[0,0,0],was=p[0]&&p[1]&&p[2],k=r.day%5;p[r.part]=1;xp(30);
    dayS(r.w,k).forEach(s=>{if(!S.srs[s.id])S.srs[s.id]={b:0,d:add(today(),1)}});
    if(p[0]&&p[1]&&p[2]&&(!was||r.part===2)){const fresh=!S.done[r.day];mark(r.day);snd='day';const a=pace(),P=pos();
      h=fresh?`<h1>Day ${r.day+1} is lit.</h1><p>Another window is glowing over the Bosphorus. ${a.k==='behind'?`You're still ${days(a.n)} behind, so go again if you can.`:a.k==='ahead'?`You're ${days(a.n)} ahead.`:'You\'re right on schedule.'}</p>`:`<h1>Day ${r.day+1}, start to finish</h1><p>${pct}% right on this last part.</p>`;
      if(fresh&&P&&P.test&&P.w===r.w){h+=`<p>That's all five lessons of week ${r.w+1}. Its test is next. Take it whenever you're ready, it doesn't use up a day.</p>`;btn=`Go to the week ${r.w+1} test`;then=()=>{view=null;quit()}}
      else if(fresh&&a.k==='behind'&&P){btn='Make up the next one';then=goOn}}
    else{const n=was?r.part+1:nextPart(r.day);h=`<h1>${esc(r.title)}: done</h1><p>${pct}% right first try.</p>`;btn='Next: '+PARTS[n];then=()=>{S.run=null;startPart(r.day,n)}}}
  else if(r.type==='warm'){const p=S.warm[r.w]=S.warm[r.w]||[0,0];p[r.part]=1;xp(30);h=`<h1>${esc(r.title)}: done</h1><p>${pct}% right first try. ${pct>=80?'You look ready for the test.':'Another round might help before the test.'}</p>`;if(!p[1-r.part]){btn='Next: '+WARM[1-r.part];then=()=>{S.run=null;startWarm(r.w,1-r.part)}}else{btn=`Take the week ${r.w+1} test`;then=()=>{S.run=null;startTest(r.w)}}}
  else if(r.type==='test'){const pass=r.ok/r.total>=PASS,t=S.tests[r.w]=S.tests[r.w]||{tries:0,best:0};t.tries++;t.best=Math.max(t.best,pct);
    if(pass){const first=!t.pass;t.pass=1;t.date=t.date||today();t.need=[];if(first)xp(150);for(let k=0;k<5;k++)mark(r.w*5+k);weekS(r.w).forEach(s=>{if(!S.srs[s.id])S.srs[s.id]={b:1,d:add(today(),1+(Math.random()*3|0))}});snd='day';
      h=`<h1>${r.w===21?'You finished the course.':'Passed: '+pct+'%'}</h1><p>${r.w===21?'Twenty-two weeks. The whole skyline is lit.':`Week ${r.w+2} is open: ${esc(WEEKS[r.w+1].t)}.`}</p>`}
    else{snd='no';t.need=r.miss.slice();h=`<h1>${pct}%. You need ${PASS*100}%.</h1><p>Go over the ${r.miss.length} you missed, then take the whole test again.</p>${missH(r.miss)}`;btn='Review these now';then=()=>{S.run=null;startFix(r.w)}}}
  else if(r.type==='fix'){S.tests[r.w].need=[];h='<h1>Reviewed. Now the whole test again.</h1><p>It has fresh questions from the same week.</p>';btn='Retake the test';then=()=>{S.run=null;startTest(r.w)}}
  else{h=`<h1>Good session</h1><p>${pct}% right. ${dueS().length} ${dueS().length===1?'phrase is':'phrases are'} still due for review.</p>`}
  if(r.miss.length&&(r.type==='part'||r.type==='warm'))h+=`<h3>Worth another look</h3>${missH(r.miss)}`;
  S.run=null;save();sound(snd);$('#rin').innerHTML=`<div class="stack" style="padding-top:6vh">${h}</div>`;foot(`<button class="go" id="nx">${esc(btn)}</button>${btn!=='Done'?'<button class="quiet" id="nz">Stop here</button>':''}`);$('#nx').onclick=then;if($('#nz'))$('#nz').onclick=()=>quit();
  $('#rtop').querySelector('#rx').onclick=()=>quit()}
const nextPart=d=>{const p=S.parts[d]||[0,0,0];const i=p.indexOf(0);return i<0?0:i};

/* ---------- task helpers ---------- */
const enOpts=s=>shuf([s.en,...some([...new Set(pool(s.w).filter(x=>x.id!==s.id&&x.en!==s.en&&Math.abs(x.words.length-s.words.length)<4).map(x=>x.en))],3)]);
const optsH=(o,tr)=>`<div class="stack" style="gap:9px">${o.map((x,i)=>`<button class="opt" data-o="${i}"${tr?' lang="tr"':''}>${esc(x)}</button>`).join('')}</div>`;
function bindOpts(o,right,f){$('#rin').querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(answered)return;const x=o[b.dataset.o],ok=x===right;$('#rin').querySelectorAll('.opt').forEach(c=>{if(o[c.dataset.o]===right)c.classList.add('ok');c.disabled=true});if(!ok)b.classList.add('no');f(ok)})}
const TRK='çğıöşüâ';const plainL=s=>norm(s).replace(/[çğıöşüâî]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i'}[c])).replace(/-/g,' ');
const typeH=ph=>`<input type="text" id="ty" lang="tr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${ph}" aria-label="${ph}"><div class="keys">${[...TRK].map(c=>`<button data-c="${c}">${c}</button>`).join('')}</div>`;
/* Judging a typed line. Commas, capitals and full stops never count. Neither do plain letters, spacing,
   digits for numbers, or writing out the full form of a shortened word. Each of those gets a friendly note instead. */
const FULL={slm:'selam',nbr:'ne haber',naber:'ne haber',tmm:'tamam','tşkler':'teşekkürler',kib:'kendine iyi bak',tv:'televizyon','napıyosun':'ne yapıyorsun',nolur:'ne olur','napalım':'ne yapalım',bi:'bir',dakka:'dakika',geliyom:'geliyorum',izliyom:'izliyorum',gidicem:'gideceğim'};
const N1=['','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'],N10=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
const numW=n=>n===0?'sıfır':[n>=1000?(n>=2000?N1[n/1000|0]+' ':'')+'bin':'',n%1000>=100?(n%1000>=200?N1[n%1000/100|0]+' ':'')+'yüz':'',N10[n%100/10|0],N1[n%10]].filter(Boolean).join(' ');
const dash=s=>norm(s).replace(/-/g,' ').replace(/ +/g,' ').trim();
const fullF=s=>dash(s).split(' ').map((w,i,a)=>/^\d{1,4}$/.test(w)?numW(+w):w==='di'&&/^mi/.test(a[i+1]||'')?'değil':FULL[w]||w).join(' ');
function commas(typed,target){const a=typed.split(/\s+|(?<=,)/).filter(Boolean),out=[];let j=0;for(const w of target.split(/\s+/)){const k=plainL(w);let f=a.findIndex((x,i)=>i>=j&&plainL(x)===k);if(f<0)continue;j=f+1;if(/,$/.test(w)&&!/,/.test(a[f])&&!/^,/.test(a[f+1]||''))out.push(clean(w))}
  return out.length?`<p class="sm">Small thing: ${out.length>1?'commas go':'a comma goes'} after ${out.map(w=>`<b lang="tr">${esc(w)}</b>`).join(' and ')}. It doesn't count against you.</p>`:''}
/* lines up two sentences word by word and colors the words that differ */
function diffH(typed,target){const a=dash(typed).split(' '),b=dash(target).split(' '),n=a.length,m=b.length,L=Array.from({length:n+1},()=>Array(m+1).fill(0));const eq=(i,j)=>plainL(a[i])===plainL(b[j]);
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=eq(i,j)?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);const A=[],B=[];let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&eq(i,j)){A.push(esc(a[i++]));B.push(esc(b[j++]))}else if(j>=m||i<n&&L[i+1][j]>=L[i][j+1])A.push(`<b class="en">${esc(a[i++])}</b>`);else B.push(`<b class="gj">${esc(b[j++])}</b>`)}
  return `<p>You typed: <span lang="tr">${A.join(' ')}</span></p><p>The line: <span lang="tr">${B.join(' ')}</span></p>`}
function judge(typed,target){const a=dash(typed),t=dash(target),note=commas(typed,target),you=`<p>You typed: <b lang="tr">${esc(typed)}</b></p>`,sq=s=>plainL(s).replace(/ /g,'');
  if(a===t)return{ok:true,pre:note};if(plainL(a)===plainL(t))return{ok:true,msg:'Right, but check the letters',pre:you+note};
  if(plainL(fullF(typed))===plainL(fullF(target)))return{ok:true,msg:'Right, that\'s the same thing',pre:you+'<p class="sm">You wrote it out another way. Here it is as people write it:</p>'+note};
  if(sq(a)===sq(t)||sq(fullF(typed))===sq(fullF(target)))return{ok:true,msg:'Right, but check the spaces',pre:diffH(typed,target)+note};
  return{ok:false,pre:diffH(typed,target)}}
function bindType(target){const i=$('#ty');$('#rin').querySelectorAll('.keys button').forEach(b=>{b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{const p=i.selectionStart??i.value.length;i.setRangeText(b.dataset.c,p,i.selectionEnd??p,'end');i.focus()}});
  const go=()=>{if(!i.value.trim()||answered)return;const r=judge(i.value,target);i.disabled=true;i.blur();done(r.ok,r)};
  i.onkeydown=e=>{if(e.key==='Enter')go()};foot('<button class="go" id="ck">Check</button>');$('#ck').onclick=go}

/* tiles you can tap in, tap out, or drag to reorder */
function bindTiles(t,check){const line=$('#ln'),bank=$('#bk');const paint=()=>{line.innerHTML=t.a.map(i=>`<button class="tile" data-i="${i}" lang="tr">${esc(t.o[i])}</button>`).join('')||'<span class="dim">Tap the blocks in order. Drag to rearrange.</span>';bank.querySelectorAll('.tile').forEach(b=>{b.classList.toggle('used',t.a.includes(+b.dataset.i));b.disabled=t.a.includes(+b.dataset.i)});$('#ck').disabled=!t.a.length};
  bank.innerHTML=t.o.map((x,i)=>`<button class="tile" data-i="${i}" lang="tr">${esc(x)}</button>`).join('');foot('<button class="go" id="ck">Check</button>');
  bank.onclick=e=>{const b=e.target.closest('.tile');if(b&&!b.disabled&&!answered){t.a.push(+b.dataset.i);paint()}};
  let g=null;line.onpointerdown=e=>{const b=e.target.closest('.tile');if(!b||answered)return;g={i:+b.dataset.i,x:e.clientX,y:e.clientY,mv:0};try{line.setPointerCapture(e.pointerId)}catch(x){}};
  line.onpointermove=e=>{if(!g)return;if(!g.mv&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<9)return;g.mv=1;const els=[...line.querySelectorAll('.tile')];let best=null,bd=1e9;els.forEach(b=>{const r=b.getBoundingClientRect(),d=Math.hypot(e.clientX-(r.left+r.width/2),(e.clientY-(r.top+r.height/2))*2);if(d<bd){bd=d;best=+b.dataset.i}});
    if(best!==null&&best!==g.i){const to=t.a.indexOf(best);t.a.splice(t.a.indexOf(g.i),1);t.a.splice(to,0,g.i);paint()}const b=line.querySelector(`[data-i="${g.i}"]`);b&&b.classList.add('drag')};
  line.onpointerup=line.onpointercancel=()=>{if(!g)return;if(!g.mv)t.a=t.a.filter(x=>x!==g.i);g=null;paint()};
  paint();$('#ck').onclick=()=>check(t.a.map(i=>t.o[i]).join(' '))}
const tilesH=()=>'<div class="tiles line" id="ln"></div><div class="tiles" id="bk"></div>';
const PROPER=/^(İstanbul|Bella|Kadıköy|Taksim|Beşiktaş|Galata|Türk|İngiliz|Fransız|Ay'|Ege|Boğaz'|Allah)/;
const clean=s=>s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');

/* ---------- the tasks ---------- */
const VIEW={
focus:{html:t=>{const d=WEEKS[t.w].d[t.d];return `<h1>${esc(d.t)}</h1><p style="font-size:21px;line-height:1.42">${esc(d.f).replace(/(^|[^\p{L}])-(?=\p{L})/gu,'$1\u2011')}</p><div class="slots" aria-label="Usual word order"><div><b>When</b>bugün</div><div><b>Who</b>ben</div><div><b>Where</b>evde</div><div><b>What</b>yemek</div><div style="background:var(--lampd)"><b class="gv">Verb</b>yapıyorum</div></div><p class="dim">The everyday order: "Today I'm making food at home." The verb lands last.</p><div class="pan stack"><h3>Word colors</h3>${colSeg()}${colKey()}</div>`},bind:()=>cont('Show me the phrases')},
card:{html:t=>{const s=BY[t.i],q=s.q!==undefined?BY[s.q]:null;return `<p class="dim">${s.k==='Q'?'You\'ll hear this':q?'You can answer':'You can say'}</p>${q?`<div class="bub" lang="tr">${esc(q.text)}</div>`:''}<div class="${q?'bub me':''}">${trH(s,s.words.length<6?'big':'')}</div><p style="font-size:22px">${esc(s.en)}</p><div class="row">${sndB(s.text,'Listen')}${sndB(s.text,'Slow','',.65)}</div><div class="note stack">${s.note?`<p>${esc(s.note)}</p>`:''}${newW(s)}${s.home?'<p class="gc">Good one to use at home today.</p>':''}${colSeg()}</div>`},bind:t=>{cont('Got it');say(BY[t.i].text,.85)}},
mean:{html:t=>{const s=BY[t.i];t.o=t.o||enOpts(s);return `<h2>What does this mean?</h2>${trH(s,'',false)}<div>${sndB(s.text,'Listen')}</div>${optsH(t.o)}`},bind:t=>{const s=BY[t.i];bindOpts(t.o,s.en,ok=>done(ok));say(s.text,.9)}},
hear:{html:t=>{const s=BY[t.i];t.o=t.o||enOpts(s);return `<h2>What did they say?</h2>${sndB(s.text,'Play again','big',paceFor(s.w))}${optsH(t.o)}${hint('No text on purpose. Catch one word you know, then the verb at the end.')}`},bind:t=>{const s=BY[t.i];bindOpts(t.o,s.en,ok=>done(ok));say(s.text,paceFor(s.w))}},
blocks:{html:t=>{const s=BY[t.i];if(!t.o){const w=s.words.map(x=>clean(x.pre+x.segs.map(g=>g.s.replace(/^[+~]/,'')).join('')));const ex=w.length>7?[]:some([...new Set(weekS(s.w).flatMap(words))].filter(x=>!w.some(y=>norm(y)===norm(x))),w.length>4?1:2);t.o=shuf(w.concat(ex)).map(x=>PROPER.test(x)?x:x.toLocaleLowerCase('tr'));t.a=[]}t.a=t.a||[];
  return `<h2>Build the sentence</h2><p style="font-size:22px">${esc(s.en)}</p>${tilesH()}${hint(s.words.length>3?'Find the verb first and park it at the end. Time words usually open the sentence.':'Look for the ending that says who.')}`},
  bind:t=>{const s=BY[t.i];bindTiles(t,a=>{const ok=norm(a)===norm(s.text);done(ok,{pre:ok?'':`<p>You built <b lang="tr">${esc(a)}</b>. Turkish does allow other orders for emphasis, but this one is the neutral order:</p>`})})}},
build:{html:t=>{const s=BY[t.i];if(t.x===undefined)t.x=s.words.indexOf(pick(s.words.filter(w=>w.segs.length>2)));const w=s.words[t.x],g=w.segs.map(x=>x.s.replace(/^[+~]/,''));if(!t.o){t.o=shuf(g.concat(some([...new Set(weekS(s.w).flatMap(y=>y.words.flatMap(z=>z.segs.slice(1).map(q=>q.s.replace(/^[+~]/,'')))))].filter(x=>!g.includes(x)),1)));t.a=[]}
  return `<h2>Build one word</h2><p class="dim">${w.segs.map((x,i)=>`<b class="${i?'e'+x.g:'g'+w.pos}">${esc((x.m||'').split(',')[0].split(' (')[0])}</b>`).join(' + ')}</p>${tilesH()}${hint('Root first, then each ending in the order of the English pieces above.')}`},
  bind:t=>{const w=BY[t.i].words[t.x],r=w.segs.map(x=>x.s.replace(/^[+~]/,'')).join('');bindTiles(t,a=>done(a.replace(/ /g,'')===r,{pre:`<p><b class="g${w.pos}" lang="tr">${esc(r)}</b>, in its sentence:</p>`}))}},
end:{html:t=>{const s=BY[t.i];if(!t.o){const c=s.words.filter(endable);t.x=s.words.indexOf(pick(c));const w=s.words[t.x],g=w.segs[w.segs.length-1],r=g.s.replace(/^\+/,''),lv=x=>(x.match(/[aeıioöuü]/g)||['']).pop();
    const all=[...new Map(ALL.flatMap(y=>y.words.flatMap(z=>z.segs.slice(1))).filter(q=>'tpcon'.includes(q.g)&&q.m!==g.m).map(q=>[q.s.replace(/^[+~]/,''),q])).values()];const same=all.filter(q=>lv(q.s)===lv(r)),near=same.filter(q=>q.g===g.g);const o=[];shuf(near).concat(shuf(same),shuf(all)).forEach(q=>{const x=q.s.replace(/^[+~]/,'');if(o.length<3&&x!==r&&!o.some(y=>y.m===q.m)&&arch(x)!==arch(r))o.push({x,m:q.m})});t.r=r;t.o=shuf([r,...o.map(y=>y.x)])}
  const w=s.words[t.x];return `<h2>Which ending fits?</h2><p style="font-size:22px">${esc(s.en)}</p><div class="tr" lang="tr">${s.words.map((y,i)=>i===t.x?`<span class="w" style="cursor:default">${esc(y.pre)}<span class="g${y.pos}">${esc(y.segs.slice(0,-1).map(g=>g.s.replace(/^[+~]/,'')).join(''))}</span><span class="e ex">&nbsp;&nbsp;&nbsp;&nbsp;</span>${esc(y.post)}</span>`:wordH(y)).join(' ')}</div><div class="tiles">${t.o.map((x,i)=>`<button class="tile opt" style="width:auto;display:inline-block;touch-action:auto" data-o="${i}" lang="tr">-${esc(x)}</button>`).join('')}</div>${hint('Ask what the English adds here: a time, a person, a place or an owner?')}`},
  bind:t=>{const s=BY[t.i],g=s.words[t.x].segs.slice(-1)[0];bindOpts(t.o,t.r,ok=>done(ok,{pre:`<p><b class="e e${g.g}" lang="tr">-${esc(t.r)}</b> &nbsp;${esc(g.m)}</p>`}))}},
type:{html:t=>{const s=BY[t.i];return `<h2>Write it in Turkish</h2><p style="font-size:24px;line-height:1.3">${esc(s.en)}</p>${typeH('Type it here')}<div><button class="quiet" id="hn">Show the first letters</button></div>${hint('Plain c, g, i, o, s and u are accepted, but use the special letters when you can.')}`},bind:t=>{const s=BY[t.i];bindType(s.text);$('#hn').onclick=e=>{e.target.outerHTML=`<p class="tr mid" lang="tr">${words(s).map(w=>esc(w[0])+'<span class="dim">'+'·'.repeat(Math.max(0,w.length-1))+'</span>').join(' ')}</p>`}}},
dict:{html:t=>{const s=BY[t.i];return `<h2>Type what you hear</h2>${sndB(s.text,'Play again','big',paceFor(s.w))}<div class="row">${sndB(s.text,'Slower','',.6)}<span class="dim sm">${s.words.length} words</span></div>${typeH('What did they say?')}`},bind:t=>{const s=BY[t.i];bindType(s.text);say(s.text,paceFor(s.w))}},
split:{html:t=>{const s=BY[t.i];t.a=t.a||[];const L=[...words(s).join('').toLocaleLowerCase('tr').replace(/['’]/g,'')];return `<h2>Where do the words split?</h2><p class="dim">This is how it sounds: no gaps. Tap the last letter of each word. There are ${s.words.length} words.</p>${sndB(s.text,'Play again','big',paceFor(s.w))}<div class="cut pan" lang="tr">${L.map((c,i)=>`<button data-i="${i}" class="${t.a.includes(i)?'brk':''}" aria-label="${esc(c)}, cut after">${esc(c)}</button>`).join('')}</div>${hint('Endings like -yor, -sun and -um close a word. A clash of vowel types often means a new word began.')}`},
  bind:t=>{const s=BY[t.i];let p=0;const want=words(s).map(w=>norm(w).replace(/ /g,'').length).map(n=>p+=n).slice(0,-1).map(x=>x-1);foot('<button class="go" id="ck" disabled>Check</button>');const ck=$('#ck');const up=()=>ck.disabled=!t.a.length;up();
   $('#rin').querySelectorAll('.cut button').forEach(b=>b.onclick=()=>{if(answered)return;const i=+b.dataset.i;t.a=t.a.includes(i)?t.a.filter(x=>x!==i):[...t.a,i];b.classList.toggle('brk');up()});
   const last=words(s).map(w=>norm(w).replace(/ /g,'')).join('').length-1;ck.onclick=()=>{const a=t.a.filter(x=>x!==last).sort((x,y)=>x-y);done(a.join()===want.join())};say(s.text,paceFor(s.w))}},
reply:{html:t=>{const q=BY[t.i];if(!t.o){t.r=BY[pick(q.ans)].text;const o=pool(q.w).filter(x=>x.k==='A'&&!/^(Bilm|Hiç|Yok bir)/.test(x.text)&&x.q!==q.id&&!(x.w===q.w&&x.d===q.d)&&x.words.length>2);t.o=shuf([t.r,...some([...new Set(o.map(x=>x.text))].filter(x=>x!==t.r),3)])}
  return `<h2>Someone asks you this. Answer.</h2><div class="bub">${sndB(q.text,'Hear the question','big',paceFor(q.w))}</div><button class="quiet preh" id="sh">Show the words</button>${optsH(t.o,1)}${hint('Pick the reply you learned for this question. The question word tells you what kind of answer fits.')}`},
  bind:t=>{const q=BY[t.i];$('#sh').onclick=e=>{e.target.outerHTML=`<div class="preh">${trH(q,'mid',false)}</div>`};bindOpts(t.o,t.r,ok=>{const a=q.ans.map(i=>BY[i]).find(x=>x.text===t.r);done(ok,{pre:`<div class="bub me">${trH(a,'mid',false)}<p>${esc(a.en)}</p></div><p class="dim">The question was:</p>`});setTimeout(()=>{if(answered&&cu===t)say(t.r,1)},ok?900:450)});say(q.text,paceFor(q.w))}},
real:{html:t=>{const c=CLIPS[t.c];if(!c)return '<p>This clip is gone.</p>';if(!t.o){t.o=shuf(norm(c.t).split(' '));t.a=[]}return `<h2>Real voice: build what you hear</h2>${sndB(c.t,'Play again','big')}<div>${sndB(c.t,'Slower','',.75)}</div>${tilesH()}`},bind:t=>{const c=CLIPS[t.c];if(!c)return cont();bindTiles(t,a=>{const ok=norm(a)===norm(c.t);done(ok,{});$('#rin').insertAdjacentHTML('beforeend',`<div class="note stack"><p class="tr mid" lang="tr">${esc(c.t)}</p><p class="dim sm">Recorded clips come without an English translation.</p></div>`)});say(c.t)}},
mission:{html:t=>`<h2>This week's mission</h2><p style="font-size:22px;line-height:1.4">${esc(WEEKS[t.w].m)}</p><div class="note stack"><p class="dim">The app can teach you the pieces. This is where they become yours.</p></div>`,bind:t=>{if(S.missions[t.w])return cont();foot('<button class="go" id="md">I did it</button><button class="quiet" id="ml">Not yet, remind me on the home screen</button>');$('#md').onclick=()=>{S.missions[t.w]=today();xp(100);ping(true);toast('Mission done');R.pos++;step()};$('#ml').onclick=()=>{R.pos++;step()}}},
shadow:{html:t=>{const c=t.c!==undefined?CLIPS[t.c]:null,s=c?null:BY[t.i];if(t.c!==undefined&&!c)return '<p>This clip is gone.</p>';const tx=c?c.t:s.text;return `<h2>Say it along with the voice</h2>${s?trH(s,'',false)+`<p>${esc(s.en)}</p>`:`<p class="tr" lang="tr">${esc(tx)}</p>`}${sndB(tx,'Play, and speak on top of it','big',.9)}<div class="row wrapr">${sndB(tx,'Slower','',.65)}<button id="rec">Record and compare</button></div><div id="pit" class="stack">${hint(tune(tx))}</div>`},bind:t=>{const tx=t.c!==undefined?(CLIPS[t.c]||{}).t:BY[t.i].text;cont('I said it out loud',()=>{xp(5);skill('Speaking',true);save()});if(!tx)return;$('#rec').onclick=()=>record(tx);say(tx,.9)}}
};
const newW=s=>{const n=s.words.filter((w,i)=>s.fresh[i]&&w.segs[0].m);return n.length?`<div>${n.map(w=>`<p><b class="g${w.pos}" lang="tr">${esc(w.key.replace('²',''))}</b> &nbsp;${esc(w.segs[0].m)}</p>`).join('')}</div>`:''};
const tune=x=>{const w=norm(x).split(' ');if(w.some(y=>/^m[ıiuü]/.test(y)&&y.length<8))return 'The tune: your voice jumps up on the word just before mı/mi, then drops.';if(/\?/.test(x))return 'The tune: the question word gets the peak, then the voice slides down.';return 'The tune: lift slightly on the word before the verb, then let the end fall.'};

/* ---------- record yourself: pace, beats and pitch line, worked out on the phone ---------- */
/* Three ways to record, because iPhones can hand a web app a silent microphone. If one comes back empty, the next try uses another.
   0 and 1: the phone's own recorder (raw, then processed sound). 2: reading the microphone directly. */
let REC=null,micFails=0;const setSession=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
function stopRec(){if(!REC)return;const r=REC;REC=null;clearInterval(r.tick);clearTimeout(r.max);try{if(r.mr&&r.mr.state!=='inactive')r.mr.stop()}catch(e){}try{if(r.node){r.node.disconnect();r.src.disconnect();r.cx.close()}}catch(e){}try{r.st.getTracks().forEach(t=>t.stop())}catch(e){}setSession('auto')}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function direct(r){const c=r.cx=new (window.AudioContext||webkitAudioContext)();try{await Promise.race([c.resume(),wait(600)])}catch(e){}r.sr=c.sampleRate;r.buf=[];r.src=c.createMediaStreamSource(r.st);r.node=c.createScriptProcessor(4096,1,1);r.node.onaudioprocess=e=>r.buf.push(new Float32Array(e.inputBuffer.getChannelData(0)));r.src.connect(r.node);r.node.connect(c.destination)}
async function record(tx){const b=$('#rec'),p=$('#pit');if(!b||b.disabled)return;if(REC)return endRec(tx);hush();for(const k in FX)FX[k].pause();b.disabled=true;p.innerHTML='<p class="dim">Getting the microphone ready…</p>';
  let way=(S.set.mic|0)%3;if(!window.MediaRecorder)way=2;setSession('play-and-record');const r={way,buf:[],ch:[]};
  try{r.st=await navigator.mediaDevices.getUserMedia({audio:way===0?{echoCancellation:false,noiseSuppression:false,autoGainControl:true}:true})}
  catch(e){setSession('auto');b.hidden=true;p.innerHTML=`<p class="dim sm">The microphone isn't available here${window.claude?'. It works in a browser or in the installed app':'. Allow it for this site in your phone\'s settings to use this'}. Speaking along still counts.</p>`+hint(tune(tx));return}
  if($('#rec')!==b){r.st.getTracks().forEach(t=>t.stop());setSession('auto');return}
  REC=r;try{if(way<2){const ty=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));const mr=r.mr=new MediaRecorder(r.st,ty?{mimeType:ty}:undefined);mr.ondataavailable=e=>{if(e.data&&e.data.size)r.ch.push(e.data)};const up=new Promise(k=>mr.onstart=()=>k(1));mr.start();if(!await Promise.race([up,wait(1500)])){r.mr=null;r.way=2}}if(r.way===2)await direct(r)}
  catch(e){r.mr=null;r.way=2;try{await direct(r)}catch(x){}}
  if(REC!==r)return;await wait(250);if(REC!==r||$('#rec')!==b)return;b.disabled=false;b.textContent='Stop recording';b.classList.add('live');const t0=Date.now();const show=()=>{p.innerHTML=`<p class="gc">Recording, ${((Date.now()-t0)/1000).toFixed(0)} s. Say the line now, then press stop.</p>`};show();r.tick=setInterval(show,500);r.max=setTimeout(()=>{if(REC===r)endRec(tx)},12000)}
async function endRec(tx){const r=REC,b=$('#rec'),p=$('#pit');if(!r)return;clearInterval(r.tick);clearTimeout(r.max);b.disabled=true;b.classList.remove('live');p.innerHTML='<p class="dim">Listening back…</p>';let x=null,sr=0;
  try{if(r.mr){const end=new Promise(k=>r.mr.onstop=k);r.mr.stop();await Promise.race([end,wait(2500)]);const bl=new Blob(r.ch,{type:r.mr.mimeType||r.ch[0]&&r.ch[0].type||'audio/mp4'});stopRec();if(bl.size){const au=await decode(await bl.arrayBuffer());x=au.getChannelData(0);sr=au.sampleRate}}
    else{await wait(120);const n=r.buf.reduce((q,z)=>q+z.length,0);x=new Float32Array(n);let o=0;r.buf.forEach(z=>{x.set(z,o);o+=z.length});sr=r.sr;stopRec()}}catch(e){stopRec()}
  if($('#rec')!==b)return;b.disabled=false;b.textContent='Record again';
  let pk=0;if(x&&x.length){const a=[];for(let i=0;i<x.length;i+=7)a.push(Math.abs(x[i]));a.sort((m,n)=>m-n);pk=a[Math.floor(a.length*.998)]||0}
  if(pk<.0008){micFails++;S.set.mic=(r.way+1)%3;save();p.innerHTML=micFails<3?'<p><b>That recording came back silent.</b> It isn\'t you: the phone gave the app an empty recording. I\'ve switched to another way of recording, so please press Record again.</p>':'<p><b>The microphone keeps coming back silent.</b> Close the app fully and reopen it. If that doesn\'t help, restart the phone and allow the microphone again. Speaking along still counts.</p>';return}
  micFails=0;if(S.set.mic!==r.way){S.set.mic=r.way;save()}const g=.9/pk,y=new Float32Array(x.length);for(let i=0;i<y.length;i++)y[i]=Math.max(-1,Math.min(1,x[i]*g)); // quiet voices are turned up first
  await compare(tx,y,sr)}
function wavOf(x,sr){const b=new ArrayBuffer(44+x.length*2),v=new DataView(b),w=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+x.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,x.length*2,true);for(let i=0;i<x.length;i++)v.setInt16(44+i*2,x[i]*32767,true);return new Blob([b],{type:'audio/wav'})}
function pitchOf(x,sr){const N=Math.round(sr*.04),H=Math.round(sr*.015),out=[];const step=sr>30000?2:1;for(let i=0;i+N*2<x.length;i+=H){let e=0;for(let j=0;j<N;j+=step)e+=x[i+j]*x[i+j];e=Math.sqrt(e/(N/step));let f=0;if(e>.015){const lo=Math.floor(sr/380),hi=Math.ceil(sr/75),C=[];let best=0;
    for(let l=lo;l<hi;l+=step){let s=0,a=0,z=0;for(let j=0;j<N;j+=step*2){const p=x[i+j],q=x[i+j+l];s+=p*q;a+=q*q;z+=p*p}const c=s/Math.sqrt(a*z+1e-9);C.push(c);if(c>best)best=c}
    if(best>.5){let k=C.findIndex((c,n)=>c>best*.86&&c>=(C[n-1]??-1)&&c>=(C[n+1]??-1));if(k<0)k=C.indexOf(best);f=sr/(lo+k*step)}} // the shortest strong repeat is the true pitch
    out.push({t:i/sr,e,f})}return out}
function shape(fr){if(!fr.length)return null;const mx=Math.max(...fr.map(f=>f.e),1e-6),so=fr.map(f=>f.e).sort((p,q)=>p-q),floor=so[so.length*.1|0],th=Math.min(mx*.35,Math.max(mx*.09,floor*2.2)),on=fr.map(f=>f.e>th);const a=on.indexOf(true),z=on.lastIndexOf(true);if(a<0||fr.slice(a,z+1).filter(f=>f.f).length<5)return null;const g=fr.slice(a,z+1);const sm=g.map((_,i)=>{let s=0,n=0;for(let j=-2;j<3;j++)if(g[i+j]){s+=g[i+j].e;n++}return s/n});let beats=0,low=0;for(let i=1;i<sm.length-1;i++){low=Math.min(low,sm[i]);if(sm[i]>=sm[i-1]&&sm[i]>sm[i+1]&&sm[i]>mx*.16&&sm[i]-low>mx*.05){beats++;low=sm[i]}}
  const v=g.filter(f=>f.f).map(f=>f.f).sort((p,q)=>p-q),md=v[v.length>>1]||0;g.forEach(f=>{if(f.f&&f.f<md/1.65)f.f*=2;else if(f.f>md*1.75)f.f/=2});{const c=g.map(f=>f.f);g.forEach((f,i)=>{const w=c.slice(Math.max(0,i-2),i+3).filter(Boolean).sort((p,q)=>p-q);if(f.f)f.f=w[w.length>>1]})}const pts=g.map((f,i)=>f.f?{x:i/g.length,y:Math.max(-9,Math.min(9,12*Math.log2(f.f/md)))}:null);return{dur:g.length*.015,beats:Math.max(1,beats),pts}}
function lineOf(sh,col){let d='',up=true;sh.pts.forEach(p=>{if(!p){up=true;return}d+=(up?'M':'L')+(10+p.x*300).toFixed(1)+' '+(60-p.y*5).toFixed(1);up=false});return `<path d="${d}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`}
async function compare(tx,x,sr){const p=$('#pit');if(!p)return;const me=shape(pitchOf(x,sr)),mine=wavOf(x,sr);const btns='<div class="row wrapr"><button class="snd" id="hm">'+I.snd+'Hear yourself</button>'+sndB(tx,'Hear the voice')+'</div>',on=()=>{$('#hm').onclick=()=>playBlob(mine)};
  if(!me){p.innerHTML='<p>I got a recording, but couldn\'t pick a clear voice out of it. Play it back to check, then try again.</p>'+btns;on();return}
  let ref=null;const c=clipOf(tx);if(c)try{const au=await decode(await c.b.arrayBuffer());ref=shape(pitchOf(au.getChannelData(0),au.sampleRate))}catch(e){}if($('#pit')!==p)return;
  const want=(norm(tx).match(/[aeıioöuüâî]/g)||[]).length,rd=ref?ref.dur:refLen[tx]||want*.17+.2,ratio=me.dur/rd;const bar=(l,m,t)=>`<p><b>${l}:</b> ${m} <span class="dim">${t}</span></p>`;let mel='';
  if(ref){const at=(s,q)=>{const k=s.pts.filter(Boolean);let b=k[0];k.forEach(z=>{if(Math.abs(z.x-q)<Math.abs(b.x-q))b=z});return b?b.y:0};let a=[],b=[];for(let i=0;i<30;i++){a.push(at(me,i/29));b.push(at(ref,i/29))}const m=v=>v.reduce((s,z)=>s+z,0)/v.length,ma=m(a),mb=m(b);let sxy=0,sx=0,sy=0;a.forEach((z,i)=>{sxy+=(z-ma)*(b[i]-mb);sx+=(z-ma)**2;sy+=(b[i]-mb)**2});const r=Math.max(0,sxy/Math.sqrt(sx*sy+1e-6));mel=bar('Melody',Math.round(r*100)+'% match',r>.6?'You\'re following the tune.':'Copy where the blue line climbs and falls.')}
  p.innerHTML=btns+`<svg viewBox="0 0 320 120" role="img" aria-label="Your pitch line" style="background:#171415;border-radius:16px;width:100%">${ref?lineOf(ref,'#7db8f0'):''}${lineOf(me,'#ffbe6b')}</svg><p class="sm dim">${ref?'Blue is the recording, ':''}<span class="gv">orange is you</span>. Higher on the chart means a higher voice.</p>${bar('Pace',ratio<.75?'Faster than the voice':ratio>1.35?'Slower than the voice':'Matches the voice',`${me.dur.toFixed(1)} s against ${rd.toFixed(1)} s`)}${bar('Beats',`about ${me.beats} heard, ${want} in the line`,Math.abs(me.beats-want)>Math.max(2,want*.35)?'Give each vowel its own beat.':'Good rhythm.')}${mel}<p class="dim sm">${tune(tx)}</p>`;on()}
