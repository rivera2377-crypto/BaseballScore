/* Motor de partido y estadísticas: todo se deriva de la lista de eventos (G.ev). */
(function(root){
const AB=['1B','2B','3B','HR','SO','OUT','E'],HIT=['1B','2B','3B','HR'];
const nb=()=>({AB:0,H:0,'1B':0,'2B':0,'3B':0,HR:0,R:0,RBI:0,BB:0,SO:0,HBP:0,SF:0,SH:0});
const np=()=>({O:0,H:0,R:0,ER:0,BB:0,SO:0,HR:0,HBP:0});
const tot=(s,t)=>s.runs[t].reduce((a,x)=>a+(x||0),0);
function apply(G,s,e){
 if(e.t==='SUB'){const L=s.lu[e.team],i=L.indexOf(e.out);if(i>=0)L[i]=e.in;return}
 if(e.t==='PIT'){s.pit[e.team]=e.pid;return}
 const t=s.half,f=1-t,L=s.lu[t],bid=L[s.idx[t]%L.length],p=s.pit[f];
 const B=s.bs[bid]??=nb(),P=s.ps[p]??=np(),r=e.r;let outs=0,runs=0;
 if(AB.includes(r))B.AB++;
 if(HIT.includes(r)){B.H++;B[r]++;s.H[t]++;P.H++;if(r==='HR')P.HR++}
 if(r==='BB'){B.BB++;P.BB++}if(r==='SO'){B.SO++;P.SO++}if(r==='HBP'){B.HBP++;P.HBP++}
 if(r==='SF')B.SF++;if(r==='SH')B.SH++;if(r==='E')s.E[f]++;
 const mv=[];for(let b=0;b<3;b++)if(s.b[b])mv.push({w:s.b[b],d:e.rd[b],k:'b'+b});
 mv.push({w:{pid:bid,pit:p},d:e.bd,k:'bat'});
 const nbse=[null,null,null];
 for(const m of mv){
  if(m.d===0)outs++;
  else if(m.d>=4){runs++;(s.bs[m.w.pid]??=nb()).R++;const rp=s.ps[m.w.pit]??=np();rp.R++;
   if(!(e.ne||[]).includes(m.k))rp.ER++;s.runs[t][s.inn-1]=(s.runs[t][s.inn-1]||0)+1}
  else if(!nbse[m.d-1])nbse[m.d-1]=m.w;
 }
 B.RBI+=Math.max(0,Math.min(e.rbi||0,runs));P.O+=outs;s.b=nbse;s.outs+=outs;s.idx[t]++;
 s.log.push(`${s.inn}${t?'▼':'▲'} ${G.names[bid]||'?'} ${r}${runs?` · ${runs} carrera(s)`:''}${outs?` · ${outs} out(s)`:''}`);
 const n=G.n,h=tot(s,1),v=tot(s,0);
 if(t===1&&s.inn>=n&&h>v){s.over=true;return}
 if(s.outs>=3){s.b=[null,null,null];s.outs=0;
  if(t===0){if(s.inn>=n&&h>v)s.over=true;else s.half=1}
  else{if(s.inn>=n&&h!==v)s.over=true;else{s.inn++;s.half=0}}}
}
function replay(G){
 const s={inn:1,half:0,outs:0,b:[null,null,null],idx:[0,0],lu:[G.lu[0].slice(),G.lu[1].slice()],pit:G.p.slice(),runs:[[],[]],H:[0,0],E:[0,0],bs:{},ps:{},over:false,log:[]};
 for(const e of G.ev){if(s.over)break;apply(G,s,e)}return s}
const f3=x=>x==null?'N/A':x.toFixed(3).replace(/^0\./,'.');
const f2=x=>x==null?'N/A':(x===Infinity?'∞':x.toFixed(2));
function bat(b){const TB=b['1B']+2*b['2B']+3*b['3B']+4*b.HR,d=b.AB+b.BB+b.HBP+b.SF;
 const avg=b.AB?b.H/b.AB:null,obp=d?(b.H+b.BB+b.HBP)/d:null,slg=b.AB?TB/b.AB:null;
 return{TB,avg,obp,slg,ops:obp!=null&&slg!=null?obp+slg:null}}
const ip=O=>Math.floor(O/3)+'.'+(O%3);
function pit(p){const i=p.O/3;return{ip:ip(p.O),era:p.O?p.ER*9/i:null,whip:p.O?(p.H+p.BB)/i:null,kbb:p.BB?p.SO/p.BB:(p.SO?Infinity:null)}}
root.Eng={replay,bat,pit,f3,f2,ip,tot,nb,np};
})(typeof window!=='undefined'?window:globalThis);
