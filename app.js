/* Persistencia (IndexedDB), interfaz, equipos, partido, historial, respaldos. */
const {replay,bat,pit,f3,f2,ip,tot}=Eng;
const $=q=>document.querySelector(q),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let D,teams=[],games=[],view='home',cur=null,st=null,q='';
const idb={open:()=>new Promise((ok,no)=>{const r=indexedDB.open('beisbol',1);r.onupgradeneeded=()=>{r.result.createObjectStore('teams',{keyPath:'id'});r.result.createObjectStore('games',{keyPath:'id'})};r.onsuccess=()=>{D=r.result;ok()};r.onerror=()=>no(r.error)}),
 all:s=>new Promise((ok,no)=>{const r=D.transaction(s).objectStore(s).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
 put:(s,o)=>new Promise((ok,no)=>{const t=D.transaction(s,'readwrite');t.objectStore(s).put(o);t.oncomplete=ok;t.onerror=()=>no(t.error)}),
 del:(s,id)=>new Promise((ok,no)=>{const t=D.transaction(s,'readwrite');t.objectStore(s).delete(id);t.oncomplete=ok;t.onerror=()=>no(t.error)})};
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.i);toast.i=setTimeout(()=>t.hidden=true,2500)}
async function put(s,o){try{await idb.put(s,o);$('#saved').textContent='Guardado '+new Date().toLocaleTimeString()}catch(e){toast('⚠ Error de almacenamiento')}}
const LB={'1B':'Sencillo','2B':'Doble','3B':'Triple',HR:'Home Run',BB:'Base x bolas',SO:'Ponche',OUT:'Out',E:'Error',HBP:'Golpeado',SF:'Fly sacrif.',SH:'Toque sacrif.'};
const tn=t=>teams.find(x=>x.id===t);
function modal(h){const m=$('#modal');m.innerHTML=h?`<div>${h}</div>`:'';m.hidden=!h}
function render(){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
 $('#app').innerHTML=({home:vHome,new:vNew,teams:vTeams,hist:vHist,game:vGame,detail:vDetail})[view]();window.scrollTo(0,0)}
/* ---------- Inicio ---------- */
function card(g){const s=replay(g);return `<div class=card data-a=open data-id=${g.id}><b>${esc(g.tn[0])} ${tot(s,0)} – ${tot(s,1)} ${esc(g.tn[1])}</b><small>${g.date} · ${g.st==='fin'?'Finalizado':g.st==='pausa'?'Pausado':'En curso'} ${g.torneo?'· '+esc(g.torneo):''}</small></div>`}
function vHome(){const a=games.filter(g=>g.st!=='fin').sort((x,y)=>y.upd-x.upd),f=games.filter(g=>g.st==='fin').sort((x,y)=>y.upd-x.upd).slice(0,5);
 return `<button class=big data-a=goNew>+ Nuevo partido</button><h3>En curso / pausados</h3>${a.map(card).join('')||'<p class=m>Ninguno.</p>'}<h3>Últimos finalizados</h3>${f.map(card).join('')||'<p class=m>Ninguno.</p>'}
 <h3>Respaldos</h3><button class=s data-a=expJson>Exportar JSON</button><button class=s data-a=expBat>CSV bateo</button><button class=s data-a=expPit>CSV pitcheo</button><label class="btn s">Importar JSON<input type=file id=imp accept=.json hidden></label>`}
/* ---------- Equipos ---------- */
function vTeams(){return `<button class=big data-a=teamForm>+ Nuevo equipo</button>${teams.map(t=>`<div class=card><b style="color:${t.color}">■ ${esc(t.name)}</b>${t.temp?' (temporal)':''}<small>${t.players.length} jugadores</small><button class=s data-a=teamForm data-id=${t.id}>Editar</button><button class=r data-a=teamDel data-id=${t.id}>Eliminar</button></div>`).join('')||'<p class=m>Crea al menos dos equipos para iniciar un partido.</p>'}`}
function teamForm(id){const t=tn(id)||{name:'',color:'#0b6e4f',temp:false,players:[]};
 modal(`<h3>${id?'Editar':'Nuevo'} equipo</h3><label>Nombre</label><input id=tname value="${esc(t.name)}"><label>Color</label><input id=tcol type=color value="${t.color}">
 <label><input type=checkbox id=ttemp ${t.temp?'checked':''}> Equipo temporal (solo para un partido)</label>
 <label>Jugadores, uno por línea: número, nombre, posición. El orden de las líneas es el orden de bateo predeterminado.</label><textarea id=tpl rows=10 placeholder="7, Juan Pérez, SS">${esc(t.players.map(p=>`${p.num}, ${p.name}, ${p.pos}`).join('\n'))}</textarea>
 <button data-a=teamSave data-id="${id||''}">Guardar</button><button class=s data-a=close>Cancelar</button>`)}
async function teamSave(id){const name=$('#tname').value.trim();if(!name)return toast('Falta el nombre');
 const old=tn(id),ps=[];for(const l of $('#tpl').value.split('\n')){const [num,n,pos]=l.split(',').map(x=>x.trim());if(!n)continue;
  const ex=old&&old.players.find(p=>String(p.num)===num);ps.push({id:ex?ex.id:uid(),num:num||'',name:n,pos:(pos||'').toUpperCase()})}
 if(!ps.length)return toast('Agrega al menos un jugador');
 const t={id:id||uid(),name,color:$('#tcol').value,temp:$('#ttemp').checked,players:ps};await put('teams',t);
 teams=await idb.all('teams');modal('');render()}
/* ---------- Nuevo partido ---------- */
function vNew(){if(teams.length<2)return '<p class=m>Primero crea al menos dos equipos en “Equipos”.</p>';
 const opt=i=>teams.map((t,j)=>`<option value=${t.id} ${j===i?'selected':''}>${esc(t.name)}</option>`).join('');
 return `<h3>Nuevo partido</h3><label>Visitante</label><select id=nv data-a=cfg>${opt(0)}</select><label>Local</label><select id=nl data-a=cfg>${opt(1)}</select>
 <label>Fecha</label><input id=nd type=date value="${new Date().toISOString().slice(0,10)}"><label>Entradas</label><select id=nn><option>7</option><option selected>9</option></select>
 <label>Torneo (opcional)</label><input id=nt><div id=cfgp></div><button class=big data-a=start>Iniciar partido</button>`}
function cfgPlayers(){for(const[k,sel]of[['v','#nv'],['l','#nl']]){const t=tn($(sel).value);if(!t)continue;
 $('#cfgp').insertAdjacentHTML('beforeend',`<div class=card data-k=${k}><b>${esc(t.name)}</b> – titulares (en orden de bateo)${t.players.map(p=>`<label><input type=checkbox value=${p.id} checked> #${esc(p.num)} ${esc(p.name)} ${esc(p.pos)}</label>`).join('')}<label>Lanzador inicial</label><select>${t.players.map(p=>`<option value=${p.id} ${p.pos==='P'?'selected':''}>#${esc(p.num)} ${esc(p.name)}</option>`).join('')}</select></div>`)}}
function startGame(){const a=tn($('#nv').value),b=tn($('#nl').value);if(a.id===b.id)return toast('Elige equipos distintos');
 const g={id:uid(),date:$('#nd').value,n:+$('#nn').value,torneo:$('#nt').value.trim(),tn:[a.name,b.name],tc:[a.color,b.color],lu:[],p:[],ev:[],names:{},tm:{},st:'curso',upd:Date.now()};
 [a,b].forEach((t,i)=>{const c=document.querySelector(`#cfgp [data-k=${i?'l':'v'}]`);g.lu[i]=[...c.querySelectorAll('input:checked')].map(x=>x.value);g.p[i]=c.querySelector('select').value;
  t.players.forEach(p=>{g.names[p.id]=`#${p.num} ${p.name}`;g.tm[p.id]=i})});
 if(!g.lu[0].length||!g.lu[1].length)return toast('Selecciona titulares');
 games.push(g);put('games',g);cur=g;view='game';render()}
/* ---------- Partido ---------- */
const nm=id=>cur.names[id]||'?';
function vGame(){const g=cur,s=st=replay(g);if(g.st==='fin')return report(g,s)+`<button class=s data-a=undo>Deshacer última jugada</button><button class=s data-a=print>Imprimir</button>`;
 const t=s.half,L=s.lu[t],bid=L[s.idx[t]%L.length],nx=L[(s.idx[t]+1)%L.length],p=s.pit[1-t],cols=Math.max(g.n,s.inn);
 const cell=(k,i)=>s.runs[k][i]??((k===0||i<s.inn-1||s.half===1)&&i<=s.inn-1?0:'');
 const sb=`<div class=wrap><table><tr><td></td>${[...Array(cols)].map((_,i)=>`<th>${i+1}</th>`).join('')}<th>R</th><th>H</th><th>E</th></tr>${[0,1].map(k=>`<tr><td class=tn style="color:${g.tc[k]}">${esc(g.tn[k])}</td>${[...Array(cols)].map((_,i)=>`<td>${cell(k,i)}</td>`).join('')}<td><b>${tot(s,k)}</b></td><td>${s.H[k]}</td><td>${s.E[k]}</td></tr>`).join('')}</table></div>`;
 const pos=[[100,50],[60,15],[20,50]];
 const dia=`<svg class=dia viewBox="0 0 120 100">${pos.map(([x,y],i)=>`<rect class="base ${s.b[i]?'on':''}" x=${x-9} y=${y-9} width=18 height=18 transform="rotate(45 ${x} ${y})"/>`).join('')}<rect class=base x=52 y=77 width=16 height=16 fill=none /></svg>`;
 const runners=s.b.map((r,i)=>r?`${i+1}ª: ${esc(nm(r.pid))}`:'').filter(Boolean).join(' · ')||'Bases vacías';
 return `${sb}<div class=card>${dia}<b>${s.half?'Baja':'Alta'} ${s.inn}</b><br>Outs: ${[0,1,2].map(i=>`<span class="out ${i<s.outs?'on':''}"></span>`).join('')}<br><small>${runners}</small>
 <small>Al bate: <b>${esc(nm(bid))}</b><br>Sigue: ${esc(nm(nx))}<br>Lanza: ${esc(nm(p))} (${ip(s.ps[p]?.O||0)} IP)</small><div style="clear:both"></div></div>
 <div class=grid>${Object.keys(LB).map(k=>`<button data-a=pa data-r=${k}>${LB[k]}</button>`).join('')}</div>
 <p><button class=s data-a=undo>↶ Deshacer</button><button class=s data-a=sub>Sustitución</button><button class=s data-a=pitch>Cambio lanzador</button><button class=s data-a=log>Jugadas</button><button class=s data-a=pause>Pausar</button><button class=r data-a=finish>Finalizar</button></p>
 <details><summary>Orden de bateo</summary>${L.map((id,i)=>`<div>${i===s.idx[t]%L.length?'▶':''} ${i+1}. ${esc(nm(id))}</div>`).join('')}</details>`}
function defDest(r,b,s){if(r==='HR')return 4;const n={'1B':1,'2B':2,'3B':3,E:1}[r];if(n)return Math.min(4,b+1+n);
 if(r==='BB'||r==='HBP'){let f=true;for(let j=0;j<b;j++)if(!s.b[j])f=false;return f?b+2:b+1}
 if(r==='SF')return b===2&&s.outs<2?4:b+1;if(r==='SH')return Math.min(4,b+2);return b+1}
function paModal(r){const s=st,t=s.half,bid=s.lu[t][s.idx[t]%s.lu[t].length];const rows=[];
 for(let b=0;b<3;b++)if(s.b[b])rows.push({k:'b'+b,l:`${nm(s.b[b].pid)} (en ${b+1}ª)`,d:defDest(r,b,s)});
 rows.push({k:'bat',l:`${nm(bid)} (bateador)`,d:{'1B':1,'2B':2,'3B':3,HR:4,BB:1,HBP:1,E:1}[r]??0});
 modal(`<h3>${LB[r]}</h3>${rows.map(w=>`<label>${esc(w.l)}</label><select id=d_${w.k} data-a=pchg data-r=${r}>${[['0','Es out'],['1','Queda/llega a 1ª'],['2','2ª'],['3','3ª'],['4','Anota']].map(([v,x])=>`<option value=${v} ${+v===w.d?'selected':''}>${x}</option>`).join('')}</select><label id=cl_${w.k}><input type=checkbox id=c_${w.k} ${r==='E'&&w.k==='bat'?'':'checked'}> Carrera limpia</label>`).join('')}
 <label>Carreras impulsadas (RBI)</label><input id=rbi type=number min=0 value=0><button data-a=paOk data-r=${r}>Confirmar</button><button class=s data-a=close>Cancelar</button>`);pchg(r)}
function pchg(r){const s=st;let n=0;for(const k of['b0','b1','b2','bat']){const e=$('#d_'+k);if(!e)continue;const sc=e.value==='4';$('#cl_'+k).style.display=sc?'block':'none';if(sc)n++}
 if(!$('#rbi').dataset.t)$('#rbi').value=['E','SO','OUT'].includes(r)?0:n}
function paOk(r){const rd=[0,0,0],ne=[];let bd=+$('#d_bat').value;const occ={};
 for(let b=0;b<3;b++){const e=$('#d_b'+b);if(e)rd[b]=+e.value}
 const all=[...rd.map((d,b)=>s0(b)?d:-1),bd];for(const d of all)if(d>=1&&d<=3){if(occ[d])return toast('Dos jugadores en la misma base');occ[d]=1}
 for(const k of['b0','b1','b2','bat']){const c=$('#c_'+k);if(c&&$('#d_'+k).value==='4'&&!c.checked)ne.push(k)}
 cur.ev.push({t:'PA',r,rd,bd,rbi:+$('#rbi').value||0,ne});after();modal('')}
const s0=b=>!!st.b[b];
async function after(){const s=replay(cur);cur.fin=cur.fin&&false;cur.st=s.over?'fin':'curso';cur.upd=Date.now();await put('games',cur);render()}
function subModal(){const s=st;modal(`<h3>Sustitución</h3><label>Equipo</label><select id=st_t data-a=subT><option value=0>${esc(cur.tn[0])}</option><option value=1>${esc(cur.tn[1])}</option></select>${subFields(0)}<button data-a=subOk>Confirmar</button><button class=s data-a=close>Cancelar</button>`)}
function subFields(t){const l=st.lu[t],tm=tn(cur.tm&&Object.keys(cur.tm).find(k=>cur.tm[k]==t)&&teamOf(t));const bench=Object.keys(cur.names).filter(id=>cur.tm[id]==t&&!l.includes(id));
 return `<div id=subf><label>Sale</label><select id=s_out>${l.map(id=>`<option value=${id}>${esc(nm(id))}</option>`).join('')}</select><label>Entra</label><select id=s_in>${bench.map(id=>`<option value=${id}>${esc(nm(id))}</option>`).join('')}</select></div>`}
const teamOf=t=>0;
function pitchModal(){modal(`<h3>Cambio de lanzador</h3><label>Equipo</label><select id=p_t data-a=pitT><option value=0>${esc(cur.tn[0])}</option><option value=1>${esc(cur.tn[1])}</option></select><div id=pf>${pitF(0)}</div><button data-a=pitOk>Confirmar</button><button class=s data-a=close>Cancelar</button>`)}
const pitF=t=>`<label>Nuevo lanzador</label><select id=p_n>${Object.keys(cur.names).filter(id=>cur.tm[id]==t&&id!==st.pit[t]).map(id=>`<option value=${id}>${esc(nm(id))}</option>`).join('')}</select>`;
/* ---------- Reporte ---------- */
function batRows(g,s,t){const ids=[...g.lu[t]];g.ev.forEach(e=>{if(e.t==='SUB'&&e.team===t&&!ids.includes(e.in))ids.push(e.in)});
 return ids.map(id=>{const b=s.bs[id]||Eng.nb(),x=bat(b);return `<tr><td>${esc(g.names[id])}</td><td>${b.AB}</td><td>${b.R}</td><td>${b.H}</td><td>${b.RBI}</td><td>${b.BB}</td><td>${b.SO}</td><td>${f3(x.avg)}</td><td>${f3(x.obp)}</td><td>${f3(x.slg)}</td><td>${f3(x.ops)}</td></tr>`}).join('')}
function pitRows(g,s,t){const ids=Object.keys(s.ps).filter(id=>g.tm[id]===t);ids.unshift(...[g.p[t]].filter(x=>!ids.includes(x)));
 return ids.map(id=>{const p=s.ps[id]||Eng.np(),x=pit(p);return `<tr><td>${esc(g.names[id])}</td><td>${x.ip}</td><td>${p.H}</td><td>${p.R}</td><td>${p.ER}</td><td>${p.BB}</td><td>${p.SO}</td><td>${p.HR}</td><td>${f2(x.era)}</td><td>${f2(x.whip)}</td><td>${f2(x.kbb)}</td></tr>`}).join('')}
function report(g,s){const a=tot(s,0),b=tot(s,1),w=a>b?g.tn[0]:b>a?g.tn[1]:'Empate';
 return `<div class=card><h3>${esc(g.tn[0])} ${a} – ${b} ${esc(g.tn[1])}</h3><small>Ganador: ${esc(w)} · ${g.date} · ${s.inn} entradas · H ${s.H[0]}-${s.H[1]} · E ${s.E[0]}-${s.E[1]}</small></div>
 ${[0,1].map(t=>`<h4>${esc(g.tn[t])} – Bateo</h4><div class=wrap><table><tr><th></th><th>AB</th><th>R</th><th>H</th><th>RBI</th><th>BB</th><th>SO</th><th>AVG</th><th>OBP</th><th>SLG</th><th>OPS</th></tr>${batRows(g,s,t)}</table></div>
 <h4>${esc(g.tn[t])} – Pitcheo</h4><div class=wrap><table><tr><th></th><th>IP</th><th>H</th><th>R</th><th>ER</th><th>BB</th><th>SO</th><th>HR</th><th>ERA</th><th>WHIP</th><th>K/BB</th></tr>${pitRows(g,s,t)}</table></div>`).join('')}
 <p class=m>Estadísticas de este partido (no acumuladas). Ganador/perdedor del lanzador no se calcula.</p>`}
/* ---------- Historial ---------- */
function agg(){const A={};for(const g of games.filter(g=>g.st==='fin')){const s=replay(g);for(const id in s.bs){const a=A[id]??={n:g.names[id],b:Eng.nb(),G:0};a.G++;for(const k in s.bs[id])a.b[k]+=s.bs[id][k]}}return A}
function vHist(){const f=games.filter(g=>(g.tn.join(' ')+g.date+(g.torneo||'')).toLowerCase().includes(q.toLowerCase())).sort((x,y)=>y.date.localeCompare(x.date));
 const A=Object.values(agg()).sort((x,y)=>y.b.H-x.b.H);
 return `<input id=q placeholder="Buscar por equipo o fecha (AAAA-MM-DD)" value="${esc(q)}">${f.map(card).join('')||'<p class=m>Sin partidos.</p>'}
 <h3>Estadísticas acumuladas (partidos finalizados)</h3><div class=wrap><table><tr><th></th><th>G</th><th>AB</th><th>H</th><th>HR</th><th>RBI</th><th>AVG</th><th>OBP</th><th>OPS</th></tr>${A.map(a=>{const x=bat(a.b);return `<tr><td>${esc(a.n)}</td><td>${a.G}</td><td>${a.b.AB}</td><td>${a.b.H}</td><td>${a.b.HR}</td><td>${a.b.RBI}</td><td>${f3(x.avg)}</td><td>${f3(x.obp)}</td><td>${f3(x.ops)}</td></tr>`}).join('')}</table></div>`}
function vDetail(){return report(cur,replay(cur))+`<button class=s data-a=print>Imprimir</button><button class=r data-a=delGame>Eliminar partido</button>`}
/* ---------- Exportar / importar ---------- */
function dl(name,txt,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click()}
const csv=r=>r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
function expCsv(kind){const r=[];for(const g of games){const s=replay(g);for(const t of[0,1]){const ids=kind==='bat'?Object.keys(s.bs).filter(i=>g.tm[i]===t):Object.keys(s.ps).filter(i=>g.tm[i]===t);
 for(const id of ids){if(kind==='bat'){const b=s.bs[id],x=bat(b);r.push([g.id,g.date,g.tn[t],g.names[id],b.AB,b.H,b['1B'],b['2B'],b['3B'],b.HR,b.R,b.RBI,b.BB,b.SO,b.HBP,b.SF,b.SH,f3(x.avg),f3(x.obp),f3(x.slg),f3(x.ops)])}
  else{const p=s.ps[id],x=pit(p);r.push([g.id,g.date,g.tn[t],g.names[id],x.ip,p.H,p.R,p.ER,p.BB,p.SO,p.HR,p.HBP,f2(x.era),f2(x.whip),f2(x.kbb)])}}}}
 r.unshift(kind==='bat'?['partido','fecha','equipo','jugador','AB','H','1B','2B','3B','HR','R','RBI','BB','SO','HBP','SF','SH','AVG','OBP','SLG','OPS']:['partido','fecha','equipo','jugador','IP','H','R','ER','BB','SO','HR','HBP','ERA','WHIP','K/BB']);
 dl(`${kind==='bat'?'bateo':'pitcheo'}.csv`,csv(r),'text/csv')}
async function importJson(f){try{const d=JSON.parse(await f.text());if(d.schema!==1||!Array.isArray(d.teams)||!Array.isArray(d.games))throw 0;
 for(const g of d.games)if(!g.id||!Array.isArray(g.ev)||!g.lu||!g.p||!g.names||!g.n)throw 0;
 if(!confirm(`Combinar ${d.teams.length} equipos y ${d.games.length} partidos con tus datos? Los registros con el mismo ID se sobrescriben; no se duplican.`))return;
 for(const t of d.teams)await idb.put('teams',t);for(const g of d.games)await idb.put('games',g);
 teams=await idb.all('teams');games=await idb.all('games');toast('Importado');render()}catch(e){toast('Archivo de respaldo inválido')}}
/* ---------- Eventos ---------- */
const A={close:()=>modal(''),goNew:()=>{view='new';render();cfgPlayers()},teamForm:el=>teamForm(el.dataset.id),teamSave:el=>teamSave(el.dataset.id),
 teamDel:async el=>{if(confirm('¿Eliminar equipo? Los partidos guardados conservan sus datos.')){await idb.del('teams',el.dataset.id);teams=await idb.all('teams');render()}},
 start:startGame,open:el=>{cur=games.find(g=>g.id===el.dataset.id);if(cur.st==='pausa'){cur.st='curso';put('games',cur)}view=cur.st==='fin'?'detail':'game';render()},
 pa:el=>paModal(el.dataset.r),paOk:el=>paOk(el.dataset.r),pchg:el=>{if(el.id==='rbi')return;pchg(el.dataset.r)},
 undo:()=>{if(!cur.ev.length)return toast('Nada que deshacer');if(confirm('¿Deshacer la última jugada?')){cur.ev.pop();cur.st='curso';view='game';after()}},
 sub:subModal,subT:el=>{$('#subf').outerHTML=subFields(+el.value)},subOk:()=>{const t=+$('#st_t').value,o=$('#s_out').value,i=$('#s_in').value;if(!i)return toast('No hay jugador disponible');cur.ev.push({t:'SUB',team:t,out:o,in:i});modal('');after()},
 pitch:pitchModal,pitT:el=>{$('#pf').innerHTML=pitF(+el.value)},pitOk:()=>{const p=$('#p_n').value;if(!p)return toast('Sin jugadores disponibles');cur.ev.push({t:'PIT',team:+$('#p_t').value,pid:p});modal('');after()},
 log:()=>modal(`<h3>Jugadas</h3>${st.log.slice().reverse().map(x=>`<div>${esc(x)}</div>`).join('')||'<p class=m>Sin jugadas.</p>'}<button class=s data-a=close>Cerrar</button>`),
 pause:()=>{cur.st='pausa';put('games',cur);view='home';render()},
 finish:()=>{if(confirm('¿Finalizar el partido ahora?')){cur.st='fin';cur.fin=true;put('games',cur);render()}},
 print:()=>window.print(),delGame:async()=>{if(confirm('¿Eliminar este partido definitivamente?')){await idb.del('games',cur.id);games=await idb.all('games');view='hist';render()}},
 expJson:()=>dl('respaldo-beisbol.json',JSON.stringify({schema:1,exportado:new Date().toISOString(),teams,games}),'application/json'),expBat:()=>expCsv('bat'),expPit:()=>expCsv('pit'),
 theme:()=>{const r=document.documentElement,d=getComputedStyle(r).getPropertyValue('--bg').trim()==='#0f1512';r.dataset.t=d?'l':'d';try{localStorage.tema=r.dataset.t}catch(e){}}};
document.addEventListener('click',e=>{const v=e.target.closest('[data-v]');if(v){view=v.dataset.v;render();if(view==='new')cfgPlayers();return}
 const el=e.target.closest('[data-a]');if(el&&el.tagName!=='SELECT'&&el.tagName!=='INPUT')A[el.dataset.a]?.(el)});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='imp'&&el.files[0])importJson(el.files[0]);
 if(el.dataset.a==='cfg'){$('#cfgp').innerHTML='';cfgPlayers()}else if(['pchg','subT','pitT'].includes(el.dataset.a))A[el.dataset.a](el)});
document.addEventListener('input',e=>{if(e.target.id==='rbi')e.target.dataset.t=1;if(e.target.id==='q'){q=e.target.value;const p=e.target.selectionStart;render();const n=$('#q');n.focus();n.setSelectionRange(p,p)}});
(async()=>{try{document.documentElement.dataset.t=localStorage.tema||''}catch(e){}
 try{await idb.open();teams=await idb.all('teams');games=await idb.all('games')}catch(e){$('#app').innerHTML='<div class=card>⚠ El almacenamiento del navegador no está disponible. La app no puede guardar datos.</div>';return}
 render()})();
