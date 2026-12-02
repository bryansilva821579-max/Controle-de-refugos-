/* Programação — ocupação das máquinas da Usinagem (semáforo) e programação diária de fusão (Mil Fundição). */
(function(){
'use strict';
window.__V=window.__V||{};window.__V.programacao=244;
const KEY='controle_refugos_2026_progr_v1';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fm=(v,d)=>{const x=Number(v);return(Number.isFinite(x)?x:0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d,minimumFractionDigits:d==null?0:d})};
const P={mq:'',f:''};
const COR={v:'#22c55e',a:'#eab308',r:'#ef4444',z:'#94a3b8'};
const br=s=>s?String(s).slice(8,10)+'/'+String(s).slice(5,7)+(String(s).length>10?' '+String(s).slice(11,16):''):'—';

function ler(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');return{U:(o&&o.U)||{maq:[],ts:0},F:(o&&o.F)||{dias:[],ts:0}}}catch(e){return{U:{maq:[],ts:0},F:{dias:[],ts:0}}}}
function gravar(o,ag){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){alert('Não foi possível guardar a programação neste aparelho (memória cheia).')}if(ag!==false)agendar()}

const isoDT=v=>{if(typeof v!=='number'||v<20000||v>80000)return '';return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,16)};
const isoD=v=>{const s=isoDT(v);if(s)return s.slice(0,10);const m=String(v||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
const num=v=>{if(v==null||v==='')return null;const x=typeof v==='number'?v:parseFloat(String(v).replace(',','.'));return Number.isFinite(x)?x:null};
const nowN=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes())};
const tN=s=>s?Date.parse(s.length>10?s+':00Z':s+'T00:00:00Z'):NaN;

/* ---------- Usinagem ---------- */
async function importarUsinagem(file){
  const L=window.pedidos&&window.pedidos._lerAbas;if(!L)throw new Error('recarregue a página (Ctrl+F5) para carregar os pedidos');
  const oc=await L(file,nm=>/^ocupa/i.test(nm.normalize('NFD').replace(/[̀-ͯ]/g,'')));
  if(!oc.length)throw new Error('não achei a aba “OCUPAÇÃO MÁQUINAS”. Confira se é a planilha de programação de produção da Usinagem.');
  const rows=oc[0].rows,lista=[];let setor='';
  rows.forEach(r=>{if(r.B&&String(r.B).trim()&&String(r.A||'').toUpperCase()!=='SETOR'&&String(r.A||'').toUpperCase()!=='HOJE:'){
    if(r.A)setor=String(r.A).trim();lista.push({n:String(r.B).trim(),setor:r.A?String(r.A).trim():setor,lic:num(r.D)||15,lsc:num(r.E)||30})}});
  if(!lista.length)throw new Error('a aba de ocupação está vazia.');
  const nomes=new Set(lista.map(x=>x.n));
  const abas=await L(file,nm=>nomes.has(nm));
  const out=[];
  lista.forEach(m=>{
    const ab=abas.find(a=>a.nome===m.n);const o={n:m.n,setor:m.setor,lic:m.lic,lsc:m.lsc,ate:'',jobs:[]};
    if(ab){const r0=ab.rows[0]||{};o.ate=isoDT(r0.C)||isoDT(r0.B)||'';
      ab.rows.forEach(r=>{if(r.Q)return;const cod=r.A,fim=isoDT(r.O)||isoDT(r.M),ini=isoDT(r.L);if(cod==null||!fim||!ini||ini<'2026-01-01')return;
        o.jobs.push({c:String(cod),p:String(r.B==null?'':r.B),cl:String(r.C==null?'':r.C).trim(),it:String(r.D==null?'':r.D).trim(),op:r.E==null?'':String(r.E),q:num(r.F)||0,tm:num(r.H)||0,pz:isoD(r.K),ini,fim})});
      const lim=isoDT(Date.now()/864e5+25569-31);o.jobs=o.jobs.filter(j=>j.fim>=lim)}
    out.push(o)});
  const o=ler();o.U={maq:out,ts:Date.now(),arq:String(file.name||'').slice(0,80)};gravar(o);
  return {maq:out.length,jobs:out.reduce((a,m)=>a+m.jobs.length,0)};
}
function sit(m,agora){
  const ate=m.ate?tN(m.ate):NaN,dias=isFinite(ate)?Math.max(0,(ate-agora)/864e5):0;
  const k=!m.jobs.length&&dias<=0.05?'z':dias<=m.lic?'v':dias<=m.lsc?'a':'r';
  return{dias,k};
}
const ROT={v:'Dentro da folga',a:'Atenção',r:'Sobrecarga',z:'Livre'};
function tOcup(H){
  const o=ler().U;if(!o.maq.length)return '<div class="p3c"><h4>Ocupação das máquinas</h4><span class="mu">Ainda não há programação da Usinagem. Abra a aba “Importar programação” e leia a planilha de programação de produção da Usinagem.</span></div>';
  const ag=nowN(),L=o.maq.map(m=>Object.assign({m},sit(m,ag)));
  const cnt=k=>L.filter(x=>x.k===k).length;
  const atr=o.maq.reduce((a,m)=>a+m.jobs.filter(j=>j.pz&&j.fim.slice(0,10)>j.pz).length,0),njobs=o.maq.reduce((a,m)=>a+m.jobs.length,0);
  const tot=L.reduce((a,x)=>a+x.dias,0);
  let h='<div class="p3kp">'+H.kpi('Máquinas no verde',fm(cnt('v')+cnt('z')),'<small>de '+L.length+' • '+cnt('z')+' livres</small>','',COR.v)+H.kpi('Em atenção',fm(cnt('a')),'<small>acima de '+(o.maq[0].lic)+' dias de fila</small>','',COR.a)+H.kpi('Sobrecarga',fm(cnt('r')),'<small>acima de '+(o.maq[0].lsc)+' dias de fila</small>','',COR.r)+
    H.kpi('Dias de fila (soma)',fm(tot,1),'<small>'+fm(njobs)+' ordens na fila</small>','','#3b82f6')+H.kpi('Vão passar do prazo',fm(atr),'<small>ordens com término previsto depois do prazo</small>','',atr?COR.r:COR.v)+'</div>';
  h+='<div class="p3hint" style="margin:6px 0">Dias de fila = quanto falta, a partir de agora, para a máquina terminar tudo o que está programado nela. 🟢 até '+o.maq[0].lic+' dias • 🟡 até '+o.maq[0].lsc+' • 🔴 acima. Planilha lida em '+new Date(o.ts).toLocaleString('pt-BR')+' ('+esc(o.arq||'')+'). A fila é recalculada com a hora atual; para refletir mudanças na programação, importe de novo.</div>';
  const setores=[...new Set(L.map(x=>x.m.setor))];
  const mx=Math.max(...L.map(x=>x.m.lsc*1.25),...L.map(x=>x.dias));
  setores.forEach(s=>{
    h+='<div class="p3c"><h4>'+esc(s)+'</h4><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">'+
    L.filter(x=>x.m.setor===s).map(x=>{const c=COR[x.k],pa=x.m.jobs.filter(j=>j.pz&&j.fim.slice(0,10)>j.pz).length,w=Math.min(100,x.dias/mx*100),pl=x.m.lic/mx*100,ps=x.m.lsc/mx*100;
      return '<div class="pgcard" data-pgm="'+esc(x.m.n)+'" tabindex="0" role="button" style="cursor:pointer;border:1px solid '+(P.mq===x.m.n?c:'rgba(128,128,128,.35)')+';border-radius:12px;padding:12px;background:rgba(128,128,128,.06)">'+
      '<div style="display:flex;align-items:center;gap:10px"><span style="width:26px;height:26px;border-radius:50%;background:'+c+';box-shadow:0 0 12px '+c+';flex:none"></span><div><b style="font-size:16px">'+esc(x.m.n)+'</b><br><small style="opacity:.75">'+ROT[x.k]+'</small></div><div style="margin-left:auto;text-align:right"><b style="font-size:20px">'+fm(x.dias,1)+'</b><br><small style="opacity:.75">dias</small></div></div>'+
      '<div style="position:relative;height:8px;border-radius:5px;background:rgba(128,128,128,.25);margin-top:10px"><i style="position:absolute;left:0;top:0;bottom:0;width:'+w.toFixed(1)+'%;background:'+c+';border-radius:5px"></i><i style="position:absolute;left:'+pl.toFixed(1)+'%;top:-3px;bottom:-3px;width:2px;background:#eab308"></i><i style="position:absolute;left:'+ps.toFixed(1)+'%;top:-3px;bottom:-3px;width:2px;background:#ef4444"></i></div>'+
      '<small style="opacity:.8;display:block;margin-top:8px">'+x.m.jobs.length+' ordens'+(pa?' • <b style="color:'+COR.r+'">'+pa+' passam do prazo</b>':'')+(x.m.ate?' • livre em '+br(x.m.ate):'')+'</small></div>'}).join('')+'</div></div>';
  });
  const sel=o.maq.find(m=>m.n===P.mq);
  if(sel){const x=L.find(y=>y.m===sel);h+='<div class="p3c"><h4>Fila da máquina '+esc(sel.n)+' — '+fm(x.dias,1)+' dias</h4>'+(sel.jobs.length?'<div class="tablewrap"><table class="p3t"><thead><tr><th>Peça</th><th>Pedido</th><th>Cliente</th><th>Item</th><th>Op.</th><th>Qtde</th><th>Início</th><th>Fim previsto</th><th>Prazo</th><th>Situação</th></tr></thead><tbody>'+
    sel.jobs.slice().sort((a,b)=>a.ini.localeCompare(b.ini)).map(j=>{const late=j.pz&&j.fim.slice(0,10)>j.pz;return '<tr><td>'+esc(j.c)+'</td><td>'+esc(j.p)+'</td><td>'+esc(j.cl)+'</td><td>'+esc(j.it)+'</td><td>'+esc(j.op)+'</td><td>'+fm(j.q)+'</td><td>'+br(j.ini)+'</td><td>'+br(j.fim)+'</td><td>'+br(j.pz)+'</td><td style="font-weight:700;color:'+(late?COR.r:COR.v)+'">'+(late?'passa do prazo':'no prazo')+'</td></tr>'}).join('')+'</tbody></table></div>':'<span class="mu">Nada programado nesta máquina.</span>')+'</div>'}
  else h+='<div class="p3hint">Toque em uma máquina para ver a fila de ordens dela.</div>';
  return h;
}

/* ---------- Fundição (Mil Fundição) ---------- */
async function importarFusao(file){
  const L=window.pedidos&&window.pedidos._lerAbas;if(!L)throw new Error('recarregue a página (Ctrl+F5) para carregar os pedidos');
  const abas=await L(file,nm=>/^\d{2}-\d{2}-\d{2}$/.test(nm));
  if(!abas.length)throw new Error('não achei as abas diárias (02-10-26, 03-11-26…). Confira se é a planilha Programação Mil Fundição.');
  const dias=[];
  abas.forEach(ab=>{const m=ab.nome.match(/^(\d{2})-(\d{2})-(\d{2})$/),d='20'+m[3]+'-'+m[2]+'-'+m[1],itens=[];
    ab.rows.forEach(r=>{const mat=String(r.A==null?'':r.A).trim(),cod=r.M;if(!mat||/^geral/i.test(mat)||cod==null||!(num(r.H)>0))return;
      itens.push({m:mat,o:num(r.B)||1,c:String(cod),of:r.N==null?'':String(r.N),p:String(r.O==null?'':r.O),cl:String(r.P==null?'':r.P).trim(),ds:String(r.Q==null?'':r.Q).trim(),pc:num(r.H)||0,kg:num(r.D)||0,kl:num(r.E)||0,pf:isoD(r.V),pe:isoD(r.W)})});
    if(itens.length)dias.push({d,itens})});
  dias.sort((a,b)=>a.d.localeCompare(b.d));
  const o=ler();o.F={dias,ts:Date.now(),arq:String(file.name||'').slice(0,80)};gravar(o);
  return {dias:dias.length,itens:dias.reduce((a,d)=>a+d.itens.length,0)};
}
const hojeIso=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dsem=d=>['dom','seg','ter','qua','qui','sex','sáb'][new Date(d+'T12:00:00Z').getUTCDay()];
function tFusao(H){
  const o=ler().F;if(!o.dias.length)return '<div class="p3c"><h4>Programação de fusão</h4><span class="mu">Ainda não há programação da Fundição. Abra a aba “Importar programação” e leia a planilha Programação Mil Fundição.</span></div>';
  const hj=hojeIso(),fut=o.dias.filter(d=>d.d>=hj),pas=o.dias.filter(d=>d.d<hj);
  const tot=d=>({kg:d.itens.reduce((a,i)=>a+i.kg,0),kl:d.itens.reduce((a,i)=>a+i.kl,0),pc:d.itens.reduce((a,i)=>a+i.pc,0),n:d.itens.length,cor:new Set(d.itens.map(i=>i.o)).size});
  const T=o.dias.map(d=>Object.assign({d:d.d},tot(d)));
  const mes=P.f||'';const ms=[...new Set(o.dias.map(d=>d.d.slice(0,7)))];
  const lbl=m=>['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][+m.slice(5)-1]+'/'+m.slice(0,4);
  const TT=T.filter(x=>!mes||x.d.slice(0,7)===mes);
  const proxima=fut[0];
  let h='<div class="p3kp">'+H.kpi('Dias programados',fm(TT.length),'<small>'+(mes?lbl(mes):'todos os meses lidos')+'</small>','','#ff6a1f')+
   H.kpi('Metal a fundir (bruto)',fm(TT.reduce((a,x)=>a+x.kg,0)/1000,1)+' t','<small>líquido '+fm(TT.reduce((a,x)=>a+x.kl,0)/1000,1)+' t</small>','','#3b82f6')+
   H.kpi('Peças programadas',fm(TT.reduce((a,x)=>a+x.pc,0)),'<small>'+fm(TT.reduce((a,x)=>a+x.n,0))+' itens</small>','','#22c55e')+
   H.kpi('Próxima fusão',proxima?br(proxima.d):'—',proxima?'<small>'+dsem(proxima.d)+' • '+fm(tot(proxima).kg/1000,2)+' t • '+tot(proxima).n+' itens</small>':'<small>nenhum dia futuro na planilha</small>','','#a855f7')+'</div>';
  h+='<div class="p3bar" style="margin:8px 0"><label class="p3hint">Mês: <select id="pgFM"><option value="">Todos</option>'+ms.map(m=>'<option value="'+m+'"'+(mes===m?' selected':'')+'>'+lbl(m)+'</option>').join('')+'</select></label></div>';
  h+='<div class="p3c"><h4>Metal a fundir por dia (kg bruto)</h4>'+H.hbar(TT.map(x=>({nome:x.d.slice(8)+'/'+x.d.slice(5,7)+' '+dsem(x.d),v:x.kg,c:x.d<hj?'#8fa6bd':'#ff6a1f'})),v=>fm(v)+' kg',0,'#ff6a1f')+'<div class="p3hint">Cinza = dias que já passaram; laranja = hoje e próximos dias.</div></div>';
  h+='<div class="p3c"><h4>Dias de fusão</h4><div class="tablewrap" style="max-height:480px"><table class="p3t"><thead><tr><th>Dia</th><th>Corridas/ordens</th><th>Itens</th><th>Peças</th><th>Bruto (kg)</th><th>Líquido (kg)</th></tr></thead><tbody>'+TT.slice().reverse().map(x=>'<tr><td>'+x.d.slice(8)+'/'+x.d.slice(5,7)+'/'+x.d.slice(0,4)+' '+dsem(x.d)+'</td><td>'+x.cor+'</td><td>'+x.n+'</td><td>'+fm(x.pc)+'</td><td>'+fm(x.kg,1)+'</td><td>'+fm(x.kl,1)+'</td></tr>').join('')+'</tbody></table></div></div>';
  return h;
}
/* próxima data de fusão programada (de hoje em diante) para um item de pedido — usada na aba de atrasados */
function chave(p,c){const m=String(p||'').match(/^(\d+)\/?(\d+)?/);return String(c||'')+'|'+(m?(+m[1])+'/'+(+(m[2]||0)):'')}
function fusaoDe(){const o=ler().F,hj=hojeIso(),mp=new Map();o.dias.forEach(d=>d.itens.forEach(i=>{const k=chave(i.p,i.c),a=mp.get(k)||{ult:'',prox:''};if(d.d>a.ult)a.ult=d.d;if(d.d>=hj&&(!a.prox||d.d<a.prox))a.prox=d.d;mp.set(k,a)}));return{tem:o.dias.length>0,get:(p,c)=>mp.get(chave(p,c))||null}}

function tImportar(){
  const o=ler(),q=(x,l)=>l?esc(x.arq||'')+' • '+new Date(x.ts).toLocaleString('pt-BR')+' • '+l:'nada importado ainda';
  return '<div class="p3c"><h4>Importar programação</h4><div class="p3hint">Cada importação substitui a anterior daquela origem. Fica guardada neste aparelho e sobe para a nuvem para os outros aparelhos. O arquivo é lido no próprio aparelho.</div>'+
   '<div class="p3bar" style="flex-direction:column;align-items:flex-start;gap:12px"><div><b>Usinagem — Programação de produção</b> <span class="p3hint">(abas das máquinas + “OCUPAÇÃO MÁQUINAS”)</span><br><span class="p3hint">'+q(o.U,o.U.maq.length?o.U.maq.length+' máquinas':'')+'</span><br><input type="file" id="pgFU" accept=".xlsx"></div>'+
   '<div><b>Fundição — Programação Mil Fundição</b> <span class="p3hint">(abas diárias 02-10-26, 03-11-26…)</span><br><span class="p3hint">'+q(o.F,o.F.dias.length?o.F.dias.length+' dias':'')+'</span><br><input type="file" id="pgFF" accept=".xlsx"></div><div id="pgMsg" class="p3hint"></div></div></div>';
}
const ABAS={pgocup:tOcup,pgfus:tFusao,pgimp:tImportar};
function tab(id,H){try{return ABAS[id]?ABAS[id](H):''}catch(e){console.error(e);return '<div class="p3c"><span class="mu">Não foi possível montar esta aba: '+esc(e.message||e)+'</span></div>'}}
function rerender(){try{window.__painel360&&window.__painel360.render(true)}catch(e){}}

document.addEventListener('click',ev=>{const c=ev.target.closest&&ev.target.closest('[data-pgm]');if(c){P.mq=P.mq===c.dataset.pgm?'':c.dataset.pgm;rerender()}});
document.addEventListener('change',async ev=>{
  const t=ev.target;if(!t||!t.id)return;
  if(t.id==='pgFM'){P.f=t.value;rerender();return}
  if(t.id!=='pgFU'&&t.id!=='pgFF')return;
  const f=t.files&&t.files[0];if(!f)return;const U=t.id==='pgFU',msg=document.getElementById('pgMsg');
  if(msg)msg.textContent='Lendo '+f.name+'… (pode levar alguns segundos)';
  try{const r=U?await importarUsinagem(f):await importarFusao(f);rerender();setTimeout(()=>{const m=document.getElementById('pgMsg');if(m)m.textContent=U?'✔ Usinagem: '+r.maq+' máquinas e '+r.jobs+' ordens na fila.':'✔ Fundição: '+r.dias+' dias de fusão e '+r.itens+' itens.'},60)}
  catch(e){const m=document.getElementById('pgMsg');if(m)m.textContent='⚠ '+(e.message||e)}
  t.value='';
});

/* ---------- nuvem ---------- */
let busy=false,tmr=null;
function agendar(){clearTimeout(tmr);tmr=setTimeout(()=>{sync()},1500)}
async function sync(){
  if(busy||typeof firebaseDbOnline==='undefined'||!firebaseDbOnline||!firebaseOnlineConnected||typeof blobLerNome!=='function')return;
  busy=true;
  try{const R=await blobLerNome('programacao'),L=ler(),N=JSON.parse(JSON.stringify(L));let mud=false,sub=false;
    for(const t of['U','F']){const r=R&&R[t],l=L[t],ok=r&&(Array.isArray(r.maq)||Array.isArray(r.dias));
      if(ok&&(+r.ts||0)>(+l.ts||0)){N[t]=r;mud=true}else if((t==='U'?l.maq:l.dias).length&&(+l.ts||0)>(r?(+r.ts||0):0))sub=true}
    if(mud){gravar(N,false);rerender()}
    if(sub)await blobEnviar('programacao',ler(),true);
  }catch(e){console.warn('Programação:',e)}finally{busy=false}
}
setInterval(()=>{try{if(!document.hidden)sync()}catch(e){}},300000);
setTimeout(()=>{try{sync()}catch(e){}},17000);

window.programacao={tab,ler,gravar,sync,fusaoDe,importarUsinagem,importarFusao};
})();
