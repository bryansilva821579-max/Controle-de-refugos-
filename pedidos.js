/* Pedidos e prazos — lê as planilhas de pedidos da Fundição e de entregas da Usinagem,
   guarda os itens (local + nuvem) e mostra no Painel 360 o que está em dia, perto do prazo e atrasado. */
(function(){
'use strict';
window.__V=window.__V||{};window.__V.pedidos=244;
const KEY='controle_refugos_2026_pedidos_v1';
const NOME={F:'Fundição',U:'Usinagem'};
const P={o:'',m:'',d:7,q:''};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fm=(v,d)=>{const x=Number(v);return(Number.isFinite(x)?x:0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d})};
const norm=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');

/* ---------- armazenamento ---------- */
function ler(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');return o&&typeof o==='object'?{F:o.F||{recs:[],ts:0},U:o.U||{recs:[],ts:0}}:{F:{recs:[],ts:0},U:{recs:[],ts:0}}}catch(e){return{F:{recs:[],ts:0},U:{recs:[],ts:0}}}}
function gravar(o,agendar){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){alert('Não foi possível guardar os pedidos neste aparelho (memória cheia).')}if(agendar!==false){try{agendarSync()}catch(e){}}}

/* ---------- leitura em fluxo da planilha (as abas podem ter centenas de milhares de linhas vazias) ---------- */
async function lerAbas(file,filtro){
  const buf=new Uint8Array(await file.arrayBuffer()),dv=new DataView(buf.buffer),td=new TextDecoder();
  let e=buf.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('o arquivo não é uma planilha .xlsx válida');
  const n=dv.getUint16(e+10,true);let off=dv.getUint32(e+16,true);const ent={};
  for(let i=0;i<n;i++){if(dv.getUint32(off,true)!==0x02014b50)break;const met=dv.getUint16(off+10,true),csz=dv.getUint32(off+20,true),nl=dv.getUint16(off+28,true),el=dv.getUint16(off+30,true),cl=dv.getUint16(off+32,true),lo=dv.getUint32(off+42,true);ent[td.decode(buf.subarray(off+46,off+46+nl))]={met,csz,lo};off+=46+nl+el+cl}
  const dados=z=>{const lh=z.lo,nl=dv.getUint16(lh+26,true),el=dv.getUint16(lh+28,true),st=lh+30+nl+el;return buf.subarray(st,st+z.csz)};
  const texto=async nm=>{const z=ent[nm];if(!z)return null;const raw=dados(z);if(z.met===0)return td.decode(raw);return await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()};
  const dec=t=>String(t).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,c)=>String.fromCharCode(+c)).replace(/&amp;/g,'&');
  const wb=await texto('xl/workbook.xml'),rels=await texto('xl/_rels/workbook.xml.rels');if(!wb||!rels)throw new Error('planilha sem workbook');
  const alvos=[];
  for(const m of wb.matchAll(/<sheet\b[^>]*>/g)){const nm=(m[0].match(/\bname="([^"]*)"/)||[])[1],id=(m[0].match(/\br:id="([^"]*)"/)||[])[1];if(nm==null)continue;const nome=dec(nm).trim();if(!filtro(nome))continue;
    let t=null;for(const r of rels.matchAll(/<Relationship\b[^>]*>/g)){if((r[0].match(/\bId="([^"]*)"/)||[])[1]===id){t=(r[0].match(/\bTarget="([^"]*)"/)||[])[1];break}}
    if(t)alvos.push({nome,arq:t.replace(/^\/?(xl\/)?/,'xl/')})}
  const ss=[],sx=await texto('xl/sharedStrings.xml');if(sx)for(const m of sx.matchAll(/<si>([\s\S]*?)<\/si>/g)){let t='';for(const x of m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g))t+=x[1];ss.push(dec(t))}
  const linha=corpo=>{const r={};for(const c of corpo.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const at=c[1],ref=(at.match(/\br="([A-Z]+)\d+"/)||[])[1];if(!ref||c[2]==null)continue;
      const t=(at.match(/\bt="([^"]*)"/)||[])[1],v=(c[2].match(/<v>([\s\S]*?)<\/v>/)||[])[1];
      if(t==='inlineStr'){const q=c[2].match(/<t[^>]*>([\s\S]*?)<\/t>/);if(q)r[ref]=dec(q[1]);continue}
      if(v==null||v==='')continue;r[ref]=t==='s'?ss[+v]:(t==='str'||t==='e'||t==='b')?dec(v):Number(v)}
    return r};
  const out=[];
  for(const a of alvos){
    const z=ent[a.arq];if(!z)continue;const rows=[];
    let rd;if(z.met===0){rd=new Blob([dados(z)]).stream().getReader()}else rd=new Blob([dados(z)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const dc=new TextDecoder();let b='',vazias=0,dados_=0,parar=false;
    while(!parar){
      const {done,value}=await rd.read();if(value)b+=dc.decode(value,{stream:true});
      let p;while((p=b.indexOf('</row>'))>=0){
        const ini=b.lastIndexOf('<row',p);const corpo=ini>=0?b.slice(ini,p):'';b=b.slice(p+6);
        const r=linha(corpo);if(Object.keys(r).length){rows.push(r);dados_++;vazias=0}else{vazias++}
        if((dados_>0&&vazias>=400)||rows.length>8000){parar=true;break}
      }
      if(done)break;
    }
    try{await rd.cancel()}catch(e){}
    out.push({nome:a.nome,rows});
  }
  return out;
}
const iso=v=>{if(typeof v==='number'&&v>20000&&v<80000)return new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5).toISOString().slice(0,10);const m=String(v||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
const nn=v=>{if(v==null||v==='')return null;const x=typeof v==='number'?v:parseFloat(String(v).replace(/\./g,'').replace(',','.'));return Number.isFinite(x)?x:null};

function extrair(abas,tipo){
  const mapa=new Map();
  abas.sort((a,b)=>{const k=s=>{const m=s.match(/(\d{2})-(\d{2})/);return m?m[2]+m[1]:s};return k(a.nome).localeCompare(k(b.nome))});
  for(const ab of abas){
    const m0=ab.nome.match(/(\d{2})-(\d{2})/),sh=m0?'20'+m0[2]+'-'+m0[1]:'';
    let hi=-1;const col={};
    for(let i=0;i<Math.min(6,ab.rows.length);i++){const ts=Object.entries(ab.rows[i]).map(([k,v])=>[k,norm(v)]);if(ts.some(x=>x[1]==='pedido')&&ts.some(x=>x[1]==='cliente')){hi=i;ts.forEach(([k,t])=>{
      if(t.startsWith('codproduto'))col.c=col.c||k;else if(t==='pedido')col.p=col.p||k;else if(t==='cliente')col.cl=col.cl||k;else if(t.startsWith('descricao'))col.d=col.d||k;else if(t==='material')col.mt=col.mt||k;
      else if(t.startsWith('qtdedopedido'))col.q=col.q||k;else if(t.startsWith('quantenviada'))col.e=col.e||k;else if(t.startsWith('quantrefugada'))col.rf=col.rf||k;else if(t.startsWith('saldodevedor'))col.s=col.s||k;
      else if(t.startsWith('prazoentrega'))col.pz=col.pz||k;else if(t==='dataentrega'||t.startsWith('datadaultimaentre'))col.de=col.de||k;else if(t.startsWith('observ'))col.ob=col.ob||k});break}}
    if(hi<0||!col.p||!col.q||!col.pz)continue;
    for(let i=hi+1;i<ab.rows.length;i++){
      const r=ab.rows[i],ped=String(r[col.p]==null?'':r[col.p]).trim(),q=nn(r[col.q]);if(!ped||q==null||q<=0)continue;
      const e=nn(col.e?r[col.e]:null),sRaw=nn(col.s?r[col.s]:null),s=sRaw!=null?sRaw:Math.max(0,q-(e||0));
      const rec={t:tipo,p:ped,c:String(r[col.c]==null?'':r[col.c]).trim(),cl:String(r[col.cl]==null?'':r[col.cl]).trim(),d:String(r[col.d]==null?'':r[col.d]).trim(),mt:String(r[col.mt]==null?'':r[col.mt]).replace(/\s+/g,' ').trim(),q,e:e||0,s,pz:iso(r[col.pz]),de:col.de?iso(r[col.de]):'',sh};
      if(col.ob&&r[col.ob])rec.ob=String(r[col.ob]).slice(0,80);
      mapa.set(tipo+'|'+ped+'|'+rec.c,rec);
    }
  }
  return [...mapa.values()];
}
async function importar(file,tipo){
  const abas=await lerAbas(file,nm=>/^m[eê]s\s*\d{2}-\d{2}/i.test(nm));
  if(!abas.length)throw new Error('não achei abas “MÊS 01-26” etc. Confira se é a planilha de '+(tipo==='F'?'pedidos da Fundição':'entregas da Usinagem')+'.');
  const recs=extrair(abas,tipo);if(!recs.length)throw new Error('as abas foram lidas, mas não achei linhas de pedido (colunas PEDIDO, CLIENTE, QTDE DO PEDIDO, PRAZO ENTREGA).');
  const o=ler();o[tipo]={recs,ts:Date.now(),arq:String(file.name||'').slice(0,80),abas:abas.length};gravar(o);
  return {n:recs.length,abas:abas.length};
}

/* ---------- classificação ---------- */
const hojeIso=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dif=(a,b)=>Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/864e5);
function classif(r,hoje,lim){
  if(r.s>0){if(!r.pz)return{k:'ok',dias:null};const d=dif(r.pz,hoje);return d<0?{k:'atr',dias:d}:d<=lim?{k:'perto',dias:d}:{k:'ok',dias:d}}
  if(r.pz&&r.de&&r.de>r.pz)return{k:'entAtr',dias:dif(r.de,r.pz)};
  return{k:'ent',dias:null};
}
function todos(){const o=ler();return o.F.recs.concat(o.U.recs)}
function filtrados(){
  const hoje=hojeIso(),q=norm(P.q);
  return todos().filter(r=>(!P.o||r.t===P.o)&&(!P.m||(r.pz||'').slice(0,7)===P.m)&&(!q||norm(r.cl+r.d+r.p+r.c).includes(q))).map(r=>Object.assign({},r,{st:classif(r,hoje,P.d)}));
}

/* ---------- visual ---------- */
const COR={atr:'#ef4444',perto:'#eab308',ok:'#22c55e',ent:'#3b82f6',entAtr:'#a855f7'};
const ROT={atr:'Atrasado',perto:'Perto do prazo',ok:'No prazo',ent:'Entregue no prazo',entAtr:'Entregue com atraso'};
function barra(){
  const o=ler(),ms=[...new Set(todos().map(r=>(r.pz||'').slice(0,7)).filter(Boolean))].sort();
  const lbl=m=>{const [a,b]=m.split('-');return ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][+b-1]+'/'+a};
  return '<div class="p3bar" style="margin-bottom:10px;gap:8px;flex-wrap:wrap"><label class="p3hint">Origem: <select id="pdO"><option value="">Fundição + Usinagem</option><option value="F"'+(P.o==='F'?' selected':'')+'>Fundição</option><option value="U"'+(P.o==='U'?' selected':'')+'>Usinagem</option></select></label>'+
   '<label class="p3hint">Prazo em: <select id="pdM"><option value="">Todos os meses</option>'+ms.map(m=>'<option value="'+m+'"'+(P.m===m?' selected':'')+'>'+lbl(m)+'</option>').join('')+'</select></label>'+
   '<label class="p3hint">“Perto do prazo” = até <select id="pdD">'+[3,5,7,10,15,30].map(d=>'<option value="'+d+'"'+(P.d===d?' selected':'')+'>'+d+' dias</option>').join('')+'</select></label>'+
   '<label class="p3hint">Buscar: <input id="pdQ" type="search" value="'+esc(P.q)+'" placeholder="cliente, peça, pedido" style="width:170px"></label></div>';
}
function vazio(){const o=ler();if(o.F.recs.length||o.U.recs.length)return '';return '<div class="p3c"><h4>Pedidos e prazos</h4><span class="mu">Ainda não há pedidos. Abra a aba “Importar planilhas” e leia a planilha de pedidos da Fundição e a de entregas da Usinagem.</span></div>'}
function soma(a,f){return a.reduce((x,r)=>x+f(r),0)}

function tResumo(H){
  const v=vazio();if(v)return v;
  const d=filtrados(),ab=d.filter(r=>r.s>0),c=k=>ab.filter(r=>r.st.k===k),pc=a=>soma(a,r=>r.s);
  const entr=d.filter(r=>r.s<=0),entA=entr.filter(r=>r.st.k==='entAtr');
  const atr=c('atr'),per=c('perto'),ok=c('ok');
  const sub=(a)=>'<small>'+fm(a.length)+' itens • '+fm(pc(a))+' peças a enviar</small>';
  let h=barra()+'<div class="p3kp">'+
    H.kpi('Pedidos em aberto',fm(ab.length),sub(ab),'','#ff6a1f')+
    H.kpi('Atrasados',fm(atr.length),sub(atr),'','#ef4444')+
    H.kpi('Perto do prazo (≤'+P.d+' d)',fm(per.length),sub(per),'','#eab308')+
    H.kpi('No prazo',fm(ok.length),sub(ok),'','#22c55e')+
    H.kpi('Já entregues',fm(entr.length),'<small>'+fm(entA.length)+' com atraso • '+(entr.length?fm((entr.length-entA.length)/entr.length*100,0):'—')+'% no prazo</small>','','#3b82f6')+'</div>';
  const cl=new Map();ab.forEach(r=>{const o=cl.get(r.cl)||{nome:r.cl,atr:0,perto:0,ok:0,v:0};o[r.st.k]+=r.s;o.v+=r.s;cl.set(r.cl,o)});
  const lista=[...cl.values()].sort((a,b)=>b.v-a.v).slice(0,14);
  h+='<div class="p3c"><h4>Peças a enviar por cliente</h4><div class="p3hint">Saldo devedor dos pedidos em aberto, separado por situação do prazo.</div>'+empil(lista)+'</div>';
  const men=new Map();ab.forEach(r=>{const m=(r.pz||'sem prazo').slice(0,7);men.set(m,(men.get(m)||0)+r.s)});
  const ml=[...men.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
  h+='<div class="p3c"><h4>Saldo a enviar por mês de prazo</h4>'+H.hbar(ml.map(([m,v])=>({nome:m.length===7?['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][+m.slice(5)-1]+'/'+m.slice(0,4):m,v,c:m<hojeIso().slice(0,7)?'#ef4444':'#ff6a1f'})),x=>fm(x)+' pç',0,'#ff6a1f')+'</div>';
  return h;
}
function empil(lista){
  const mx=Math.max(1,...lista.map(x=>x.v));
  return '<div class="hb">'+lista.map(x=>{const seg=(k,c)=>x[k]>0?'<i style="display:inline-block;height:100%;width:'+(x[k]/mx*100).toFixed(2)+'%;background:'+c+'" title="'+ROT[k]+': '+fm(x[k])+' pç"></i>':'';
    return '<div class="hr"><span class="hn" title="'+esc(x.nome)+'">'+esc(x.nome)+'</span><span class="ht" style="display:block;height:10px;white-space:nowrap;font-size:0">'+seg('atr',COR.atr)+seg('perto',COR.perto)+seg('ok',COR.ok)+'</span><span class="hv">'+fm(x.v)+' pç</span></div>'}).join('')+'</div>'+
    '<div class="p3hint" style="margin-top:6px"><span style="color:'+COR.atr+'">■</span> Atrasado &nbsp;<span style="color:'+COR.perto+'">■</span> Perto do prazo &nbsp;<span style="color:'+COR.ok+'">■</span> No prazo</div>';
}
function tClientes(H){
  const v=vazio();if(v)return v;
  const d=filtrados(),cl=new Map();
  d.forEach(r=>{const o=cl.get(r.cl)||{nome:r.cl,itens:0,q:0,e:0,s:0,ia:0,pa:0,ip:0,pp:0,io:0,po:0,ent:0};o.itens++;o.q+=r.q;o.e+=Math.min(r.e,r.q);
    if(r.s>0){o.s+=r.s;const k=r.st.k;if(k==='atr'){o.ia++;o.pa+=r.s}else if(k==='perto'){o.ip++;o.pp+=r.s}else{o.io++;o.po+=r.s}}else o.ent++;cl.set(r.cl,o)});
  const L=[...cl.values()].sort((a,b)=>b.s-a.s||b.q-a.q);
  const T=L.reduce((t,x)=>{for(const k of['itens','q','e','s','ia','pa','ip','pp','io','po','ent'])t[k]=(t[k]||0)+x[k];return t},{});
  const tr=(x,b)=>'<tr'+(b?' style="font-weight:800"':'')+'><td>'+esc(x.nome)+'</td><td>'+fm(x.itens)+'</td><td>'+fm(x.q)+'</td><td>'+fm(x.e)+'</td><td>'+(x.q?fm(x.e/x.q*100,0)+'%':'—')+'</td><td><b>'+fm(x.s)+'</b></td><td style="color:'+COR.atr+'">'+fm(x.ia)+' <small>('+fm(x.pa)+' pç)</small></td><td style="color:#b8860b">'+fm(x.ip)+' <small>('+fm(x.pp)+' pç)</small></td><td style="color:#15803d">'+fm(x.io)+' <small>('+fm(x.po)+' pç)</small></td></tr>';
  return barra()+'<div class="p3c"><h4>Pedidos por cliente</h4><div class="p3hint">Itens = linhas de pedido. “Atendido” = enviado ÷ pedido. Atrasado, perto e no prazo contam só os itens ainda com saldo a enviar.</div><div class="tablewrap"><table class="p3t"><thead><tr><th>Cliente</th><th>Itens</th><th>Pedido (pç)</th><th>Enviado (pç)</th><th>Atendido</th><th>A enviar (pç)</th><th>Atrasados</th><th>Perto do prazo</th><th>No prazo</th></tr></thead><tbody>'+L.map(x=>tr(x)).join('')+tr(Object.assign({nome:'TOTAL'},T),1)+'</tbody></table></div></div>';
}
function fusCel(fu,r){if(r.t!=='F')return '—';const a=fu.get(r.p,r.c),f=x=>x.slice(8)+'/'+x.slice(5,7);return a?(a.prox?'<span style="color:#15803d;font-weight:700">'+f(a.prox)+'</span>':'<span class="mu">já fundiu '+f(a.ult)+'</span>'):'<span style="color:#b91c1c;font-weight:700">sem fusão</span>'}
function tRisco(H){
  const v=vazio();if(v)return v;
  const fu=window.programacao?window.programacao.fusaoDe():null;
  const d=filtrados().filter(r=>r.s>0&&(r.st.k==='atr'||r.st.k==='perto')).sort((a,b)=>(a.pz||'').localeCompare(b.pz||'')||b.s-a.s);
  const br=s=>s?s.slice(8)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'—';
  const atr=d.filter(r=>r.st.k==='atr');
  return barra()+'<div class="p3c"><h4>Atrasados e perto do prazo</h4><div class="p3hint">'+fm(atr.length)+' atrasados ('+fm(soma(atr,r=>r.s))+' pç) e '+fm(d.length-atr.length)+' vencendo em até '+P.d+' dias ('+fm(soma(d.filter(r=>r.st.k==='perto'),r=>r.s))+' pç). Ordenado do prazo mais antigo para o mais novo. Mostrando até 300 linhas.</div>'+
   (d.length?'<div class="tablewrap" style="max-height:620px"><table class="p3t"><thead><tr><th>Origem</th><th>Cliente</th><th>Pedido</th><th>Peça</th><th>Mat.</th><th>Pedido</th><th>Enviado</th><th>Saldo</th><th>Prazo</th><th>Situação</th>'+(fu&&fu.tem?'<th>Fusão programada</th>':'')+'</tr></thead><tbody>'+
   d.slice(0,300).map(r=>'<tr><td>'+NOME[r.t]+'</td><td>'+esc(r.cl)+'</td><td>'+esc(r.p)+'</td><td title="'+esc(r.c)+'">'+esc(r.d)+'</td><td>'+esc(r.mt)+'</td><td>'+fm(r.q)+'</td><td>'+fm(r.e)+'</td><td><b>'+fm(r.s)+'</b></td><td>'+br(r.pz)+'</td><td style="color:'+(r.st.k==='atr'?COR.atr:'#b8860b')+';font-weight:700">'+(r.st.k==='atr'?Math.abs(r.st.dias)+' d de atraso':r.st.dias===0?'vence hoje':'vence em '+r.st.dias+' d')+'</td>'+(fu&&fu.tem?'<td>'+fusCel(fu,r)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>':'<span class="mu">Nenhum item atrasado ou perto do prazo nesse filtro. 👏</span>')+'</div>';
}
function tImportar(H){
  const o=ler(),q=t=>{const x=o[t];return x.recs.length?fm(x.recs.length)+' itens • '+esc(x.arq||'')+' • '+new Date(x.ts).toLocaleString('pt-BR'):'nada importado ainda'};
  return '<div class="p3c"><h4>Importar planilhas de pedidos</h4><div class="p3hint">Leia as planilhas de cada origem. Ao importar, a lista daquela origem é substituída pelo conteúdo do arquivo (todas as abas “MÊS xx-26”), fica guardada neste aparelho e sobe para a nuvem para os outros aparelhos. Só as abas mensais são lidas; o arquivo não é enviado a lugar nenhum.</div>'+
   '<div class="p3bar" style="flex-direction:column;align-items:flex-start;gap:10px"><div><b>Fundição — Programação de pedidos</b><br><span class="p3hint">'+q('F')+'</span><br><input type="file" id="pdFF" accept=".xlsx"></div>'+
   '<div><b>Usinagem — Programação de entregas</b><br><span class="p3hint">'+q('U')+'</span><br><input type="file" id="pdFU" accept=".xlsx"></div><div id="pdMsg" class="p3hint"></div></div>'+
   '<div class="p3hint" style="margin-top:10px">Perto do prazo e atrasado são calculados com a data de hoje e o saldo a enviar (pedido − enviado), não pelo texto da coluna “ATRASADO” da planilha. Pedidos antigos com saldo aberto continuam contando como atrasados até serem baixados na planilha.</div></div>';
}
const ABAS={pdres:tResumo,pdcli:tClientes,pdrisco:tRisco,pdimp:tImportar};
function tab(id,H){try{return ABAS[id]?ABAS[id](H):''}catch(e){console.error(e);return '<div class="p3c"><span class="mu">Não foi possível montar esta aba: '+esc(e.message||e)+'</span></div>'}}
function rerender(){try{window.__painel360&&window.__painel360.render(true)}catch(e){}}

document.addEventListener('change',async ev=>{
  const t=ev.target;if(!t||!t.id)return;
  if(t.id==='pdO'){P.o=t.value;rerender()}else if(t.id==='pdM'){P.m=t.value;rerender()}else if(t.id==='pdD'){P.d=+t.value||7;rerender()}
  else if(t.id==='pdFF'||t.id==='pdFU'){
    const f=t.files&&t.files[0];if(!f)return;const tipo=t.id==='pdFF'?'F':'U',msg=document.getElementById('pdMsg');
    if(msg)msg.textContent='Lendo '+f.name+'… (pode levar alguns segundos)';
    try{const r=await importar(f,tipo);rerender();setTimeout(()=>{const m=document.getElementById('pdMsg');if(m)m.textContent='✔ '+NOME[tipo]+': '+r.n+' itens lidos de '+r.abas+' abas.'},60)}
    catch(e){const m=document.getElementById('pdMsg');if(m)m.textContent='⚠ '+(e.message||e)}
    t.value='';
  }
});
let qT=null;document.addEventListener('input',ev=>{const t=ev.target;if(t&&t.id==='pdQ'){P.q=t.value;clearTimeout(qT);qT=setTimeout(()=>{rerender();const i=document.getElementById('pdQ');if(i){i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(e){}}},350)}});

/* ---------- nuvem ---------- */
let busy=false,tmr=null;
function agendarSync(){clearTimeout(tmr);tmr=setTimeout(()=>{sync()},1500)}
async function sync(){
  if(busy||typeof firebaseDbOnline==='undefined'||!firebaseDbOnline||!firebaseOnlineConnected||typeof blobLerNome!=='function')return;
  busy=true;
  try{
    const R=await blobLerNome('pedidos'),L=ler();let mudou=false,subir=false;const N=JSON.parse(JSON.stringify(L));
    for(const t of['F','U']){const r=R&&R[t],l=L[t];
      if(r&&Array.isArray(r.recs)&&(+r.ts||0)>(+l.ts||0)){N[t]=r;mudou=true}
      else if(l.recs.length&&(+l.ts||0)>(r?(+r.ts||0):0))subir=true}
    if(mudou){gravar(N,false);rerender()}
    if(subir||(mudou&&false)){const fin=ler();await blobEnviar('pedidos',fin,true)}
  }catch(e){console.warn('Pedidos:',e)}finally{busy=false}
}
setInterval(()=>{try{if(!document.hidden)sync()}catch(e){}},300000);
setTimeout(()=>{try{sync()}catch(e){}},15000);

window.pedidos={tab,ler,gravar,sync,importar,_lerAbas:lerAbas,_extrair:extrair,_classif:classif,_P:P};
})();
