/* Breaks a marked-up Turkish word into root + endings and explains each one.
   Markup: "/" splits, "+" marks a possession or naming ending, "~" marks a voice ending. */
const {low,arch,root,parse,plain}=(()=>{
const low=s=>s.toLocaleLowerCase('tr').replace(/^['’]/,'');
const arch=s=>{s=low(s).replace(/[ae]/g,'A').replace(/[ıiuü]/g,'I').replace(/^([yn]?)[dt]/,'$1D').replace(/^[cç]/,'C').replace(/^g/,'K').replace(/^k(?=.)/,'K');
  return s.length>1?s.replace(/ğ$/,'k'):s};
// group: t time, p person, c case/place, o possession, n negative, x other
const P={ // possession
 'Im':'my','m':'my','In':'your','n':'your','I':'his / her / its','sI':'his / her / its','yI':'his / her / its','ImIz':'our','mIz':'our','InIz':'your (polite or plural)','nIz':'your (polite or plural)','lArI':'their'};
const N={'I':['c','the (specific object)'],'yI':['c','the (specific object)'],'nI':['c','the (specific object)'],
 'A':['c','to'],'yA':['c','to'],'nA':['c','to'],'DA':['c','in / at / on'],'nDA':['c','in / at / on'],'DAn':['c','from'],'nDAn':['c','from'],
 'In':['c',"of ('s)"],'nIn':['c',"of ('s)"],'yIn':['c',"of ('s)"],'lA':['c','with / by'],'ylA':['c','with / by'],'IylA':['c','with / by'],
 'lAr':['x','plural (-s)'],'Im':['p','I am'],'yIm':['p','I am'],'sIn':['p','you are'],'Iz':['p','we are'],'yIz':['p','we are'],'sInIz':['p','you are (polite or plural)'],
 'DIr':['x','is (firm) / for a length of time'],'DI':['t','was','T'],'yDI':['t','was','T'],'sA':['t','if','T'],'ysA':['t','if','T'],'ymIş':['t','apparently','T'],'mIş':['t','apparently','T'],'yken':['t','while'],'yKAn':['t','while'],'KAn':['t','while'],'yAkAn':['t','while'],
 'lI':['x','with it / having'],'sIz':['x','without'],'lIk':['x','for / -ness'],'CA':['x','in the opinion or manner of'],'KI':['x','the one that is'],'n':['c',"of ('s)"],'mI':['x','question']};
const V={'Iyor':['t','happening now','T'],'yor':['t','happening now','T'],'Iyo':['t','happening now (spoken)','T'],'IcAm':['t','I will (spoken)','T'],
 'DI':['t','past','T'],'mIş':['t','done / apparently','T'],'AcAk':['t','will','T'],'yAcAk':['t','will','T'],
 'Ir':['t','usually / would','T'],'Ar':['t','usually / would','T'],'r':['t','usually / would','T'],'mAz':['n',"doesn't / won't",'T'],'z':['n',"doesn't / won't",'T'],
 'mA':['n','not','V'],'m':['n','not','V'],'mAk':['x','to (do)','N'],'AbIl':['x','can','V'],'yAbIl':['x','can','V'],'AmA':['n',"can't",'V'],'yAmA':['n',"can't",'V'],'Am':['n',"can't",'V'],'yAm':['n',"can't",'V'],'AmAz':['n',"can't",'T'],
 'mAlI':['t','should / must','T'],'AlIm':['p',"let's",'T'],'yAlIm':['p',"let's",'T'],'AyIm':['p','let me','T'],'yAyIm':['p','let me','T'],'sIn':['p','let it / may it','T'],'sA':['t','if','T'],'sAnA':['p','come on, do it','T'],
 'In':['p','please do (polite)','T'],'yIn':['p','please do (polite)','T'],'InIz':['p','please do (very polite)','T'],'Ip':['x','and then','X'],'yIp':['x','and then','X'],'ArAk':['x','by doing','X'],'yArAk':['x','by doing','X'],
 'IncA':['x','when','X'],'yIncA':['x','when','X'],'mAdAn':['x','before / without doing','X'],'mAdAn':['x','before / without doing','X'],'An':['x','the one that','N'],'yAn':['x','the one that','N'],'DIk':['x','that which was done','N'],'m ':['p','I']};
const VX={'Il':'gets done (passive)','l':'gets done (passive)','In':'gets done / to itself','n':'gets done / to itself','DIr':'make or have it done','D':'make or have it done','t':'make or have it done','Ir':'make or have it done','Iş':'each other'};
const T={'Im':'I','m':'I','yIm':'I','sIn':'you','n':'you','Iz':'we','yIz':'we','k':'we','sInIz':'you (polite or plural)','nIz':'you (polite or plural)','lAr':'they'};
const TT={'DI':'was / used to','yDI':'was / used to','sA':'if','ysA':'if','mIş':'apparently','ymIş':'apparently','KAn':'while','ken':'while','DIr':'official or firm','sIz':''};
function root(w,LEX){const r=low(w).replace(/['’]/g,'');
  if(LEX[r])return r;
  const e=r.slice(-1),b=r.slice(0,-1);
  for(const [x,y] of [['ğ','k'],['b','p'],['c','ç'],['d','t']])if(e===x&&LEX[b+y])return b+y;
  for(const v of 'aeıiuü')if(LEX[r+v]&&LEX[r+v][0]==='v')return r+v;
  return null}
function parse(tok,LEX){ // tok like Oku/du/m
  const m=tok.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);const pre=m[1],post=m[3].replace(/^²/,'');
  const segs=(m[2]+(m[3][0]==='²'?'²':'')).split('/');const key=root(segs[0],LEX);const lx=key?LEX[key]:null;
  let st=lx?(lx[0]==='v'?'V':key==='mi'||/^m[ıiuü]$/.test(low(segs[0]))?'Q':'N'):'N';
  const out=[{s:segs[0].replace('²',''),g:'r',m:lx?lx[1]:null}];let bad=lx?null:'root '+segs[0];let voice=0;
  segs.slice(1).forEach((sg,i)=>{const nx=segs[i+2];const f=sg[0]==='+'?'+':sg[0]==='~'?'~':'';const s=f?sg.slice(1):sg;const a=arch(s);let g='x',mm=null;
    if(f==='~'){g='x';mm=VX[a];}
    else if(f==='+'){ if(st==='V'&&a==='mA'){g='x';mm='doing (makes it a noun)';} else {g='o';mm=P[a];} st='N';}
    else if(st==='V'&&a==='mA'&&nx&&nx[0]==='+'&&arch(nx.slice(1))!=='mA'){g='x';mm='doing (makes it a noun)';st='N';}
    else if(st==='V'&&a==='m'&&!nx){g='p';mm='I';}
    else if(st==='V'){const r=V[a]||V[low(s)];if(r){g=r[0];mm=r[1];st=r[2]}else if(T[a]!==undefined){g='p';mm=T[a];st='T'}}
    else if(st==='T'||st==='Q'){ if(T[a]!==undefined&&!(a==='sA')){g='p';mm=T[a];} else if(TT[a]!==undefined){g='t';mm=TT[a];}
        else if(N[a]){g=N[a][0];mm=N[a][1];} }
    else if(st==='X'){const r=N[a];if(r){g=r[0];mm=r[1]}}
    else {const r=N[a]||N[low(s)];if(r){g=r[0];mm=r[1];if(r[2])st=r[2]}}
    if(!mm&&!bad)bad='ending '+sg+' ('+a+','+st+') in '+tok;
    out.push({s,g,m:mm});});
  return {pre,post,key,pos:lx?lx[0]:'?',segs:out,bad}}
const plain=t=>t.replace(/[\/+~²]/g,'');
return {low,arch,root,parse,plain}})();
if(typeof module!=='undefined')module.exports={low,arch,root,parse,plain};
