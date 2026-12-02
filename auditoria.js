/* =====================================================================
   AUDITORIA — histórico de alterações, lixeira (senha) e backup semanal
   Carregado depois de app.js e reuniao.js (ele "envolve" funções já existentes).
   ===================================================================== */
var AUD_KEY=KEY+'_audit',TRASH_KEY=KEY+'_lixeira',BK_KEY=KEY+'_backup_ultimo',BK_AUTO=KEY+'_backup_auto',USER_KEY='controle_refugos_2026_usuario',LIX_SESSION='refugos_lixeira_ok',LIX_HASH='ccdd11078688d58f0d6cf9ae88258df0a92782c626d93a37f320dc5d2b5654ed',REU_LS='controle_refugos_2026_reunioes';
var audMute=false,audSnap=null,cadSnap=null;

/* ---------- armazenamento ---------- */
function audLoad(){try{return JSON.parse(localStorage.getItem(AUD_KEY)||'[]')}catch(e){return[]}}
function audStore(a){a=a.slice(0,3000);try{localStorage.setItem(AUD_KEY,JSON.stringify(a))}catch(e){try{localStorage.setItem(AUD_KEY,JSON.stringify(a.slice(0,500)))}catch(x){}}}
function trLoad(){try{return JSON.parse(localStorage.getItem(TRASH_KEY)||'[]')}catch(e){return[]}}
function trStore(a){try{localStorage.setItem(TRASH_KEY,JSON.stringify(a.slice(0,500)))}catch(e){console.error('Lixeira: sem espaço',e)}}
var DEV_KEY='controle_refugos_2026_aparelho';
function audDev(){var d='';try{d=localStorage.getItem(DEV_KEY)||''}catch(e){}if(!d){var h=Math.random().toString(36).slice(2,6).toUpperCase()+Math.random().toString(36).slice(2,4).toUpperCase();d='PC-'+h;try{localStorage.setItem(DEV_KEY,d)}catch(e){}}return d}
function audPartList(){try{return (cadastros.participantes||[]).map(function(x){return String(typeof x==='string'?x:(x&&(x.nome||x.name))||'').trim()}).filter(Boolean)}catch(e){return[]}}
function audAskNome(atual){var L=audPartList(),msg=L.length?'Escolha seu nome digitando o NÚMERO (ou o nome) da lista — obrigatório:\n\n'+L.map(function(n,i){return (i+1)+' - '+n}).join('\n'):'Digite seu nome para registrar no histórico de alterações (obrigatório):';
  for(var t=0;t<5;t++){var r=(prompt(msg,atual||'')||'').trim();if(!r){msg='O nome é obrigatório para registrar alterações.\n\n'+(L.length?L.map(function(n,i){return (i+1)+' - '+n}).join('\n'):'Digite seu nome:');continue}
    if(L.length){if(/^\d+$/.test(r)&&L[+r-1])return L[+r-1];var m=L.filter(function(n){return n.toLowerCase()===r.toLowerCase()})[0];if(m)return m;if(confirm('"'+r+'" não está na lista de participantes (Cadastro → Participantes). Usar mesmo assim?'))return r;msg='Escolha o número ou o nome da lista:\n\n'+L.map(function(n,i){return (i+1)+' - '+n}).join('\n');continue}
    return r}return ''}
function audUser(ask){var u=(localStorage.getItem(USER_KEY)||'').trim();if(!u&&ask!==false){u=audAskNome('');if(u)localStorage.setItem(USER_KEY,u);else alert('Não foi possível registrar seu nome (o navegador pode estar bloqueando caixas de diálogo). Libere os pop-ups/diálogos deste site e informe o nome em Histórico → alterar nome.')}return u||'Não identificado'}
function audLog(tipo,acao,resumo,ref){var e={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:Date.now(),quem:audUser(true),disp:audDev(),tipo:tipo,acao:acao,resumo:String(resumo||'').slice(0,400),ref:ref||''},a=audLoad();a.unshift(e);audStore(a);
  try{if(typeof rtOnline==='function'&&rtOnline())firebaseRoot().collection('auditoria').doc(e.id).set(e).catch(function(){})}catch(x){}return e}
function trAdd(tipo,dados,resumo){var a=trLoad();a.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:Date.now(),quem:audUser(true),disp:audDev(),tipo:tipo,resumo:String(resumo||'').slice(0,300),dados:dados});trStore(a)}
(function(){var lim=Date.now()-180*864e5,a=trLoad(),b=a.filter(function(x){return x.ts>lim});if(b.length!==a.length)trStore(b)})();

/* ---------- diferenças ---------- */
function audDiffObj(o,n,ign){ign=ign||['FOTOS','ts','fa','fd'];var out=[];Object.keys(Object.assign({},o,n)).forEach(function(k){if(ign.indexOf(k)>=0)return;var a=o[k],b=n[k];if(JSON.stringify(a)!==JSON.stringify(b))out.push(k+': '+(a==null||a===''?'∅':a)+' → '+(b==null||b===''?'∅':b))});return out.slice(0,6).join('; ')}
function audRefRes(r){return [val(r,'codigo'),val(r,'produto'),'OF '+(val(r,'of')||'—'),(val(r,'quantidade')||0)+' pç',fmt(kg(r))+' kg'].join(' • ')}
function audJ(r){return JSON.stringify(r,function(k,v){return(k==='_rid'||k==='_rts'||k==='_del')?undefined:v})}
function audSnapBuild(){audSnap=new Map();(Array.isArray(data)?data:[]).forEach(function(r){audSnap.set(r,audJ(r))})}
function audRefugoDiff(){
  if(audMute||(typeof firebasePulling!=='undefined'&&firebasePulling)){audSnapBuild();return}
  if(!audSnap){audSnapBuild();return}
  var cur=new Set(data),added=[],removed=[],edited=[];
  data.forEach(function(r){if(!audSnap.has(r))added.push(r);else{var j=audJ(r);if(j!==audSnap.get(r))edited.push([JSON.parse(audSnap.get(r)),r])}});
  audSnap.forEach(function(j,r){if(!cur.has(r))removed.push(JSON.parse(j))});
  if(added.length===1&&removed.length===1){edited.push([removed[0],added[0]]);added=[];removed=[]}
  var total=added.length+removed.length+edited.length;
  if(total>25){if(removed.length<=300)removed.forEach(function(o){trAdd('Refugo',o,audRefRes(o))});audLog('Refugo','Lote','Alteração em lote: +'+added.length+' criados, −'+removed.length+' excluídos, '+edited.length+' editados','')}
  else{edited.forEach(function(p){var d=audDiffObj(p[0],p[1]);audLog('Refugo','Editou',audRefRes(p[1])+' | '+(d||'fotos'),'')});added.forEach(function(r){audLog('Refugo','Criou',audRefRes(r),'')});removed.forEach(function(o){trAdd('Refugo',o,audRefRes(o));audLog('Refugo','Excluiu',audRefRes(o),'')})}
  audSnapBuild()}
(function(){var f=window.save;if(typeof f!=='function')return;window.save=function(){var r=f.apply(this,arguments);try{audRefugoDiff()}catch(e){console.error('auditoria',e)}return r};
  ['pullRemoteQuiet','downloadFromFirebase'].forEach(function(n){var g=window[n];if(typeof g!=='function')return;window[n]=async function(){var r=await g.apply(this,arguments);try{audSnapBuild()}catch(e){}return r}});
  try{audSnapBuild()}catch(e){}})();

/* ---------- retrabalhos ---------- */
function audRtRes(r){return [r.cod,r.prod,'OF '+(r.of||'—'),(r.qtd||0)+' pç',r.st].join(' • ')}
(function(){var f=window.rtPut;if(typeof f!=='function')return;window.rtPut=function(r){var before=null;try{before=rtRaw().find(function(x){return x.id===r.id})||null}catch(e){}var res=f.apply(this,arguments);
  try{if(!audMute){if(r.del){if(before&&!before.del){trAdd('Retrabalho',before,audRtRes(before));audLog('Retrabalho','Excluiu',audRtRes(before),r.id)}}
  else if(!before||before.del)audLog('Retrabalho',before?'Restaurou':'Criou',audRtRes(r),r.id);
  else{var d=audDiffObj(before,r);if(d||true)audLog('Retrabalho','Editou',audRtRes(r)+(d?' | '+d:''),r.id)}}}catch(e){console.error('auditoria',e)}return res}})();

/* ---------- atas ---------- */
function audAtaRes(m){return 'Ata '+(m.num||'s/nº')+' de '+anaBR(m.data)+' • '+((m.acoes||[]).length)+' ação(ões)'}
function audAtas(before){var B={},C={},cur=window.reunioes||[];before.forEach(function(j){var o=JSON.parse(j);B[o.id]=o});cur.forEach(function(m){C[m.id]=m});
  cur.forEach(function(m){if(!B[m.id])audLog('Ata','Criou',audAtaRes(m),m.id);else if(JSON.stringify(m)!==JSON.stringify(B[m.id]))audLog('Ata','Editou',audAtaRes(m),m.id)});
  Object.keys(B).forEach(function(id){if(!C[id]){trAdd('Ata',B[id],audAtaRes(B[id]));audLog('Ata','Excluiu',audAtaRes(B[id]),id)}})}
['reuSalvar','reuDel'].forEach(function(n){var f=window[n];if(typeof f!=='function')return;window[n]=function(){var before=(window.reunioes||[]).map(function(m){return JSON.stringify(m)}),res=f.apply(this,arguments);try{if(!audMute)audAtas(before)}catch(e){console.error('auditoria',e)}return res}});

/* ---------- cadastros e meta ---------- */
function cadSnapBuild(){try{cadSnap=JSON.parse(JSON.stringify(cadastros))}catch(e){}}
function pecaDetalhe(){var out=[],F={descricao:'descrição',planta:'planta',pesoPrincipal:'peso principal',pesoArvore:'peso árvore',pesoFundUsin:'peso líq. fund./bruto usin.',pesoUsinado:'peso usinado'},K=function(x){return String(x.codigo||'')+'|'+String(x.cliente||'').toUpperCase()},old={},br=function(v){return v==null||v===''?'∅':String(v).replace('.',',')};
  (cadSnap&&cadSnap.pecas||[]).forEach(function(x){old[K(x)]=x});
  ((cadastros&&cadastros.pecas)||[]).forEach(function(x){var o=old[K(x)];if(!o)return;var d=[];Object.keys(F).forEach(function(f){if(JSON.stringify(o[f]==null?'':o[f])!==JSON.stringify(x[f]==null?'':x[f]))d.push(F[f]+' '+br(o[f])+' → '+br(x[f]))});if(d.length)out.push('Produto '+x.codigo+(x.cliente?' ('+x.cliente+')':'')+': '+d.join(', '))});
  return out.length>4?out.slice(0,4).join(' | ')+' | +'+(out.length-4)+' produto(s)':out.join(' | ')}
function cadDiffMsg(){if(!cadSnap)return'';var NM={pecas:'Produtos',motivos:'Motivos',clientes:'Clientes',responsaveis:'Responsáveis',participantes:'Participantes',materiais:'Materiais'},out=[];
  Object.keys(NM).forEach(function(k){var B=(cadSnap[k]||[]).map(function(x){return JSON.stringify(x)}),C=((cadastros&&cadastros[k])||[]).map(function(x){return JSON.stringify(x)}),sb=new Set(B),sc=new Set(C),ad=C.filter(function(x){return !sb.has(x)}).length,rm=B.filter(function(x){return !sc.has(x)}).length,ed=Math.min(ad,rm);ad-=ed;rm-=ed;
  if(ad||rm||ed)out.push(NM[k]+': '+(ad?'+'+ad+' ':'')+(rm?'−'+rm+' ':'')+(ed?'~'+ed+' alterados':''))});var pd='';try{pd=pecaDetalhe()}catch(e){}if(pd)out.push(pd);return out.join(' | ')}
(function(){var f=window.saveCad;try{cadSnapBuild()}catch(e){}if(typeof f==='function')window.saveCad=function(){var res=f.apply(this,arguments);try{var m=cadDiffMsg();if(m&&typeof cadastroAccessAllowed==='function'&&cadastroAccessAllowed())audLog('Cadastro','Editou',m,'');cadSnapBuild()}catch(e){console.error('auditoria',e)}return res};
  var g=window.saveMeta;if(typeof g==='function')window.saveMeta=function(){var b=JSON.stringify(meta),res=g.apply(this,arguments);try{if(JSON.stringify(meta)!==b)audLog('Meta','Editou','Meta % '+(JSON.parse(b).perc||'—')+' → '+meta.perc+' | Meta kg/mês '+(JSON.parse(b).kg||'—')+' → '+meta.kg,'')}catch(e){}return res}})();

/* ---------- lixeira: restaurar / excluir ---------- */
async function audSha(s){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')}
function trRestore(id){var a=trLoad(),it=a.find(function(x){return x.id===id});if(!it||!confirm('Restaurar este item ('+it.tipo+')?\n\n'+it.resumo+'\n\nObs.: fotos já apagadas não voltam.'))return;audMute=true;
  try{if(it.tipo==='Refugo'){data.push(it.dados);save();refresh()}
  else if(it.tipo==='Retrabalho'){rtPut(it.dados)}
  else if(it.tipo==='Ata'){window.reunioes=(window.reunioes||[]).concat([it.dados]);localStorage.setItem(REU_LS,JSON.stringify(window.reunioes));try{scheduleFirebasePush()}catch(e){}try{window.reuLists&&window.reuLists()}catch(e){}}
  audSnapBuild();trStore(a.filter(function(x){return x.id!==id}));audMute=false;audLog(it.tipo,'Restaurou',it.resumo,'')}catch(e){audMute=false;alert('Não foi possível restaurar: '+(e&&e.message||e))}lixRender();audRender()}
function trDelForever(id){if(!confirm('Excluir DEFINITIVAMENTE este item? Não poderá ser recuperado.'))return;trStore(trLoad().filter(function(x){return x.id!==id}));lixRender()}
function trEmpty(){if(!trLoad().length)return;if(!confirm('Esvaziar a lixeira? Todos os itens serão apagados de vez.'))return;trStore([]);audLog('Lixeira','Esvaziou','Lixeira esvaziada','');lixRender()}

/* ---------- backup ---------- */
function bkGather(){var g=function(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};return{app:'Controle de Perdas, Refugos e Retrabalhos',versao:window.APP_VERSION,geradoEm:new Date().toISOString(),usuario:audUser(false),
  data:g(KEY),cadastros:g(CADKEY),meta:g(KEY+'_meta'),producao:g(PROD_KEY),reunioes:g(REU_LS),retrabalhos:g(KEY+'_retrabalhos'),devolucoes:g('controle_refugos_2026_devolucoes_v1'),insQtd:g('controle_refugos_2026_insumos_qtd_v1'),insPreco:g('controle_refugos_2026_insumos_preco_v1'),metasFinas:g('controle_refugos_2026_metas_finas_v1'),relFund:g('controle_refugos_2026_relfund_v1'),pedidos:g('controle_refugos_2026_pedidos_v1'),programacao:g('controle_refugos_2026_progr_v1'),devolucoesExcl:g('controle_refugos_2026_devolucoes_v1_del'),producaoExcl:g(typeof PRODDEL_KEY!=='undefined'?PRODDEL_KEY:'controle_refugos_2026_producao_del_v1'),boletim:g(typeof BOLIMP_KEY!=='undefined'?BOLIMP_KEY:'controle_refugos_2026_boletim_import_v1'),auditoria:audLoad().slice(0,1000),lixeira:trLoad()}}
function bkDownload(auto){var d=new Date(),nome='backup_refugos_'+anaFmtD(d)+(auto?'_semanal':'')+'.json',b=new Blob([JSON.stringify(bkGather())],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(b);a.download=nome;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);localStorage.setItem(BK_KEY,String(Date.now()));
  audLog('Backup',auto?'Automático':'Manual','Arquivo '+nome,'');try{showToast('💾 Backup salvo: '+nome)}catch(e){}bkRender()}

/* ---------- exportar tudo para Excel ---------- */
function bkXlsx(){var g=window.__gestao;if(!g||!g.xlsxBlob){alert('Exportação em Excel indisponível (gestao.js não carregou). Recarregue com Ctrl+F5.');return}
  try{var B=bkGather(),LIM=32000;
  var cel=function(v){if(v==null)return '';if(typeof v==='number')return isFinite(v)?v:'';if(typeof v==='boolean')return v?'Sim':'Não';if(Array.isArray(v))return cel(v.every(function(x){return x==null||typeof x!=='object'})?v.join('; '):JSON.stringify(v));if(typeof v==='object')return cel(JSON.stringify(v));v=String(v);if(/^data:(image|application)/.test(v))return '(arquivo/foto)';return v.length>LIM?v.slice(0,LIM):v};
  var flat=function(arr){arr=Array.isArray(arr)?arr:[];var cols=[],seen={};arr.forEach(function(r){if(r&&typeof r==='object')Object.keys(r).forEach(function(k){if(k.charAt(0)==='_'||seen[k])return;seen[k]=1;cols.push(k)})});
    if(!cols.length)return[['(sem dados)']];var txt=/c[óo]d|^of$|^id$|n[úu]m|lote|cnpj/i;return[cols].concat(arr.map(function(r){return cols.map(function(k){var v=r&&r[k];if(typeof v==='string'&&!txt.test(k)&&/^-?(0|[1-9]\d{0,11})([.,]\d{1,6})?$/.test(v.trim()))return Number(v.trim().replace(',','.'));return cel(v)})}))};
  var bol=[];try{bol=(typeof bolTodas==='function'?bolTodas():[]).filter(function(c){return c[9]!==1})}catch(e){}
  var bolRows=[['Corrida','Data','CAD','Lingotes (kg)','Respingos/gotas (kg)','Panelões (kg)','Atualizado em','Material','Carga fria (kg)']].concat(bol.map(function(c){return[c[0],c[1],c[2],c[3],c[4],c[5],c[6]?new Date(c[6]).toLocaleString('pt-BR'):'',c[7]||'',c[8]||'']}));
  var cad=B.cadastros||{},pecas=cad.pecas||[];
  var met=B.meta?[['Meta %','Meta kg/mês'],[B.meta.perc,B.meta.kg]]:[['(sem meta)']];
  var lista=function(t,arr){return[[t]].concat((arr||[]).map(function(x){return[cel(typeof x==='string'?x:(x&&(x.nome||x.name||x.descricao))||x)]}))};
  var aud=(B.auditoria||[]);var ocX=[['Setor','Máquina','Peça','Pedido','Cliente','Item','Operação','Qtde','Início','Fim previsto','Prazo']],fuX=[['Dia','Material','Ordem','Cód. produto','OF','Pedido','Cliente','Descrição','Peças','Bruto kg','Líquido kg']];try{var _pg=B.programacao||{};((_pg.U||{}).maq||[]).forEach(function(m){m.jobs.forEach(function(j){ocX.push([m.setor,m.n,j.c,j.p,j.cl,j.it,j.op,j.q,j.ini,j.fim,j.pz])})});((_pg.F||{}).dias||[]).forEach(function(d){d.itens.forEach(function(i){fuX.push([d.d,i.m,i.o,i.c,i.of,i.p,i.cl,i.ds,i.pc,i.kg,i.kl])})})}catch(e){}var pedX=[['Origem','Pedido','Cód. produto','Cliente','Descrição','Material','Qtde pedido','Enviada','Saldo a enviar','Prazo','Data entrega','Aba (mês)']];try{var _pd=B.pedidos||{};['F','U'].forEach(function(t){((_pd[t]||{}).recs||[]).forEach(function(r){pedX.push([t==='F'?'Fundição':'Usinagem',r.p,r.c,r.cl,r.d,r.mt,r.q,r.e,r.s,r.pz,r.de,r.sh])})})}catch(e){}
  /* insumos, metas por cliente/peça e relatório de fundição (nodular × cinzento) */
  var IQ=B.insQtd||{},IP=B.insPreco||{},iMeses=Object.keys(IQ.meses||{}).sort(),iItens=(IQ.itens||[]).slice(),mf2=function(n){var o=iMeses.map(function(m){return(IQ.meses[m]||{})[n]});return o};
  var insConsumo=[['Insumo (kg)'].concat(iMeses,['Total'])].concat(iItens.map(function(n){var v=mf2(n).map(function(x){return x==null?'':x}),t=mf2(n).reduce(function(a,x){return a+(x||0)},0);return[n].concat(v,[t])}));
  var insPrecos=[['Insumo (R$/kg)'].concat(iMeses)].concat(iItens.map(function(n){return[n].concat(iMeses.map(function(m){var x=((IP.v||{})[n]||{})[m];return x==null?'':x}))}));
  var insCusto=[['Insumo (R$)'].concat(iMeses,['Total'])].concat(iItens.map(function(n){var t=0,v=iMeses.map(function(m){var q=(IQ.meses[m]||{})[n],pr=((IP.v||{})[n]||{})[m];if(q==null||pr==null)return'';t+=q*pr;return Math.round(q*pr*100)/100});return[n].concat(v,[Math.round(t*100)/100])}));
  var MFN=B.metasFinas||{},metasFin=[['Tipo','Cliente / peça','Meta (kg de refugo por mês)']].concat(Object.keys(MFN.c||{}).map(function(k){return['Cliente',k,MFN.c[k]]}),Object.keys(MFN.p||{}).map(function(k){return['Peça',k,MFN.p[k]]}));if(metasFin.length===1)metasFin.push(['(sem metas por cliente/peça)','','']);
  var fT=[['Mês','Tipo','Corridas','Carga (kg)','Custo de matéria-prima (R$)','R$ por corrida']],fC=[['Mês','Classe','Corridas','Carga (kg)','Custo (R$)','R$ por corrida','CE químico','Dureza HB']],fM=[['Mês','Matéria-prima','R$/kg','Nodular (kg)','Nodular (R$)','Cinzento (kg)','Cinzento (R$)','Total (R$)']];
  try{if(window.relFund&&relFund._ler){var RF=relFund._ler(),rfm=Object.keys(RF.meses||{}).filter(function(k){return RF.meses[k].car}).sort(),r2=function(x){return Math.round(x*100)/100};
    rfm.forEach(function(m){var c=relFund._calc(m),mt=(c.M.met||{}),mean=function(a){return a&&a[1]?r2(a[0]/a[1]):''};
      fT.push([m,'Ferro nodular',c.nc.N,r2(c.carga.N),r2(c.TN),c.nc.N?r2(c.TN/c.nc.N):'']);fT.push([m,'Ferro cinzento',c.nc.C,r2(c.carga.C),r2(c.TC),c.nc.C?r2(c.TC/c.nc.C):'']);
      c.rowsCls.forEach(function(x){var q=mt[x.c]||{};fC.push([m,x.c,x.n,r2(x.carga),r2(x.cu),r2(x.cu/x.n),mean(q.ce),mean(q.dur)])});
      c.nomes.forEach(function(n){fM.push([m,n,c.P[n],r2(c.Q.N[n]||0),r2(c.cN[n]),r2(c.Q.C[n]||0),r2(c.cC[n]),r2(c.cN[n]+c.cC[n])])})})}}catch(e){console.warn('Planilha: relatório de fundição',e)}
  [fT,fC,fM].forEach(function(t){if(t.length===1)t.push(['(importe o Boletim de Fusão no Relatório de fundição)'])});
  var resumo=[['Backup completo — Controle de Refugos'],['Gerado em',new Date().toLocaleString('pt-BR')],['Versão do sistema',String(B.versao||'')],['Usuário',String(B.usuario||'')],[''],['Aba','Registros'],
    ['Refugos',(B.data||[]).length],['Produção da fundição',(B.producao||[]).length],['Boletim de fusão (corridas)',bol.length],['Devoluções',(B.devolucoes||[]).length],['Retrabalhos',(B.retrabalhos||[]).length],['Atas de reunião',(B.reunioes||[]).length],['Cadastro de peças',pecas.length],['Insumos (itens × meses)',iItens.length+' × '+iMeses.length],['Metas por cliente/peça',Object.keys(MFN.c||{}).length+Object.keys(MFN.p||{}).length],['Relatório de fundição (meses)',Math.max(0,fT.length-1)/2],['Auditoria (últimos registros)',aud.length],[''],['Observação','Fotos não entram na planilha. Para restaurar o sistema use o backup .json; a planilha serve para consulta e análise.']];
  var sheets=[{name:'Resumo',rows:resumo},{name:'Refugos',rows:flat(B.data)},{name:'Produção fundição',rows:flat(B.producao)},{name:'Boletim de fusão',rows:bolRows},{name:'Devoluções',rows:flat(B.devolucoes)},{name:'Retrabalhos',rows:flat(B.retrabalhos)},{name:'Atas',rows:flat(B.reunioes)},{name:'Cadastro peças',rows:flat(pecas)},{name:'Motivos',rows:flat(cad.motivos)},{name:'Setores',rows:flat(cad.setores)},{name:'Clientes',rows:lista('Cliente',cad.clientes)},{name:'Responsáveis',rows:lista('Responsável',cad.responsaveis)},{name:'Metas',rows:met},{name:'Metas cliente-peça',rows:metasFin},{name:'Insumos consumo kg',rows:insConsumo},{name:'Insumos preços',rows:insPrecos},{name:'Insumos custo R$',rows:insCusto},{name:'Fundição por tipo',rows:fT},{name:'Fundição por classe',rows:fC},{name:'Fundição matéria-prima',rows:fM},{name:'Pedidos e prazos',rows:pedX},{name:'Ocupação máquinas',rows:ocX},{name:'Fusão programada',rows:fuX},{name:'Auditoria',rows:flat(aud)}];
  var d=new Date(),p2=function(n){return String(n).padStart(2,'0')},nome='backup_refugos_'+d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'.xlsx';g.baixar(g.xlsxBlob(sheets),nome);audLog('Backup','Excel','Arquivo '+nome,'');try{showToast('📊 Planilha salva: '+nome)}catch(e){}}
  catch(e){console.error(e);alert('Não foi possível gerar a planilha: '+(e&&e.message||e))}}
window.bkXlsx=bkXlsx;
function bkAutoCheck(){if(localStorage.getItem(BK_AUTO)==='0')return;if(document.documentElement.classList.contains('gate-on'))return;if(!(Array.isArray(data)&&data.length))return;if(Date.now()-Number(localStorage.getItem(BK_KEY)||0)<7*864e5)return;bkDownload(true)}
setTimeout(function(){bkAutoCheck();setInterval(bkAutoCheck,60000)},6000);
function bkRestore(inp){var f=inp.files&&inp.files[0];inp.value='';if(!f)return;var r=new FileReader();r.onload=function(){try{var b=JSON.parse(r.result);if(!b||!Array.isArray(b.data))throw new Error('arquivo de backup inválido');
  if(!confirm('RESTAURAR este backup ('+(b.geradoEm||'').slice(0,10)+')?\n\nOs dados atuais deste aparelho serão SUBSTITUÍDOS pelos do arquivo. Se o sistema estiver online, os outros computadores também podem receber esses dados.\n\nFaça um backup atual antes. Continuar?'))return;
  var s=function(k,v){if(v!=null)localStorage.setItem(k,JSON.stringify(v))};s(KEY,b.data);s(CADKEY,b.cadastros);s(KEY+'_meta',b.meta);s(PROD_KEY,b.producao);s(REU_LS,b.reunioes);s(KEY+'_retrabalhos',b.retrabalhos);s('controle_refugos_2026_devolucoes_v1',b.devolucoes);s('controle_refugos_2026_insumos_qtd_v1',b.insQtd);s('controle_refugos_2026_insumos_preco_v1',b.insPreco);s('controle_refugos_2026_metas_finas_v1',b.metasFinas);s('controle_refugos_2026_relfund_v1',b.relFund);s('controle_refugos_2026_pedidos_v1',b.pedidos);s('controle_refugos_2026_progr_v1',b.programacao);s('controle_refugos_2026_devolucoes_v1_del',b.devolucoesExcl);s(typeof PRODDEL_KEY!=='undefined'?PRODDEL_KEY:'controle_refugos_2026_producao_del_v1',b.producaoExcl);s(typeof BOLIMP_KEY!=='undefined'?BOLIMP_KEY:'controle_refugos_2026_boletim_import_v1',b.boletim);audLog('Backup','Restaurou','Backup de '+(b.geradoEm||'').slice(0,10),'');alert('Backup restaurado. O sistema será recarregado.');location.reload()}catch(e){alert('Não foi possível ler o backup: '+(e&&e.message||e))}};r.readAsText(f)}

/* ---------- telas ---------- */
var AU_COR={Criou:'#16a34a',Editou:'#2563eb',Excluiu:'#dc2626',Restaurou:'#7c3aed'};
function auBd(a){return '<span class="rt-bd" style="background:'+(AU_COR[a]||'#64748b')+'">'+esc(a)+'</span>'}
function audTab(k){document.querySelectorAll('#auditoria .rt-tab').forEach(function(b){b.classList.toggle('on',b.dataset.au===k)});[['hist','auHist'],['lix','auLix'],['bk','auBk']].forEach(function(p){var e=document.getElementById(p[1]);if(e)e.style.display=p[0]===k?'':'none'});if(k==='hist')audRender();if(k==='lix')lixRender();if(k==='bk')bkRender()}
window.audInit=function(){audRender();var e=document.getElementById('auUser');if(e)e.textContent=audUser(false)};
function audRender(){var q=anaNorm((document.getElementById('auQ')||{}).value||''),tp=(document.getElementById('auTipo')||{}).value||'',a=audLoad().filter(function(x){return(!tp||x.tipo===tp)&&(!q||anaNorm([x.quem,x.tipo,x.acao,x.resumo].join(' ')).indexOf(q)>=0)});
  var e=document.getElementById('auUser');if(e)e.textContent=audUser(false);
  document.getElementById('auTbl').innerHTML='<table><thead><tr><th>Data / hora</th><th>Usuário</th><th>Aparelho</th><th>Tipo</th><th>Ação</th><th>Detalhes</th></tr></thead><tbody>'+(a.slice(0,300).map(function(x){return '<tr><td style="white-space:nowrap">'+new Date(x.ts).toLocaleString('pt-BR')+'</td><td>'+esc(x.quem)+'</td><td style="white-space:nowrap;font-size:11px;color:var(--muted)">'+esc(x.disp||'—')+'</td><td>'+esc(x.tipo)+'</td><td>'+auBd(x.acao)+'</td><td>'+esc(x.resumo)+'</td></tr>'}).join('')||'<tr><td colspan="6">Nenhuma alteração registrada ainda.</td></tr>')+'</tbody></table>'}
function audNome(){var a=audUser(false),u=audAskNome(a==='Não identificado'?'':a);if(u){localStorage.setItem(USER_KEY,u);audRender()}}
async function audPull(){if(!(typeof rtOnline==='function'&&rtOnline())){alert('Conecte o sistema online (Dados e backup) para buscar o histórico dos outros computadores.');return}
  try{var s=await firebaseRoot().collection('auditoria').orderBy('ts','desc').limit(500).get(),by={};audLoad().forEach(function(x){by[x.id]=x});s.docs.forEach(function(d){var x=d.data();if(x&&x.id)by[x.id]=x});audStore(Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return b.ts-a.ts}));audRender()}catch(e){alert('Não foi possível buscar: '+(e&&e.message||e))}}
async function lixUnlock(){var v=(document.getElementById('lixPw')||{}).value||'',m=document.getElementById('lixMsg');if(!(window.crypto&&crypto.subtle)){m.textContent='Abra o sistema por HTTPS.';return}
  if((await audSha('indi-lixeira|'+v))===LIX_HASH){sessionStorage.setItem(LIX_SESSION,'1');lixRender()}else{m.textContent='Senha incorreta.';document.getElementById('lixPw').value=''}}
function lixLock(){sessionStorage.removeItem(LIX_SESSION);lixRender()}
function lixRender(){var ok=sessionStorage.getItem(LIX_SESSION)==='1';document.getElementById('lixLock').style.display=ok?'none':'';document.getElementById('lixBox').style.display=ok?'':'none';if(!ok)return;
  var a=trLoad();document.getElementById('lixTbl').innerHTML='<table><thead><tr><th>Excluído em</th><th>Por</th><th>Tipo</th><th>Item</th><th></th></tr></thead><tbody>'+(a.map(function(x){return '<tr><td style="white-space:nowrap">'+new Date(x.ts).toLocaleString('pt-BR')+'</td><td>'+esc(x.quem)+'</td><td>'+esc(x.tipo)+'</td><td>'+esc(x.resumo)+'</td><td class="rt-act"><button onclick="trRestore(\''+x.id+'\')">♻ Restaurar</button><button onclick="trDelForever(\''+x.id+'\')">🗑 Apagar</button></td></tr>'}).join('')||'<tr><td colspan="5">A lixeira está vazia.</td></tr>')+'</tbody></table>'}
function bkRender(){var l=Number(localStorage.getItem(BK_KEY)||0),e=document.getElementById('bkInfo');if(!e)return;var d=l?Math.floor((Date.now()-l)/864e5):null;
  e.innerHTML=l?'Último backup: <b>'+new Date(l).toLocaleString('pt-BR')+'</b> ('+(d===0?'hoje':'há '+d+' dia(s)')+').':'<b>Nenhum backup feito neste aparelho ainda.</b>';var c=document.getElementById('bkAuto');if(c)c.checked=localStorage.getItem(BK_AUTO)!=='0'}
function bkToggle(c){localStorage.setItem(BK_AUTO,c.checked?'1':'0')}
