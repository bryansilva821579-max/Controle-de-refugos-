window.__V=window.__V||{};window.__V.relatorios='v244';
/* ==================================================================
   RELATÓRIOS MENSAIS — Retrabalhos e Devoluções
   Mesmo formato do relatório mensal de refugos: gráficos com análise
   automática embaixo de cada um, textos editáveis, PDF e Excel.
   Só LÊ os dados dos módulos; os textos editados ficam por mês.
   Depende de gestao.js (gráficos, xlsx) — carregar depois dele.
   ================================================================== */
(function(){
const $=id=>document.getElementById(id);
const G=()=>window.__gestao||{};
const N=v=>{const x=Number(v);return Number.isFinite(x)?x:0};
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const pc=v=>fmt(v)+'%';
const hm=m=>Math.floor(m/60)+'h '+('0'+Math.round(m%60)).slice(-2)+'min';
const okCusto=()=>{try{return costAccessAllowed()}catch(e){return false}};
const RS=v=>'R$ '+fmt(v);
const mesesDe=k=>[5,4,3,2,1,0].map(i=>G().addM(k,-i));
const isoMes=d=>String(d||'').slice(0,7);

/* ---------- utilidades de texto ---------- */
function rank(rows,key,val,lim){
  const m=new Map();
  rows.forEach(r=>{const k=String(key(r)||'').trim()||'Não informado';m.set(k,(m.get(k)||0)+val(r))});
  return [...m].map(([nome,v])=>({nome,v})).filter(e=>e.v>0).sort((a,b)=>b.v-a.v).slice(0,lim||999);
}
function txtRank(mes,L,total,unid,rotulo,fm){
  fm=fm||fmt;
  if(!total||!L.length)return '<p>Sem '+rotulo+' registrado em '+mes+'.</p>';
  const t=L[0];
  let s='<p>Em '+mes+', <b>'+esc(t.nome)+'</b> lidera '+rotulo+' com '+fm(t.v)+' '+unid+' ('+pc(t.v/total*100)+' do total de '+fm(total)+' '+unid+').';
  if(L.length>=3)s+=' Os 3 primeiros somam '+pc(sum(L.slice(0,3),e=>e.v)/total*100)+'.';
  s+='</p>';
  if(L.length>1)s+='<ul>'+L.slice(1,5).map(e=>'<li>'+esc(e.nome)+': '+fm(e.v)+' '+unid+' ('+pc(e.v/total*100)+')</li>').join('')+'</ul>';
  return s;
}
function varTxt(cur,prev,mesP,unid){
  if(!(prev>0))return '';
  const v=(cur-prev)/prev*100;
  return ' Em relação a '+mesP+' ('+fmt(prev)+' '+unid+') houve '+(v<0?'redução':'aumento')+' de '+pc(Math.abs(v))+'.';
}
const barras=(L,f)=>L.length?G().imgBar(L.map(e=>e.nome.length>34?e.nome.slice(0,33)+'…':e.nome),L.map(e=>e.v),{f:f||(v=>String(Math.round(v)))}):null;
function tabela(cab,linhas){
  return '<table class="tb"><thead><tr>'+cab.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+
    (linhas.map(l=>'<tr>'+l.map((c,i)=>'<td'+(i>0&&typeof c==='number'?' class="n"':'')+'>'+(typeof c==='number'?fmt(c):esc(c))+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="'+cab.length+'">Sem dados.</td></tr>')+'</tbody></table>';
}

/* ---------- RETRABALHOS ---------- */
function rtDados(){return (typeof rtLoad==='function'?rtLoad():[]).filter(r=>r.dt)}
function rtSecoes(k){
  const A=rtDados(),rows=A.filter(r=>isoMes(r.dt)===k),pk=G().addM(k,-1),prev=A.filter(r=>isoMes(r.dt)===pk),mes=G().mesExt(k),mesP=G().mesExt(pk);
  const q=r=>N(r.qtd),tq=sum(rows,q),pq=sum(prev,q);
  const ok=sum(rows,r=>N(r.qOk)),rf=sum(rows,r=>N(r.qRef));
  const dp=rows.filter(r=>rtMpp(r)!=null),dMin=sum(dp,r=>rtDur(r)),dPc=sum(dp,r=>rtPecasTrab(r));
  const abertas=rows.filter(r=>r.st!==RT_ST[2]),atras=abertas.filter(r=>rtAge(r)>3);
  const secs=[];
  /* 1 evolução + resumo */
  const ms=mesesDe(k),ev=ms.map(m=>({nome:G().lblM(m),v:sum(A.filter(r=>isoMes(r.dt)===m),q)}));
  let t1='<p>Em '+mes+' foram emitidas <b>'+fmt(rows.length)+'</b> etiqueta(s) de retrabalho, somando <b>'+fmt(tq)+'</b> peças ('+fmt(sum(rows,r=>rtKg(r)))+' kg, peso '+({bruto:'bruto fracionado',liquido:'líquido Fund. / bruto Usin.',usinado:'usinado'})[rtPT()]+').'+varTxt(tq,pq,mesP,'peças');
  if(ok+rf>0)t1+=' Das peças com resultado informado, <b>'+pc(ok/(ok+rf)*100)+'</b> foram recuperadas ('+fmt(ok)+') e '+pc(rf/(ok+rf)*100)+' foram refugadas no retrabalho ('+fmt(rf)+').';
  if(dp.length)t1+=' O tempo médio de retrabalho foi de <b>'+fmt(dMin/dPc)+' min por peça</b> ('+dp.length+' etiqueta(s) com horário, '+hm(dMin)+' no total).';
  if(abertas.length)t1+=' '+abertas.length+' etiqueta(s) seguem abertas'+(atras.length?', sendo '+atras.length+' com mais de 3 dias':'')+'.';
  t1+='</p>';
  secs.push({t:'Peças em retrabalho — últimos 6 meses.',img:barras(ev),txt:rows.length?t1:'<p>Nenhum retrabalho emitido em '+mes+'.</p>'});
  /* 2-6 rankings */
  const rk=(titulo,key,rotulo,lim)=>{const L=rank(rows,key,q,lim||12);secs.push({t:titulo,img:barras(L),txt:txtRank(mes,L,tq,'peças',rotulo)})};
  rk('Total de peças em retrabalho por motivo.',r=>(r.mot||'').slice(0,70),'o retrabalho por motivo',15);
  rk('Total de peças em retrabalho por cliente.',r=>r.cli,'o retrabalho por cliente');
  rk('Total de peças em retrabalho por item.',r=>(r.cod?r.cod+' - ':'')+(r.prod||''),'o retrabalho por item',15);
  rk('Total de peças em retrabalho por setor / máquina.',r=>r.setor?setorTxt(r.setor):'Não informado','o retrabalho por setor / máquina',15);
  rk('Total de peças em retrabalho por tipo de máquina.',r=>r.setor?(setorTipo(r.setor)||r.setor):'Não informado','o retrabalho por tipo de máquina');
  /* 7-9 tempo */
  const tempoPor=(key)=>{const m=new Map();dp.forEach(r=>{const k2=String(key(r)||'').trim()||'Não informado',e=m.get(k2)||{min:0,pc:0,n:0};e.min+=rtDur(r);e.pc+=rtPecasTrab(r);e.n++;m.set(k2,e)});return [...m].map(([nome,e])=>({nome,min:e.min,pc:e.pc,n:e.n,mpp:e.min/e.pc}))};
  const bySet=tempoPor(r=>r.setor?setorTxt(r.setor):'Não informado');
  const Ltot=bySet.map(e=>({nome:e.nome,v:e.min/60})).sort((a,b)=>b.v-a.v).slice(0,12);
  let t7='';
  if(!Ltot.length)t7='<p>Nenhuma etiqueta com hora inicial e final preenchida em '+mes+'.</p>';
  else t7='<p>O setor/máquina que mais consumiu tempo de retrabalho foi <b>'+esc(Ltot[0].nome)+'</b>, com <b>'+fmt(Ltot[0].v)+' h</b> ('+pc(Ltot[0].v/sum(Ltot,e=>e.v)*100)+' das horas registradas). No total foram '+hm(dMin)+' em '+dp.length+' etiqueta(s) com horário.</p>';
  secs.push({t:'Tempo total de retrabalho por setor / máquina (horas).',img:Ltot.length?barras(Ltot,v=>String(Math.round(v*10)/10).replace('.',',')):null,txt:t7});
  const Lmpp=bySet.map(e=>({nome:e.nome,v:e.mpp})).sort((a,b)=>b.v-a.v).slice(0,12);
  secs.push({t:'Tempo de retrabalho por peça em cada setor / máquina (min/peça).',img:Lmpp.length?barras(Lmpp,v=>String(Math.round(v*10)/10).replace('.',',')):null,
    txt:Lmpp.length?'<p>O retrabalho mais lento por peça foi em <b>'+esc(Lmpp[0].nome)+'</b> ('+fmt(Lmpp[0].v)+' min/peça)'+(Lmpp.length>1?' e o mais rápido em '+esc(Lmpp[Lmpp.length-1].nome)+' ('+fmt(Lmpp[Lmpp.length-1].v)+' min/peça)':'')+'. Média geral: '+fmt(dMin/dPc)+' min/peça.</p>':'<p>Sem etiquetas com horário preenchido.</p>'});
  const byIt=tempoPor(r=>(r.cod?r.cod+' - ':'')+(r.prod||'')).sort((a,b)=>b.min-a.min).slice(0,10);
  secs.push({t:'Tempo de retrabalho por item (maiores consumos).',img:byIt.length?barras(byIt.map(e=>({nome:e.nome,v:e.min/60})),v=>String(Math.round(v*10)/10).replace('.',',')):null,
    pre:byIt.length?tabela(['Item','Etiquetas','Peças','Tempo total','Min/peça'],byIt.map(e=>[e.nome,e.n,e.pc,hm(e.min),Math.round(e.mpp*10)/10])):'',
    txt:byIt.length?'<p>O item que mais consumiu tempo de retrabalho foi <b>'+esc(byIt[0].nome)+'</b> ('+hm(byIt[0].min)+', '+fmt(byIt[0].mpp)+' min por peça).</p>':'<p>Sem dados de tempo por item.</p>'});
  /* 10 resultado */
  const sem=Math.max(0,tq-ok-rf),Lr=[{nome:'Recuperadas (OK)',v:ok},{nome:'Refugadas no retrabalho',v:rf},{nome:'Sem resultado informado',v:sem}];
  secs.push({t:'Resultado do retrabalho (peças).',img:tq?barras(Lr):null,txt:tq?'<p>De '+fmt(tq)+' peças em retrabalho, '+fmt(ok)+' foram recuperadas ('+pc(ok/tq*100)+'), '+fmt(rf)+' viraram refugo ('+pc(rf/tq*100)+') e '+fmt(sem)+' ainda não têm resultado informado.</p>':'<p>Sem retrabalho no mês.</p>'});
  /* 11 retrabalho x refugo */
  let rfg=0;try{const y=+k.slice(0,4),m=+k.slice(5,7);(Array.isArray(data)?data:[]).forEach(r=>{if(recordYear(r)===y&&recordMonth(r)===m)rfg+=qty(r)||0})}catch(e){}
  secs.push({t:'Retrabalho × refugo (peças no mês).',img:(tq+rfg)?barras([{nome:'Retrabalho',v:tq},{nome:'Refugo',v:rfg}]):null,
    txt:(tq+rfg)?'<p>Entre as peças com problema em '+mes+', <b>'+pc(tq/(tq+rfg)*100)+'</b> foram para retrabalho ('+fmt(tq)+') e <b>'+pc(rfg/(tq+rfg)*100)+'</b> viraram refugo ('+fmt(rfg)+').</p>':'<p>Sem peças com problema registradas no mês.</p>'});
  /* 12 abertas */
  const ab=abertas.slice().sort((a,b)=>rtAge(b)-rtAge(a)).slice(0,12);
  secs.push({t:'Etiquetas abertas e atrasadas.',pre:ab.length?tabela(['Item','Cliente','Setor / máquina','Qtd.','Status','Idade (dias)'],ab.map(r=>[(r.cod?r.cod+' - ':'')+(r.prod||''),r.cli||'',r.setor?setorTxt(r.setor):'—',N(r.qtd),r.st,rtAge(r)])):'',
    txt:abertas.length?'<p>'+abertas.length+' etiqueta(s) emitida(s) em '+mes+' ainda não foram concluídas'+(atras.length?'; '+atras.length+' estão há mais de 3 dias em aberto e merecem atenção':'')+'.</p>':'<p>Todas as etiquetas emitidas em '+mes+' foram concluídas.</p>'});
  return secs;
}
function rtSheets(k){
  const A=rtDados(),rows=A.filter(r=>isoMes(r.dt)===k),q=r=>N(r.qtd);
  const mpp=r=>rtMpp(r)==null?'':Math.round(rtMpp(r)*100)/100;
  const ag=(key)=>[['Item','Peças','Etiquetas'],...rank(rows,key,q).map(e=>[e.nome,e.v,rows.filter(r=>(String(key(r)||'').trim()||'Não informado')===e.nome).length])];
  return [
    {name:'Resumo',rows:[['Indicador','Valor'],['Mês',k],['Etiquetas',rows.length],['Peças em retrabalho',sum(rows,q)],['Peso bruto fracionado (kg)',Math.round(sum(rows,r=>rtKg(r,'bruto'))*100)/100],['Peso líquido (kg)',Math.round(sum(rows,r=>rtKg(r,'liquido'))*100)/100],['Peso usinado (kg)',Math.round(sum(rows,r=>rtKg(r,'usinado'))*100)/100],['Peças OK',sum(rows,r=>N(r.qOk))],['Peças refugadas no retrabalho',sum(rows,r=>N(r.qRef))],['Tempo total com horário (min)',sum(rows.filter(r=>rtDur(r)!=null),r=>rtDur(r))],['Etiquetas abertas',rows.filter(r=>r.st!==RT_ST[2]).length]]},
    {name:'Etiquetas',rows:[['Emissão','Cód. sistema','Cliente','Produto','OF','Qtd','Material','Setor','Tipo de máquina','Local/máquina','Motivo','Status','Início','Fim','Duração (min)','Min/peça','Peças OK','Peças refugadas','Kg bruto fracionado','Kg líquido','Kg usinado'],...rows.map(r=>[r.dt,r.cod||'',r.cli||'',r.prod||'',r.of||'',q(r),rtMatOf(r),r.setor||'',r.setor?(setorTipo(r.setor)||''):'',rtLocOf(r),r.mot||'',r.st,(r.di||'')+' '+(r.hi||''),(r.df||'')+' '+(r.hf||''),rtDur(r)==null?'':rtDur(r),mpp(r),N(r.qOk),N(r.qRef),rtKg(r,'bruto'),rtKg(r,'liquido'),rtKg(r,'usinado')])]},
    {name:'Por setor',rows:ag(r=>r.setor?setorTxt(r.setor):'Não informado')},
    {name:'Por item',rows:ag(r=>(r.cod?r.cod+' - ':'')+(r.prod||''))},
    {name:'Por motivo',rows:ag(r=>r.mot||'')},
    {name:'Por cliente',rows:ag(r=>r.cli||'')}
  ];
}

/* ---------- DEVOLUÇÕES ---------- */
const np=r=>r.procede==='Não'||r.disp==='Reclamação não procede';
function dvDados(){return (window.devDados?window.devDados():[]).filter(r=>r.data)}
const dvTipo=r=>(window.devTipo?window.devTipo(r):(r.tipo||'Fundição'));
function prodDe(k){try{return prodMonthTotals().get(k.slice(0,4)+'-'+Number(k.slice(5,7)))||0}catch(e){return 0}}
function dvSecoes(k){
  const A=dvDados(),rows=A.filter(r=>isoMes(r.data)===k),pk=G().addM(k,-1),prev=A.filter(r=>isoMes(r.data)===pk),mes=G().mesExt(k),mesP=G().mesExt(pk);
  const q=r=>N(r.qtd),kgv=r=>window.devKg?window.devKg(r):0;
  const proc=rows.filter(r=>!np(r)),procP=prev.filter(r=>!np(r)),nao=rows.filter(np);
  const regs=new Set(rows.map(r=>r.numFq?r.data+'|'+r.numFq+'|'+r.cliente:r.id)).size;
  const secs=[];
  /* 1 evolução por planta */
  const ms=mesesDe(k),lab=ms.map(m=>G().lblM(m));
  const serie=(t,cor)=>({name:t,cor,values:ms.map(m=>sum(A.filter(r=>isoMes(r.data)===m&&!np(r)&&dvTipo(r)===t),q))});
  const st=[serie('Fundição','#ED7D31'),serie('Usinagem','#1f5f99')];
  const tq=sum(proc,q),tkg=sum(proc,kgv),pq=sum(procP,q);
  let t1='<p>Em '+mes+' foram <b>'+fmt(regs)+'</b> registro(s) de devolução com <b>'+fmt(rows.length)+'</b> item(ns). Considerando só as reclamações que procedem: <b>'+fmt(tq)+'</b> peças e <b>'+fmt(tkg)+' kg</b>'+(okCusto()?' (valor estimado '+RS(sum(proc,r=>window.devValor?window.devValor(r):0))+')':'')+'.'+varTxt(tq,pq,mesP,'peças');
  if(nao.length)t1+=' Outras '+fmt(sum(nao,q))+' peças ('+fmt(nao.length)+' item(ns)) foram reclamações que <b>não procedem</b> e ficam fora do peso e dos gráficos abaixo.';
  t1+='</p>';
  secs.push({t:'Peças devolvidas por mês e por planta (só reclamações que procedem).',img:(st[0].values.concat(st[1].values).some(v=>v>0))?G().imgStack(lab,st):null,txt:rows.length?t1:'<p>Nenhuma devolução registrada em '+mes+'.</p>'});
  /* 2-7 por planta */
  [['Fundição','Metalúrgica'],['Usinagem','Metal']].forEach(([pl,nome])=>{
    const rp=proc.filter(r=>dvTipo(r)===pl),tp=sum(rp,q);
    const rk=(t,key,rot,lim)=>{const L=rank(rp,key,q,lim||12);secs.push({t:t+' '+nome+' ('+pl+').',img:barras(L),txt:txtRank(mes,L,tp,'peças',rot)})};
    rk('Peças devolvidas por cliente',r=>r.cliente,'as devoluções de '+pl.toLowerCase()+' por cliente');
    rk('Peças devolvidas por motivo',r=>(r.motivo||'').slice(0,70),'as devoluções de '+pl.toLowerCase()+' por motivo');
    rk('Peças devolvidas por item',r=>(r.codigo?r.codigo+' - ':'')+(r.produto||''),'as devoluções de '+pl.toLowerCase()+' por item',15);
  });
  /* 8 produção x devolução */
  const pF=ms.map(m=>{const pr=prodDe(m),kk=sum(A.filter(r=>isoMes(r.data)===m&&!np(r)&&dvTipo(r)==='Fundição'),kgv);return{m,pr,kk,p:pr?kk/pr*100:0}});
  const cur=pF[pF.length-1],pv=pF[pF.length-2];
  let t8;
  if(!cur.pr)t8='<p>Não há produção da Fundição lançada em '+mes+', então o comparativo com as devoluções não pôde ser calculado.</p>';
  else{t8='<p>Em '+mes+' a Fundição produziu <b>'+fmt(cur.pr)+' kg</b> e as devoluções procedentes somaram <b>'+fmt(cur.kk)+' kg</b>, ou seja, <b>'+pc(cur.p)+'</b> da produção.';if(pv&&pv.pr)t8+=' Em '+mesP+' foi '+pc(pv.p)+' ('+fmt(pv.kk)+' kg sobre '+fmt(pv.pr)+' kg produzidos), '+(cur.p<pv.p?'uma melhora':cur.p>pv.p?'uma piora':'o mesmo nível')+' de '+fmt(Math.abs(cur.p-pv.p))+' ponto(s) percentual(is).';t8+='</p>'}
  secs.push({t:'Produção × devolução da Fundição (% do peso produzido que foi devolvido).',img:pF.some(x=>x.p>0)?G().imgBar(pF.map(x=>G().lblM(x.m)),pF.map(x=>Math.round(x.p*100)/100),{f:v=>String(Math.round(v*100)/100).replace('.',',')+'%',leg:'% devolvido (Fundição)'}):null,
    pre:tabela(['Mês','Produção (kg)','Devolvido (kg)','% devolvido'],pF.map(x=>[G().lblM(x.m),x.pr,x.kk,x.pr?fmt(x.p)+'%':'—'])),txt:t8});
  /* 9 não procede */
  const Ln=rank(nao,r=>r.cliente,q,12),tn=sum(nao,q),tAll=sum(rows,q);
  const porCli=new Map();rows.forEach(r=>{const c=r.cliente||'Não informado',e=porCli.get(c)||{n:0,np:0};e.n++;if(np(r))e.np++;porCli.set(c,e)});
  secs.push({t:'Reclamações que não procedem — peças por cliente.',img:barras(Ln),
    pre:nao.length?tabela(['Cliente','Reclamações','Não procede','% improcedente'],[...porCli].filter(([c,e])=>e.np>0).sort((a,b)=>b[1].np-a[1].np).slice(0,10).map(([c,e])=>[c,e.n,e.np,Math.round(e.np/e.n*100)+'%'])):'',
    txt:nao.length?'<p>'+fmt(nao.length)+' item(ns) ('+fmt(tn)+' peças, '+pc(tAll?tn/tAll*100:0)+' das peças devolvidas no mês) foram classificados como <b>não procede</b>. O cliente com mais reclamações improcedentes foi <b>'+esc(Ln[0].nome)+'</b> ('+fmt(Ln[0].v)+' peças).</p>':'<p>Nenhuma reclamação classificada como "não procede" em '+mes+'.</p>'});
  /* 10 destino */
  const Ld=rank(rows,r=>r.disp||'Sem destino',q,10);
  secs.push({t:'Destino / disposição das peças devolvidas.',img:barras(Ld),txt:txtRank(mes,Ld,tAll,'peças','o destino das devoluções')});
  /* 11 aguardando */
  const hoje=new Date();hoje.setHours(0,0,0,0);
  const aguard=A.filter(r=>(r.disp||'Aguardando análise')==='Aguardando análise'&&!np(r)).map(r=>({r,d:Math.max(0,Math.round((hoje-new Date(r.data+'T00:00:00'))/864e5))})).sort((a,b)=>b.d-a.d);
  secs.push({t:'Devoluções aguardando análise / destino (todas as datas).',pre:aguard.length?tabela(['Data','Cliente','Item','Qtd.','Planta','Dias em aberto'],aguard.slice(0,12).map(o=>[o.r.data.split('-').reverse().join('/'),o.r.cliente||'',(o.r.codigo?o.r.codigo+' - ':'')+(o.r.produto||''),N(o.r.qtd),dvTipo(o.r),o.d])):'',
    txt:aguard.length?'<p>Há <b>'+aguard.length+'</b> item(ns) de devolução sem destino definido; o mais antigo está há <b>'+aguard[0].d+' dias</b> em aberto.</p>':'<p>Nenhuma devolução aguardando análise.</p>'});
  /* 12 valor */
  if(okCusto()){
    const Lv=['Fundição','Usinagem'].map(pl=>({nome:pl,v:sum(proc.filter(r=>dvTipo(r)===pl),r=>window.devValor?window.devValor(r):0)})).filter(e=>e.v>0),tv=sum(Lv,e=>e.v);
    secs.push({t:'Valor estimado das devoluções por planta (R$).',img:Lv.length?barras(Lv,v=>String(Math.round(v))):null,txt:tv?'<p>O valor estimado das devoluções procedentes de '+mes+' é de <b>'+RS(tv)+'</b>. '+Lv.map(e=>esc(e.nome)+': '+RS(e.v)+' ('+pc(e.v/tv*100)+')').join('; ')+'.</p>':'<p>Sem valor de devolução no mês.</p>'});
  }
  return secs;
}
function dvSheets(k){
  const A=dvDados(),rows=A.filter(r=>isoMes(r.data)===k),q=r=>N(r.qtd),kgv=r=>window.devKg?window.devKg(r):0,proc=rows.filter(r=>!np(r));
  const ag=(base,key)=>[['Item','Peças','Kg (procedentes)'],...rank(base,key,q).map(e=>[e.nome,e.v,sum(base.filter(r=>(String(key(r)||'').trim()||'Não informado')===e.nome),kgv)])];
  return [
    {name:'Resumo',rows:[['Indicador','Valor'],['Mês',k],['Itens',rows.length],['Peças (todas)',sum(rows,q)],['Peças procedentes',sum(proc,q)],['Kg procedentes',sum(proc,kgv)],['Peças não procede',sum(rows.filter(np),q)],['Produção Fundição (kg)',prodDe(k)]]},
    {name:'Itens do mês',rows:[['Data','Planta','FQ','Cliente','Código','Produto','OF','Qtd','Peso unit. (kg)','Kg (procedente)','Motivo','Procede','Destino','NF'],...rows.map(r=>[r.data,dvTipo(r),r.numFq||'',r.cliente||'',r.codigo||'',r.produto||'',r.of||'',q(r),N(r.pesoUn),kgv(r),r.motivo||'',r.procede||'',r.disp||'',r.nf||''])]},
    {name:'Por cliente',rows:ag(proc,r=>r.cliente)},
    {name:'Por motivo',rows:ag(proc,r=>r.motivo)},
    {name:'Por item',rows:ag(proc,r=>(r.codigo?r.codigo+' - ':'')+(r.produto||''))},
    {name:'Não procede',rows:ag(rows.filter(np),r=>r.cliente)}
  ];
}

/* ---------- motor comum (HTML, edição, PDF, Excel) ---------- */
const CFG={
  rt:{titulo:'Relatório mensal de retrabalhos',sec:rtSecoes,sheets:rtSheets,arq:'relatorio-retrabalhos'},
  dv:{titulo:'Relatório mensal de devoluções',sec:dvSecoes,sheets:dvSheets,arq:'relatorio-devolucoes'}
};

/* ---------- VISÃO GERAL (refugo + retrabalho + devolução) ---------- */
function vgSecoes(k){
  const g=G(),R=g.refAll(),D=g.devAll().filter(r=>!np(r.raw)),RT=rtDados(),mes=g.mesExt(k),pk=g.addM(k,-1),mesP=g.mesExt(pk);
  const mm=g.metricasMes(k,R,D),mp=g.metricasMes(pk,R,D);
  const rtK=m=>RT.filter(r=>isoMes(r.dt)===m),dvK=m=>D.filter(r=>r.k===m),rfK=m=>R.filter(r=>r.k===m);
  const rtq=sum(rtK(k),r=>N(r.qtd)),rtqP=sum(rtK(pk),r=>N(r.qtd));
  const dp=rtK(k).filter(r=>rtMpp(r)!=null),mpp=dp.length?sum(dp,r=>rtDur(r))/sum(dp,r=>rtPecasTrab(r)):null;
  const dKg=sum(dvK(k),r=>r.kg),dKgP=sum(dvK(pk),r=>r.kg);
  const prod=mm.prod,devF=sum(dvK(k).filter(r=>r.tipo==='Fundição'),r=>r.kg),pDev=prod?devF/prod*100:null,pRef=mm.perc;
  const custo=okCusto(),rsTot=mm.rs+sum(dvK(k),r=>r.rs);
  const secs=[],ms=mesesDe(k),lab=ms.map(m=>g.lblM(m));
  const metaP=(typeof meta!=='undefined'&&meta&&meta.perc>0)?meta.perc:0;
  /* 1 resumo */
  const kp=[['Refugo (kg)',mm.kg,mp.kg],['Refugo Fundição (% da produção)',pRef==null?null:pRef,mp.perc],['Retrabalho (peças)',rtq,rtqP],['Devoluções procedentes (kg)',dKg,dKgP]];
  const tb=tabela(['Indicador',mes,mesP,'Variação'],kp.map(([n,a,b])=>[n,a==null?'—':fmt(a),b==null?'—':fmt(b),(a==null||!(b>0))?'—':(a>=b?'+':'−')+fmt(Math.abs((a-b)/b*100))+'%']));
  let t1='<p>Em '+mes+' a fábrica refugou <b>'+fmt(mm.kg)+' kg</b>'+(pRef!=null?' (<b>'+pc(pRef)+'</b> da produção da Fundição'+(metaP?', meta de '+pc(metaP)+' — '+(pRef>metaP?'<b>acima</b> da meta':'dentro da meta'):'')+')':'')+', teve <b>'+fmt(rtq)+' peças</b> em retrabalho'+(mpp!=null?' (média de '+fmt(mpp)+' min por peça)':'')+' e recebeu <b>'+fmt(dKg)+' kg</b> de devoluções procedentes'+(pDev!=null?' ('+pc(pDev)+' da produção da Fundição)':'')+'.';
  if(custo&&rsTot>0)t1+=' O custo estimado da não qualidade (refugo + devoluções) foi de <b>'+RS(rsTot)+'</b>.';
  t1+='</p>';
  secs.push({t:'Resumo executivo do mês.',pre:tb,txt:t1});
  /* 2 pontos de atenção */
  const at=[],last3=[2,1,0].map(i=>g.metricasMes(g.addM(k,-i),R,D));
  if(metaP&&pRef!=null&&pRef>metaP)at.push('O refugo da Fundição ('+pc(pRef)+') está acima da meta de '+pc(metaP)+'.');
  if(last3.every(x=>x.perc!=null)&&last3[0].perc<last3[1].perc&&last3[1].perc<last3[2].perc)at.push('O % de refugo da Fundição subiu nos últimos 3 meses seguidos ('+last3.map(x=>pc(x.perc)).join(' → ')+').');
  if(mp.kg>0&&mm.kg>mp.kg*1.2)at.push('O refugo em kg subiu '+pc((mm.kg-mp.kg)/mp.kg*100)+' em relação a '+mesP+'.');
  if(dKgP>0&&dKg>dKgP*1.2)at.push('As devoluções procedentes subiram '+pc((dKg-dKgP)/dKgP*100)+' em kg em relação a '+mesP+'.');
  const ab=RT.filter(r=>r.st!==RT_ST[2]&&rtAge(r)>3);if(ab.length)at.push(ab.length+' etiqueta(s) de retrabalho abertas há mais de 3 dias.');
  const hoje=new Date();hoje.setHours(0,0,0,0);
  const pend=D.filter(r=>(r.disp||'Aguardando análise')==='Aguardando análise'&&r.data&&(hoje-new Date(r.data+'T00:00:00'))/864e5>15);
  if(pend.length)at.push(pend.length+' item(ns) de devolução aguardando destino há mais de 15 dias.');
  const todas=g.devAll().filter(r=>r.k===k),npt=todas.filter(r=>np(r.raw));if(todas.length>=5&&npt.length/todas.length>0.3)at.push('Mais de 30% das reclamações do mês ('+npt.length+' de '+todas.length+') foram classificadas como não procede.');
  const sc=rfK(k).filter(r=>!r.causa||r.causa==='Outros'||r.causa==='Sem causa');const tkR=sum(rfK(k),r=>r.kg);if(tkR>0&&sum(sc,r=>r.kg)/tkR>0.3)at.push(pc(sum(sc,r=>r.kg)/tkR*100)+' do refugo (kg) está sem causa definida ou em "Outros" — classifique os motivos por causa para melhorar a análise.');
  secs.push({t:'Pontos de atenção.',txt:at.length?'<ul>'+at.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p>Nenhum ponto crítico identificado automaticamente em '+mes+'.</p>'});
  /* 3 perda % produção */
  const ser=[{name:'Refugo Fundição (%)',cor:'#ED7D31',values:ms.map(m=>{const x=g.metricasMes(m,R,D);return x.perc==null?0:Math.round(x.perc*100)/100})},{name:'Devolução Fundição (%)',cor:'#1f5f99',values:ms.map(m=>{const pr=prodDe(m);return pr?Math.round(sum(dvK(m).filter(r=>r.tipo==='Fundição'),r=>r.kg)/pr*10000)/100:0})}];
  const tot=ser[0].values[5]+ser[1].values[5],totP=ser[0].values[4]+ser[1].values[4];
  secs.push({t:'Perda da Fundição como % da produção (refugo + devolução).',img:ser.some(x=>x.values.some(v=>v>0))?g.imgStack(lab,ser):null,
    txt:prod?'<p>Em '+mes+', refugo e devolução juntos representaram <b>'+pc(tot)+'</b> da produção da Fundição'+(totP>0?' (em '+mesP+' foram '+pc(totP)+', '+(tot<totP?'uma melhora':'uma piora')+' de '+fmt(Math.abs(tot-totP))+' p.p.)':'')+'. Refugo: '+pc(ser[0].values[5])+'; devolução: '+pc(ser[1].values[5])+'.</p>':'<p>Sem produção da Fundição lançada em '+mes+'.</p>'});
  /* 4-6 tendências */
  const tend=(t,vals,f,unid,txtF)=>{const a=vals[5],b=vals[4],med=sum(vals.slice(0,5),x=>x)/5;secs.push({t,img:vals.some(v=>v>0)?g.imgBar(lab,vals,{f}):null,txt:'<p>'+txtF+' Em '+mes+': <b>'+fmt(a)+' '+unid+'</b>'+(b>0?' ('+(a>=b?'+':'−')+pc(Math.abs((a-b)/b*100))+' vs '+mesP+')':'')+(med>0?'; média dos 5 meses anteriores: '+fmt(med)+' '+unid+'.':'.')+'</p>'})};
  tend('Refugo total por mês (kg).',ms.map(m=>Math.round(sum(rfK(m),r=>r.kg))),v=>String(Math.round(v)),'kg','Evolução do peso refugado.');
  tend('Retrabalho por mês (peças).',ms.map(m=>sum(rtK(m),r=>N(r.qtd))),v=>String(Math.round(v)),'peças','Evolução das peças em retrabalho.');
  tend('Devoluções procedentes por mês (kg).',ms.map(m=>Math.round(sum(dvK(m),r=>r.kg))),v=>String(Math.round(v)),'kg','Evolução do peso devolvido (só reclamações que procedem).');
  /* 7 causas */
  const Lc=rank(rfK(k),r=>r.causa||'Sem causa',r=>r.kg,10).map(e=>({nome:e.nome,v:Math.round(e.v)}));
  secs.push({t:'Refugo por causa do motivo (kg).',img:barras(Lc),txt:txtRank(mes,Lc,sum(Lc,e=>e.v),'kg','o refugo por causa')});
  /* 8 clientes críticos */
  const cl=new Map(),ac=(c,f,v)=>{const key=String(c||'').trim()||'Não informado',e=cl.get(key)||{rk:0,dk:0,rq:0};e[f]+=v;cl.set(key,e)};
  rfK(k).forEach(r=>ac(r.cli,'rk',r.kg));dvK(k).forEach(r=>ac(r.cli,'dk',r.kg));rtK(k).forEach(r=>ac(r.cli,'rq',N(r.qtd)));
  const Lcl=[...cl].map(([n,e])=>({nome:n,...e,v:e.rk+e.dk})).sort((a,b)=>b.v-a.v).slice(0,10);
  secs.push({t:'Clientes com maior impacto (refugo + devolução, kg).',img:barras(Lcl.map(e=>({nome:e.nome,v:Math.round(e.v)}))),pre:Lcl.length?tabela(['Cliente','Refugo (kg)','Devolução (kg)','Retrabalho (peças)'],Lcl.map(e=>[e.nome,Math.round(e.rk),Math.round(e.dk),e.rq])):'',
    txt:Lcl.length?'<p>O cliente com maior impacto em '+mes+' foi <b>'+esc(Lcl[0].nome)+'</b>: '+fmt(Lcl[0].rk)+' kg de refugo, '+fmt(Lcl[0].dk)+' kg devolvidos e '+fmt(Lcl[0].rq)+' peças em retrabalho.</p>':'<p>Sem dados no mês.</p>'});
  /* 9 itens recorrentes (3 meses) */
  const w=[0,1,2].map(i=>g.addM(k,-i)),it=new Map(),ai=(cod,nome,f,v)=>{cod=String(cod||'').trim();if(!cod)return;const e=it.get(cod)||{nome:nome||cod,rf:0,rt:0,dv:0};if(nome&&e.nome===cod)e.nome=nome;e[f]+=v;it.set(cod,e)};
  R.filter(r=>w.includes(r.k)).forEach(r=>ai(r.cod,r.pec,'rf',r.qtd));RT.filter(r=>w.includes(isoMes(r.dt))).forEach(r=>ai(r.cod,r.prod,'rt',N(r.qtd)));D.filter(r=>w.includes(r.k)).forEach(r=>ai(r.cod,r.pec,'dv',r.qtd));
  const rec=[...it].map(([c,e])=>({c,...e,n:(e.rf>0)+(e.rt>0)+(e.dv>0),t:e.rf+e.rt+e.dv})).filter(e=>e.n>=2).sort((a,b)=>b.n-a.n||b.t-a.t).slice(0,12);
  secs.push({t:'Itens recorrentes: com problema em mais de uma frente (últimos 3 meses).',pre:rec.length?tabela(['Item','Refugo (pç)','Retrabalho (pç)','Devolução (pç)','Frentes'],rec.map(e=>[e.c+' - '+e.nome,e.rf,e.rt,e.dv,e.n])):'',
    txt:rec.length?'<p><b>'+rec.length+'</b> item(ns) aparecem em duas ou mais frentes (refugo, retrabalho, devolução) nos últimos 3 meses. O mais crítico é <b>'+esc(rec[0].c+' - '+rec[0].nome)+'</b>, presente em '+rec[0].n+' frente(s). Itens que escapam do refugo e voltam como retrabalho ou devolução merecem análise de causa raiz.</p>':'<p>Nenhum item com problema em mais de uma frente nos últimos 3 meses.</p>'});
  /* 10 custo */
  if(custo){
    const cs=ms.map(m=>Math.round(g.metricasMes(m,R,D).rs)),cd=ms.map(m=>Math.round(sum(dvK(m),r=>r.rs)));
    secs.push({t:'Custo estimado da não qualidade por mês (R$).',img:(cs.concat(cd)).some(v=>v>0)?g.imgStack(lab,[{name:'Refugo',cor:'#ED7D31',values:cs},{name:'Devolução',cor:'#1f5f99',values:cd}]):null,
      txt:'<p>Em '+mes+': refugo '+RS(cs[5])+' + devoluções '+RS(cd[5])+' = <b>'+RS(cs[5]+cd[5])+'</b>'+((cs[4]+cd[4])>0?' ('+(cs[5]+cd[5]>=cs[4]+cd[4]?'+':'−')+pc(Math.abs((cs[5]+cd[5]-cs[4]-cd[4])/(cs[4]+cd[4])*100))+' vs '+mesP+')':'')+'. O retrabalho não tem custo em R$ no sistema, então não entra nesta soma.</p>'});
  }
  return secs;
}
function vgSheets(k){
  const g=G(),R=g.refAll(),D=g.devAll().filter(r=>!np(r.raw)),RT=rtDados(),ms=mesesDe(k);
  return [{name:'Evolução',rows:[['Mês','Refugo (kg)','Refugo Fundição %','Retrabalho (peças)','Devolução procedente (kg)'],...ms.map(m=>{const x=g.metricasMes(m,R,D);return[m,Math.round(x.kg*100)/100,x.perc==null?'':Math.round(x.perc*100)/100,sum(RT.filter(r=>isoMes(r.dt)===m),r=>N(r.qtd)),Math.round(sum(D.filter(r=>r.k===m),r=>r.kg)*100)/100]})]}];
}
CFG.vg={titulo:'Visão geral da qualidade',sec:k=>{const s=vgSecoes(k);try{return window.__vgPatch?window.__vgPatch(s,k):s}catch(e){console.error(e);return s}},sheets:vgSheets,arq:'visao-geral-qualidade'};
const EDK=c=>'controle_refugos_2026_reltxt_'+c;
function lerEd(c){try{const o=JSON.parse(localStorage.getItem(EDK(c))||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}}
function gravarEd(c,k,n,html){const o=lerEd(c);o[k]=o[k]||{};if(html===null)delete o[k][n];else o[k][n]=html;try{localStorage.setItem(EDK(c),JSON.stringify(o))}catch(e){}}
function montar(c,k,numTxt,edit){
  const cf=CFG[c],EDS=lerEd(c)[k]||{},out=[];let n=0;
  cf.sec(k).forEach(s=>{
    n++;
    const ed=EDS[n]!==undefined?G().limparHtml(EDS[n]):undefined,body=ed!==undefined?ed:s.txt;
    const barra=edit?'<div class="ed-bar no-print">'+(ed!==undefined?'✎ texto editado por você — <a href="#" data-restore="'+n+'">↺ restaurar texto automático</a>':'✎ clique no texto para editar — a análise acima foi gerada automaticamente')+'</div>':'';
    out.push('<div class="sec"><h2>'+n+'. '+esc(s.t)+'</h2>'+(s.img?'<img src="'+s.img+'" alt="">':'')+(s.pre||'')+'<div class="txt"'+(edit?' contenteditable="true" spellcheck="true" data-sec="'+n+'"':'')+'>'+body+'</div>'+barra+'</div>');
  });
  const logo=(document.querySelector('.sidebar .brand img')||{}).src||'',hoje=new Date().toLocaleDateString('pt-BR');
  const cab='<div class="cab"><div class="cl">'+(logo?'<img src="'+logo+'" alt="logo">':'')+'</div><div class="cm">'+esc(cf.titulo)+': '+G().mesExt(k)+' de '+k.slice(0,4)+'</div><div class="cr"><b>N° '+esc(numTxt||'—')+'</b><span>'+hoje+'</span></div></div>';
  return '<table class="rp"><thead><tr><td>'+cab+'</td></tr></thead><tbody><tr><td>'+out.join('')+'</td></tr></tbody></table>';
}
function mesAtual(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function ui(c){
  const k=$(c+'RelMes').value||mesAtual(),box=$(c+'RelPrev');
  try{box.innerHTML='<style>'+G().REPCSS+'</style>'+montar(c,k,$(c+'RelNum').value,true)}catch(e){console.error(e);box.textContent='Erro ao montar o relatório: '+e.message;return}
  const barra=(t,k2)=>{
    const s=t.closest('.sec'),b=s&&s.querySelector('.ed-bar');if(!b)return;
    const ed=(lerEd(c)[k2]||{})[t.dataset.sec]!==undefined;
    b.innerHTML=ed?'✎ texto editado por você — <a href="#" data-restore="'+t.dataset.sec+'">↺ restaurar texto automático</a>':'✎ clique no texto para editar — a análise acima foi gerada automaticamente';
    const a=b.querySelector('[data-restore]');if(a)a.addEventListener('click',ev=>{ev.preventDefault();if(!confirm('Voltar ao texto automático desta seção? Sua edição será descartada.'))return;gravarEd(c,k2,a.dataset.restore,null);ui(c)});
  };
  box.querySelectorAll('.txt[data-sec]').forEach(t=>{
    t.addEventListener('input',()=>{t._d=1});
    t.addEventListener('blur',()=>{if(!t._d)return;t._d=0;gravarEd(c,k,t.dataset.sec,G().limparHtml(t.innerHTML));barra(t,k)});
  });
  box.querySelectorAll('[data-restore]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();if(!confirm('Voltar ao texto automático desta seção? Sua edição será descartada.'))return;gravarEd(c,k,a.dataset.restore,null);ui(c)}));
}
window.relUiInit=function(c){
  const host=$(c==='rt'?'rtRelatorio':c==='dv'?'dvRelatorio':'gVisao');if(!host)return;
  if(!host.dataset.built){
    host.dataset.built='1';
    host.innerHTML='<style>.rl-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.rl-bar label{font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:6px}.rl-prev{background:#fff;color:#1d2733;border-radius:12px;padding:16px;border:1px solid var(--border);overflow:auto}</style>'+
    '<div class="panel"><div class="rl-bar"><strong>Mês do relatório</strong><input type="month" id="'+c+'RelMes"><label>Nº do relatório <input id="'+c+'RelNum" placeholder="Ex.: 13/26" style="width:90px"></label><button class="btn primary" type="button" onclick="relPdf(\''+c+'\')">📄 Gerar PDF</button><button class="btn secondary" type="button" onclick="relXlsx(\''+c+'\')">📊 Baixar Excel</button></div>'+
    '<div class="hint" style="margin-bottom:10px"><b>Os textos de análise podem ser editados:</b> clique em qualquer texto, ajuste e ele fica salvo para aquele mês e entra no PDF. Os gráficos e números vêm direto dos lançamentos.</div><div class="rl-prev" id="'+c+'RelPrev"></div></div>';
    $(c+'RelMes').value=mesAtual();
    try{const n=localStorage.getItem('controle_refugos_2026_relnum_'+c);if(n)$(c+'RelNum').value=n}catch(e){}
    $(c+'RelMes').addEventListener('change',()=>ui(c));
  }
  ui(c);
};
window.relPdf=function(c){
  const k=$(c+'RelMes').value||mesAtual();
  try{localStorage.setItem('controle_refugos_2026_relnum_'+c,$(c+'RelNum').value)}catch(e){}
  const html=montar(c,k,$(c+'RelNum').value,false);
  const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const d=f.contentWindow.document;d.open();d.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(CFG[c].titulo)+' '+k+'</title><style>@page{size:A4;margin:12mm}body{margin:0}'+G().REPCSS+'</style></head><body>'+html+'</body></html>');d.close();
  Promise.all([...d.images].map(im=>im.complete?Promise.resolve():new Promise(r=>{im.onload=im.onerror=r}))).then(()=>setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){alert('Não foi possível abrir a impressão.')}setTimeout(()=>f.remove(),60000)},300));
};
window.relXlsx=function(c){
  const k=$(c+'RelMes').value||mesAtual();
  G().baixar(G().xlsxBlob(CFG[c].sheets(k)),CFG[c].arq+'-'+k+'.xlsx');
};
window.__relRefresh=function(){if($('vgRelPrev'))ui('vg')};
window.__relatorios={vgSecoes,vgSheets,rtSecoes,dvSecoes,rtSheets,dvSheets,montar};
})();

/* ==================================================================
   PAINEL 360 — dashboards de análise avançada (executivo, Pareto,
   mapa de calor, peças críticas, clientes, calendário).
   Só LÊ os dados do app; não grava nada neles.
   ================================================================== */
(function(){
const G=()=>window.__gestao,$=id=>document.getElementById(id);
const PK='controle_refugos_2026_p360';
const OR='#ff6a1f',ST='#8fa6bd',BL='#3b82f6',GR='#22c55e',RD='#ef4444',PU='#a855f7',YL='#eab308',TE='#14b8a6';
const N=v=>{const x=Number(v);return Number.isFinite(x)?x:0};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fm=(v,d)=>N(v).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d,minimumFractionDigits:0});
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const norm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();
const plc=t=>{t=norm(t);return t.includes('FUND')&&t.includes('USIN')?'M':t.includes('FUND')?'F':t.includes('USIN')?'U':''};
const rgb=c=>{const m=String(c).match(/^#([0-9a-f]{6})$/i);return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[255,106,31]};
const mix=(c,t,k)=>'rgb('+rgb(c).map(v=>Math.round(v+((t?255:0)-v)*k)).join(',')+')';
const hk=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const range=(a,b)=>{const o=[];let k=a,i=0;while(k<=b&&i++<120){o.push(k);k=G().addM(k,1)}return o};
let S={a:'',b:'',pl:'ab',mt:'kg',tab:'exec',sel:null,q:''};
try{Object.assign(S,JSON.parse(localStorage.getItem(PK)||'{}'))}catch(e){}
if(!S.a||!S.b){S.b=hk();S.a=G().addM(S.b,-11)}
const save=()=>{try{localStorage.setItem(PK,JSON.stringify({a:S.a,b:S.b,pl:S.pl,mt:S.mt,tab:S.tab}))}catch(e){}};
let _g=0;

/* ---------- dados ---------- */
function dados(){
  const g=G(),PF=S.pl!=='u',PU=S.pl!=='f',both=PF&&PU,keep=c=>c==='F'?PF:(c==='U'||c==='M')?PU:both,mt=S.mt==='qtd'?'qtd':'kg',vv=r=>mt==='qtd'?N(r.qtd):N(r.kg);
  const R0=g.refAll().filter(r=>keep(plc(r.pl))),D0=g.devAll().filter(r=>keep(plc(r.tipo))&&!(r.raw&&(r.raw.procede==='Não'||r.raw.disp==='Reclamação não procede')));
  let T0=[];try{T0=(typeof rtLoad==='function'?rtLoad():[]).filter(r=>r.dt)}catch(e){}
  const T1=T0.filter(r=>{try{return keep(plc((typeof setorInfo==='function'&&setorInfo(r.setor)||{}).planta))}catch(e){return true}});
  const ms=range(S.a,S.b),len=ms.length,pa=g.addM(S.a,-len),pb=g.addM(S.a,-1),pms=range(pa,pb);
  const inM=(k,L)=>L.includes(k);
  const R=R0.filter(r=>inM(r.k,ms)),D=D0.filter(r=>inM(r.k,ms)),T=T1.filter(r=>inM(String(r.dt).slice(0,7),ms));
  const Rp=R0.filter(r=>inM(r.k,pms)),Dp=D0.filter(r=>inM(r.k,pms)),Tp=T1.filter(r=>inM(String(r.dt).slice(0,7),pms));
  const by=(L,k)=>L.filter(r=>r.k===k);
  const ref=ms.map(k=>sum(by(R,k),vv)),dev=ms.map(k=>sum(by(D,k),vv)),rtq=ms.map(k=>sum(T.filter(r=>String(r.dt).slice(0,7)===k),r=>N(r.qtd)));
  const prod=ms.map(k=>g.metricasMes(k,R0,D0).prod),kgF=ms.map(k=>sum(by(R,k).filter(r=>plc(r.pl)==='F'),r=>N(r.kg)));
  const dkF=ms.map(k=>sum(by(D,k).filter(r=>plc(r.tipo)==='F'),r=>N(r.kg)));
  const perc=ms.map((k,i)=>(mt==='kg'&&PF&&prod[i])?kgF[i]/prod[i]*100:null);
  const ppm=ms.map((k,i)=>(mt==='kg'&&PF&&prod[i])?dkF[i]/prod[i]*1e6:null);
  const refF=ms.map(k=>sum(by(R,k).filter(r=>plc(r.pl)==='F'),vv)),refU=ms.map(k=>sum(by(R,k).filter(r=>(plc(r.pl)==='U'||plc(r.pl)==='M')),vv));
  const cus=ms.map(k=>sum(by(R,k),r=>N(r.rs))+sum(by(D,k),r=>N(r.rs)));
  const pi=sum(pms,k=>g.metricasMes(k,R0,D0).prod),ci=sum(ms,k=>g.metricasMes(k,R0,D0).prod);
  const tot={ref:sum(R,vv),dev:sum(D,vv),rt:sum(T,r=>N(r.qtd)),rs:sum(R,r=>N(r.rs))+sum(D,r=>N(r.rs)),pecas:sum(R,r=>N(r.qtd)),
    perc:(mt==='kg'&&PF&&ci)?sum(R.filter(r=>plc(r.pl)==='F'),r=>N(r.kg))/ci*100:null,
    ppm:(mt==='kg'&&PF&&ci)?sum(D.filter(r=>plc(r.tipo)==='F'),r=>N(r.kg))/ci*1e6:null};
  const prev={ref:sum(Rp,vv),dev:sum(Dp,vv),rt:sum(Tp,r=>N(r.qtd)),rs:sum(Rp,r=>N(r.rs))+sum(Dp,r=>N(r.rs)),
    perc:(mt==='kg'&&PF&&pi)?sum(Rp.filter(r=>plc(r.pl)==='F'),r=>N(r.kg))/pi*100:null,
    ppm:(mt==='kg'&&PF&&pi)?sum(Dp.filter(r=>plc(r.tipo)==='F'),r=>N(r.kg))/pi*1e6:null};
  let cu=false;try{cu=costAccessAllowed()}catch(e){}
  return{mt,PF,PU,both,vv,ms,len,R,D,T,ref,dev,rtq,prod,perc,ppm,refF,refU,cus,tot,prev,cu,ci,pi,un:mt==='qtd'?'peças':'kg'};
}
function rank(rows,key,val,lim){const m=new Map();rows.forEach(r=>{const k=String(key(r)||'').trim()||'Não informado';m.set(k,(m.get(k)||0)+val(r))});const a=[...m].map(([nome,v])=>({nome,v})).filter(e=>e.v>0).sort((x,y)=>y.v-x.v);return lim?a.slice(0,lim):a}

/* ---------- gráficos SVG ---------- */
function grad(id,c){return '<linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+mix(c,1,.55)+'"/><stop offset=".3" stop-color="'+mix(c,1,.1)+'"/><stop offset=".52" stop-color="'+c+'"/><stop offset=".56" stop-color="'+mix(c,0,.22)+'"/><stop offset="1" stop-color="'+mix(c,0,.42)+'"/></linearGradient>'}
function nice(m){if(m<=0)return 1;const e=Math.pow(10,Math.floor(Math.log10(m))),f=m/e;return(f<=1?1:f<=2?2:f<=5?5:10)*e}
function cwid(){return Math.max(330,Math.min(760,(window.innerWidth||760)-60))}
function cfm(v,step){v=N(v);const a=Math.abs(v);if(step<44&&a>=1000)return fm(v/1000,a>=10000?0:1)+'k';return fm(v,a<10?1:0)}
function vtx(x,y,t,cls,anchor,extra){return '<text transform="translate('+x+','+y+') rotate(-90)" text-anchor="'+(anchor||'start')+'" class="'+cls+'"'+(extra||'')+'>'+t+'</text>'}
function slb(l,step){l=String(l);return step<60?l.replace(/\/20(\d\d)$/,'/$1'):l}
function combo(o){
  const W=cwid(),n=o.labels.length||1,bars=o.bars||[],ns=o.stack?1:Math.max(1,bars.length);
  let mx=0;if(o.stack)for(let i=0;i<n;i++)mx=Math.max(mx,sum(bars,b=>N(b.values[i])));else bars.forEach(b=>b.values.forEach(v=>mx=Math.max(mx,N(v))));
  mx=nice(mx*1.12||1);
  const L=Math.max(40,String(fm(mx,mx<10?1:0)).length*6.8+14),Rr=o.line?52:12,T=22,cw=W-L-Rr,step=cw/n,rot=o.rot||(n>7&&step<58),B=rot?(o.rot?84:50):34,H=o.h||(W<520?270:300),ch=H-T-B,id='c'+(++_g);
  const bw=Math.min(54,step*(ns>1?.82:.7)/ns),lmx=o.line?(o.line.max||nice(Math.max(.1,o.ref||0,...o.line.values.map(N))*1.15)):1,showV=o.vals!==false;
  let s='<svg class="p3svg" viewBox="0 0 '+W+' '+H+'" role="img"><defs>'+bars.map((b,i)=>grad(id+'b'+i,b.color)).join('')+'</defs>';
  for(let g=0;g<=4;g++){const y=T+ch-g*ch/4;s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y+'" y2="'+y+'" class="gl"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end" class="ax">'+fm(mx*g/4,mx<10?1:0)+'</text>';if(o.line)s+='<text x="'+(W-Rr+6)+'" y="'+(y+4)+'" class="ax" fill="'+o.line.color+'">'+fm(lmx*g/4,lmx<10?1:0)+(o.line.suf||'')+'</text>'}
  if(o.ref!=null&&o.line){const y=T+ch-o.ref/lmx*ch;s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y+'" y2="'+y+'" stroke="'+RD+'" stroke-dasharray="6 4" stroke-width="1.5"/><text x="'+(L+4)+'" y="'+(y-4)+'" class="ax" fill="'+RD+'">'+(o.refTxt||'meta')+'</text>'}
  for(let i=0;i<n;i++){
    const x0=L+i*step+(step-bw*ns)/2;let acc=0;
    bars.forEach((b,j)=>{const v=N(b.values[i]),h=v/mx*ch,x=o.stack?x0:x0+j*bw,y=o.stack?T+ch-(acc+v)/mx*ch:T+ch-h;acc+=v;
      if(h>.3)s+='<rect class="bar" data-i="'+i+'" data-s="'+j+'" x="'+x+'" y="'+y+'" width="'+bw+'" height="'+h+'" rx="'+(o.stack?0:4)+'" fill="url(#'+id+'b'+j+')"><title>'+esc(o.labels[i])+' — '+esc(b.name)+': '+fm(v,1)+' '+(o.unit||'')+'</title></rect>';
      if(showV&&v>0){
        if(o.stack){if(h>=15&&bw>=24)s+='<text x="'+(x+bw/2)+'" y="'+(y+h/2+3.5)+'" text-anchor="middle" class="vls">'+cfm(v,bw)+'</text>'}
        else if(o.line&&h>=16&&(ns===1||bw>=17))s+=(step<42?(h>=30?vtx(x+bw/2+3.5,T+ch-5,cfm(v,step),'vls'):''):'<text x="'+(x+bw/2)+'" y="'+(T+ch-6)+'" text-anchor="middle" class="vls">'+cfm(v,ns>1?bw*1.6:step)+'</text>')
        else if(!o.line&&(ns===1||bw>=17))s+=(step<42&&ns===1?vtx(x+bw/2+4,y-5,cfm(v,step),'vl'):'<text x="'+(x+bw/2)+'" y="'+(y-5)+'" text-anchor="middle" class="vl"'+(ns>1?' style="font-size:9.5px"':'')+'>'+cfm(v,ns>1?bw*1.6:step)+'</text>')}});
    if(o.stack&&showV){const tt=acc;if(tt>0)s+=(step<42?vtx(x0+bw/2+4,T+ch-tt/mx*ch-5,cfm(tt,step),'vl'):'<text x="'+(x0+bw/2)+'" y="'+(T+ch-tt/mx*ch-5)+'" text-anchor="middle" class="vl">'+cfm(tt,step)+'</text>')}
    const lx=L+i*step+step/2,ty=T+ch+15,lab=o.rot?String(o.labels[i]).slice(0,22):slb(o.labels[i],step);
    s+=rot?'<text transform="translate('+(lx+4)+','+ty+') rotate(-40)" text-anchor="end" class="ax">'+esc(lab)+'</text>':'<text x="'+lx+'" y="'+ty+'" text-anchor="middle" class="ax">'+esc(lab.slice(0,10))+'</text>';
  }
  if(o.line){const vv=o.line.values,pts=vv.map((v,i)=>v==null?null:[L+i*step+step/2,T+ch-N(v)/lmx*ch,N(v)]);const pp=pts.filter(Boolean);
    if(pp.length){s+='<polyline fill="none" stroke="'+o.line.color+'" stroke-width="3" stroke-linejoin="round" class="glow" points="'+pp.map(p=>p[0]+','+p[1]).join(' ')+'"/>'+pp.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="'+o.line.color+'" stroke="#fff" stroke-width="1.2"><title>'+esc(o.line.name)+': '+fm(p[2],2)+(o.line.suf||'')+'</title></circle>').join('');
      if(showV){const mxv=Math.max(...pp.map(p=>p[2])),ult=pp[pp.length-1];pp.forEach((p,pi)=>{if((n<=12&&step>=42)||pi%2===0||p===ult||p[2]===mxv)s+='<text x="'+p[0]+'" y="'+(p[1]-9)+'" text-anchor="middle" class="vl2" fill="'+o.line.color+'">'+fm(p[2],o.line.suf==='%'?1:0)+(o.line.suf||'')+'</text>'})}}}
  return s+'</svg>';
}
function lines(o){ // várias linhas com mesma escala
  const W=cwid(),n=o.labels.length,L=Math.max(40,50),Rr=24,T=26,H=o.h||(W<520?250:270),step0=(W-L-Rr)/Math.max(1,n-1),rot=n>7&&step0<58,B=rot?50:34,cw=W-L-Rr,ch=H-T-B;let mx=nice(Math.max(1,...o.series.flatMap(s=>s.values.map(N)))*1.15);
  let s='<svg class="p3svg" viewBox="0 0 '+W+' '+H+'">';
  for(let g=0;g<=4;g++){const y=T+ch-g*ch/4;s+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y+'" y2="'+y+'" class="gl"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end" class="ax">'+fm(mx*g/4,mx<10?1:0)+'</text>'}
  const xs=i=>L+(n===1?cw/2:i*cw/(n-1));
  o.labels.forEach((l,i)=>{const lab=slb(l,step0);s+=rot?'<text transform="translate('+(xs(i)+4)+','+(T+ch+15)+') rotate(-40)" text-anchor="end" class="ax">'+esc(lab)+'</text>':'<text x="'+xs(i)+'" y="'+(T+ch+16)+'" text-anchor="middle" class="ax">'+esc(lab.slice(0,10))+'</text>'});
  o.series.forEach((se,si)=>{const p=se.values.map((v,i)=>xs(i)+','+(T+ch-N(v)/mx*ch)),vmax=Math.max(...se.values.map(N));s+='<polyline fill="none" stroke="'+se.color+'" stroke-width="3" class="glow" stroke-linejoin="round" points="'+p.join(' ')+'"/>'+se.values.map((v,i)=>'<circle cx="'+xs(i)+'" cy="'+(T+ch-N(v)/mx*ch)+'" r="3.5" fill="'+se.color+'"><title>'+esc(se.name)+' — '+esc(o.labels[i])+': '+fm(v,1)+'</title></circle>'+((n<=10||i===n-1||N(v)===vmax)&&N(v)>0?'<text x="'+xs(i)+'" y="'+(T+ch-N(v)/mx*ch+(si%2?15:-8))+'" text-anchor="middle" class="vl2" fill="'+se.color+'">'+cfm(v,(cw/Math.max(1,n))*1.2)+'</text>':'')).join('')});
  s+='<g transform="translate('+L+',4)">'+o.series.map((se,i)=>'<rect x="'+(i*130)+'" y="0" width="10" height="10" rx="2" fill="'+se.color+'"/><text x="'+(i*130+14)+'" y="9" class="ax">'+esc(se.name)+'</text>').join('')+'</g>';
  return s+'</svg>';
}
function spark(v,c){v=v.map(N);if(v.length<2)return '';const w=84,h=26,mx=Math.max(...v,1e-9),mn=Math.min(...v),r=mx-mn||1;return '<svg class="p3sp" viewBox="0 0 '+w+' '+h+'"><polyline fill="none" stroke="'+(c||OR)+'" stroke-width="2" stroke-linejoin="round" points="'+v.map((x,i)=>(i*w/(v.length-1)).toFixed(1)+','+(h-3-(x-mn)/r*(h-6)).toFixed(1)).join(' ')+'"/></svg>'}
function hbar(items,fmtv,tot,c){const mx=Math.max(1,...items.map(e=>e.v));return '<div class="hb">'+items.map(e=>'<div class="hr" data-n="'+esc(e.nome)+'"><span class="hn" title="'+esc(e.nome)+'">'+esc(e.nome)+'</span><span class="ht"><i style="width:'+(e.v/mx*100).toFixed(1)+'%;--c:'+(e.c||c||OR)+'"></i></span><span class="hv">'+fmtv(e.v)+(tot?' <small>'+fm(e.v/tot*100,0)+'%</small>':'')+'</span></div>').join('')+'</div>'}
function delta(c,p,bad){if(p==null||!(p>0)||c==null)return '<small class="mu">sem base anterior</small>';const d=(c-p)/p*100;const up=d>0;return '<small class="'+((up===(bad!==false))?'up':'dn')+'">'+(up?'▲ +':'▼ ')+fm(Math.abs(d),0)+'% vs período anterior</small>'}

/* ---------- abas ---------- */
const TABS=[['exec','🏁 Executivo'],['pareto','📉 Pareto e causas'],['heat','🔥 Mapa de calor'],['pecas','🧩 Peças críticas'],['cli','👥 Clientes'],['cal','📅 Calendário'],['peixe','🐟 Espinha 6M'],['ling','🧲 Lingotes e respingos'],['pgocup','🚦 Ocupação das máquinas'],['pgfus','🔥 Programação de fusão'],['pgimp','📥 Importar programação'],['pdres','📦 Resumo de pedidos'],['pdcli','👥 Pedidos por cliente'],['pdrisco','⏰ Atrasados e prazos'],['pdimp','📥 Importar pedidos'],['ins','🧪 Insumos e custos'],['rfund','📑 Relatório de fundição'],['metas','🎯 Metas e projeção'],['acoes','✅ Ações da ata']];
const GRUPOS=[['ref','🧱 Refugos',['exec','pareto','heat','pecas','cli','cal','peixe','metas','acoes']],['cons','🧪 Consumo de insumos',['ins','ling','rfund']],['ped','📦 Pedidos e prazos',['pdres','pdcli','pdrisco','pdimp']],['prog','🚦 Programação',['pgocup','pgfus','pgimp']]];
const grpDe=t=>(GRUPOS.find(g=>g[2].includes(t))||GRUPOS[0])[0];
const KINFO=[
 ['refugo (','Refugo (kg ou peças)','Lançamentos de refugo (Lançamentos › Lançar refugo / Histórico) com data dentro do período e da planta escolhidos no topo.','Soma do peso (ou das peças, se você escolheu peças) conforme o tipo de peso selecionado: bruto fracionado, líquido ou usinado. A seta compara com o período anterior de mesmo tamanho; o mini-gráfico mostra mês a mês.'],
 ['% refugo','% refugo Fundição','Refugos da planta Fundição (Lançamentos de refugo) e a Produção diária da Fundição (Lançamentos › Produção diária, vinda do PCP ou lançada).','Refugo da Fundição (kg) ÷ produção da Fundição (kg) × 100, no período. Só entra a planta “Fundição”: Usinagem e Fundição na Usinagem ficam de fora. A produção segue o tipo de peso escolhido (bruto ou líquido). A meta vem de Cadastro › Metas. Só aparece em kg e com a planta Fundição marcada.'],
 ['rendimento de qualidade','Rendimento de qualidade','Mesma base da % de refugo Fundição.','100% − % de refugo da Fundição. É a parte da produção que não virou refugo.'],
 ['retrabalho','Retrabalho (peças)','Retrabalhos lançados no menu 🔧 Retrabalhos (etiqueta FQ 099) com data no período.','Soma das peças retrabalhadas. A planta é a do setor do retrabalho, respeitando o filtro de planta do topo.'],
 ['devolução','Devolução procedente','Devoluções lançadas no menu ↩ Devoluções (FQ 051) com data no período.','Soma em kg (ou peças) das devoluções, sem as marcadas como “Reclamação não procede”.'],
 ['ppm','PPM de devolução','Devoluções procedentes da Fundição e a Produção diária da Fundição.','kg devolvidos (Fundição) ÷ kg produzidos × 1.000.000. Quanto menor, melhor.'],
 ['custo da não qualidade','Custo da não qualidade','Refugos e devoluções do período e os valores R$/kg de Cadastro › Valores.','Soma, em R$, do custo dos refugos e das devoluções (peso × valor por kg cadastrado). Só aparece com a senha de custos liberada.'],
 ['lingotes + respingos','Lingotes + respingos','Boletim de Fusão (Lançamentos › Boletim de Fusão), dias com boletim no período.','Soma dos kg de lingotes e respingos; embaixo, o número de corridas.'],
 ['lingotes','Lingotes','Boletim de Fusão, dias com boletim no período.','Soma dos kg de lingotes lançados nas corridas.'],
 ['respingos','Respingos','Boletim de Fusão, dias com boletim no período.','Soma dos kg de respingos (gotas) lançados nas corridas.'],
 ['média por corrida','Média por corrida','Boletim de Fusão.','(Lingotes + respingos) ÷ número de corridas do período.'],
 ['rendimento do forno','Rendimento do forno','Boletim de Fusão: carga fria, total dos panelões, lingotes e respingos.','Peso bruto de peças (total dos panelões − lingotes − respingos) ÷ carga fria. O restante é lingote, respingo e perda na fusão. Só conta dias com boletim lançado.'],
 ['perda na fusão','Perda na fusão','Boletim de Fusão: carga fria e total dos panelões.','Carga fria − total dos panelões (o que sumiu na fusão). O % é sobre a carga fria; só dias com carga fria lançada.'],
 ['consumo total','Consumo total','Cadastro › 🧪 Insumos (quantidades vindas do Boletim de Fusão ou digitadas).','Soma, em kg, de todos os insumos nos meses do período.'],
 ['maior consumo','Maior consumo','Cadastro › 🧪 Insumos.','Insumo com maior quantidade em kg no período.'],
 ['custo de insumos','Custo de insumos','Quantidades e preços de Cadastro › 🧪 Insumos.','Σ quantidade × preço pago do mês. Meses com quantidade e sem preço não entram, então o valor pode ser parcial.'],
 ['r$ por kg fundido','R$ por kg fundido','Custo de insumos e Produção diária da Fundição.','Custo de insumos ÷ produção bruta dos meses que têm preço cadastrado.'],
 ['maior custo','Maior custo','Cadastro › 🧪 Insumos.','Insumo que mais custou no período (quantidade × preço).'],
 ['preço médio','Preço médio','Cadastro › 🧪 Insumos.','Custo total ÷ consumo total do período.']
];
function kinfo(l){const t=String(l).toLowerCase();return KINFO.findIndex(x=>t.indexOf(x[0])===0)}
function kpi(l,v,sub,sp,c){const i=kinfo(l);return '<div class="p3k'+(i>=0?' p3ki':'')+'"'+(i>=0?' data-ki="'+i+'" tabindex="0" role="button" title="Toque para ver de onde vem este número"':'')+' style="--c:'+(c||OR)+'">'+(i>=0?'<i class="p3ii">ⓘ</i>':'')+'<span>'+l+'</span><b>'+v+'</b>'+sub+'<div class="p3sk">'+(sp||'')+'</div></div>'}
document.addEventListener('click',function(e){var k=e.target.closest&&e.target.closest('.p3ki');if(!k||e.target.closest('.p3info'))return;kiToggle(k)});
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('p3ki')){e.preventDefault();kiToggle(e.target)}});
function kiToggle(k){var o=k.querySelector('.p3info');if(o){o.remove();return}var x=KINFO[+k.dataset.ki],d=document.createElement('div');d.className='p3info';d.innerHTML='<b>'+x[1]+'</b><p><u>De onde vêm os dados</u><br>'+x[2]+'</p><p><u>Como é calculado</u><br>'+x[3]+'</p>';k.appendChild(d)}
/* ---------- Diagnóstico integrado (cruza refugo × produção × forno × peças × devolução × retrabalho × custos) ---------- */
function pearson(a,b){const p=[];a.forEach((x,i)=>{if(x!=null&&b[i]!=null&&isFinite(x)&&isFinite(b[i]))p.push([x,b[i]])});if(p.length<5)return null;const n=p.length,mx=sum(p,q=>q[0])/n,my=sum(p,q=>q[1])/n;let sxy=0,sxx=0,syy=0;p.forEach(q=>{sxy+=(q[0]-mx)*(q[1]-my);sxx+=(q[0]-mx)*(q[0]-mx);syy+=(q[1]-my)*(q[1]-my)});return sxx&&syy?{r:sxy/Math.sqrt(sxx*syy),n}:null}
function fornoMes(ms){const L=window.__ling;if(!L||!L.dias)return null;let dias;try{dias=L.dias()}catch(e){return null}const pF=L.perdaF||(()=>0),o=ms.map(()=>({p:0,l:0,g:0,f:0}));
  dias.forEach((x,dt)=>{const i=ms.indexOf(dt.slice(0,7));if(i>=0&&x.p>0){o[i].p+=x.p;o[i].l+=x.l;o[i].g+=x.g;o[i].f+=pF(x)}});
  return o.map(m=>{const t=m.p+m.l+m.g+m.f;return{p:m.p,l:m.l,g:m.g,f:m.f,t,ren:t?m.p/t*100:null,perda:t?(m.l+m.g+m.f)/t*100:null}})}
function insCustoPeriodo(ms){try{if(typeof insLer!=='function')return null;const I=insLer(),it=I.qtd.itens;if(!it.length)return null;let tc=0,tq=0,semP=0,prodC=0;const por=new Map();
  ms.forEach(m=>{let cm=0;it.forEach(nm=>{const q=(I.qtd.meses[m]||{})[nm]||0,p=(I.preco.v[nm]||{})[m];tq+=q;if(q>0&&p==null)semP++;else if(q>0){const c=q*(+p);cm+=c;por.set(nm,(por.get(nm)||0)+c)}});tc+=cm;if(cm>0){try{prodC+=insProdKg(m)}catch(e){}}});
  const top=[...por].sort((a,b)=>b[1]-a[1])[0];return{tc,tq,semP,prodC,top}}catch(e){return null}}
function diag(d){
  const g=G(),U=d.un,mt=d.mt==='qtd',fk=v=>fm(v,mt?0:1),pc=v=>(v>=0?'+':'−')+fm(Math.abs(v),0)+'%',pp=v=>(v>=0?'+':'−')+fm(Math.abs(v),2)+' p.p.';
  const meta_=(typeof meta!=='undefined'&&meta&&meta.perc>0)?meta.perc:null,S_=[],att=[];
  const per=g.lblM(d.ms[0])+(d.ms.length>1?' a '+g.lblM(d.ms[d.ms.length-1]):'');
  const kgFc=d.tot.perc!=null?d.tot.perc*d.ci/100:null,kgFp=d.prev.perc!=null?d.prev.perc*d.pi/100:null;
  /* 1. situação geral */
  {const P=[];
   if(d.tot.perc!=null){let t='A <b>% de refugo da Fundição</b> em '+per+' é <b>'+fm(d.tot.perc,2)+'%</b>';
     if(meta_!=null)t+=d.tot.perc>meta_?', <b class="up">'+fm(d.tot.perc-meta_,2)+' p.p. acima da meta de '+fm(meta_,1)+'%</b>':', <b class="dn">dentro da meta de '+fm(meta_,1)+'%</b> (folga de '+fm(meta_-d.tot.perc,2)+' p.p.)';
     if(d.prev.perc!=null)t+='; no período anterior era '+fm(d.prev.perc,2)+'% ('+pp(d.tot.perc-d.prev.perc)+')';P.push(t+'.')}
   P.push('O refugo total foi de <b>'+fk(d.tot.ref)+' '+U+'</b>'+(d.prev.ref>0?' ('+pc((d.tot.ref-d.prev.ref)/d.prev.ref*100)+' contra o período anterior)':'')+', com '+fm(d.tot.dev,mt?0:1)+' '+U+' de devolução procedente e '+fm(d.tot.rt)+' peça(s) retrabalhada(s).');
   const pv=d.perc.filter(v=>v!=null);if(pv.length>=6){const a=pv.slice(-3),b=pv.slice(-6,-3),ma=sum(a,x=>x)/3,mb=sum(b,x=>x)/3;P.push('Tendência: a média da % de refugo nos últimos 3 meses é <b>'+fm(ma,2)+'%</b> contra <b>'+fm(mb,2)+'%</b> nos 3 anteriores ('+(ma>mb*1.05?'<b class="up">piorando</b>':ma<mb*.95?'<b class="dn">melhorando</b>':'estável')+').')}
   S_.push(['Situação geral',P]);
}
  /* 2. produção × qualidade */
  if(d.tot.perc!=null&&d.ci>0){const P=[];P.push('A produção da Fundição somou <b>'+fm(d.ci,0)+' kg</b>'+(d.pi>0?' ('+pc((d.ci-d.pi)/d.pi*100)+' vs período anterior)':'')+' e o refugo da Fundição <b>'+fm(kgFc,0)+' kg</b>'+(kgFp>0?' ('+pc((kgFc-kgFp)/kgFp*100)+')':'')+'.');
    if(d.pi>0&&kgFp>0){const vp=(d.ci-d.pi)/d.pi*100,vr=(kgFc-kgFp)/kgFp*100;
      P.push(vr>vp+5?'<b>Leitura:</b> o refugo cresceu mais do que a produção; isso indica <b class="up">piora na qualidade do processo</b>, não apenas efeito de volume.':vr<vp-5?'<b>Leitura:</b> o refugo evoluiu melhor do que a produção; há <b class="dn">ganho de qualidade</b> no período.':'<b>Leitura:</b> refugo e produção variaram de forma parecida; a % de refugo ficou praticamente no mesmo patamar.')}
    const sem=d.ms.filter((k,i)=>d.ref[i]>0&&!(d.prod[i]>0));if(sem.length){P.push('Atenção: em '+sem.map(g.lblM).join(', ')+' há refugo e nenhuma produção lançada; nesses meses a % não é calculada.');att.push('Faltou lançar a produção de '+sem.map(g.lblM).join(', ')+'.')}
    S_.push(['Produção × qualidade',P])}
  /* 3. causas */
  if(d.R.length&&d.tot.ref>0){const P=[],mot=rank(d.R,r=>r.mot,d.vv),cli=rank(d.R,r=>r.cli,d.vv,1),cau=rank(d.R,r=>r.causa,d.vv,1);let ac=0,n80=0;mot.forEach((e,i)=>{ac+=e.v;if(!n80&&ac/d.tot.ref>=.8)n80=i+1});
    P.push('O principal motivo é <b>'+esc(mot[0].nome)+'</b> ('+fm(mot[0].v/d.tot.ref*100,0)+'% do refugo). <b>'+n80+'</b> de '+mot.length+' motivos concentram 80% do refugo.');
    const k3=d.ms.slice(-3),k6=d.ms.slice(-6,-3);if(k6.length===3){const ma=new Map(),mb=new Map();d.R.forEach(r=>{const v=d.vv(r);if(k3.includes(r.k))ma.set(r.mot,(ma.get(r.mot)||0)+v);else if(k6.includes(r.k))mb.set(r.mot,(mb.get(r.mot)||0)+v)});
      const df=[...new Set([...ma.keys(),...mb.keys()])].map(k=>({k,v:(ma.get(k)||0)-(mb.get(k)||0)})).sort((a,b)=>b.v-a.v);if(df[0]&&df[0].v>0)P.push('Maior alta nos últimos 3 meses: <b>'+esc(df[0].k)+'</b> (+'+fk(df[0].v)+' '+U+').');if(df.length>1&&df[df.length-1].v<0)P.push('Maior queda: <b>'+esc(df[df.length-1].k)+'</b> ('+fk(df[df.length-1].v)+' '+U+').')}
    if(cau[0]&&!/n[aã]o classificad/i.test(cau[0].nome))P.push('Causa 6M predominante: <b>'+esc(cau[0].nome)+'</b> ('+fm(cau[0].v/d.tot.ref*100,0)+'%).');if(cli[0])P.push('Cliente com maior parcela: <b>'+esc(cli[0].nome)+'</b> ('+fm(cli[0].v/d.tot.ref*100,0)+'%).');
    S_.push(['Causas do refugo',P]);d._top=mot[0]}
  /* 4. peças e clientes (cruzamento refugo × devolução × retrabalho) */
  {const P=[],pl=pecasLista(d),tri=pl.filter(e=>e.ref>0&&e.dev>0&&e.rt>0),duo=pl.filter(e=>e.ref>0&&(e.dev>0||e.rt>0));
   if(tri.length)P.push('<b>'+tri.length+'</b> peça(s) aparecem ao mesmo tempo em refugo, devolução e retrabalho: '+tri.slice(0,3).map(e=>'<b>'+esc((e.cod?e.cod+' ':'')+(e.nome||''))+'</b>').join(', ')+'. É o grupo mais crítico: o problema passa pela fábrica e chega ao cliente.');
   else if(duo.length)P.push('Peças com refugo e também devolução ou retrabalho: '+duo.slice(0,3).map(e=>'<b>'+esc((e.cod?e.cod+' ':'')+(e.nome||''))+'</b>').join(', ')+'.');
   if(pl[0]&&pl[0].sc>0)P.push('Peça de maior criticidade: <b>'+esc((pl[0].cod?pl[0].cod+' — ':'')+(pl[0].nome||''))+'</b>'+(pl[0].cli?' ('+esc(pl[0].cli)+')':'')+', com índice de '+fm(pl[0].sc,1)+'%.');
   const cm=new Map();d.R.forEach(r=>{const o=cm.get(r.cli)||{r:0,d:0};o.r+=d.vv(r);cm.set(r.cli,o)});d.D.forEach(r=>{const o=cm.get(r.cli)||{r:0,d:0};o.d+=d.vv(r);cm.set(r.cli,o)});
   const cb=[...cm].filter(([k,o])=>o.r>0&&o.d>0).map(([k,o])=>({k,o,s:(d.tot.ref?o.r/d.tot.ref:0)+(d.tot.dev?o.d/d.tot.dev:0)})).sort((a,b)=>b.s-a.s)[0];
   if(cb)P.push('Cliente que acumula refugo e devolução: <b>'+esc(cb.k)+'</b> ('+fm(d.tot.ref?cb.o.r/d.tot.ref*100:0,0)+'% do refugo e '+fm(d.tot.dev?cb.o.d/d.tot.dev*100:0,0)+'% da devolução).');
   const ag=d.D.filter(r=>/aguardando/i.test(r.disp||'')).length;if(ag){P.push('Há <b>'+ag+'</b> devolução(ões) ainda aguardando análise.');att.push(ag+' devolução(ões) aguardando análise.')}
   const mr=rank(d.T,r=>r.mot,r=>N(r.qtd),1);if(mr[0]&&d.tot.rt>0)P.push('Principal motivo de retrabalho: <b>'+esc(mr[0].nome)+'</b> ('+fm(mr[0].v/d.tot.rt*100,0)+'% das peças).');
   if(d.tot.ppm!=null&&d.tot.ppm>0)P.push('PPM de devolução: <b>'+fm(d.tot.ppm,0)+'</b>'+(d.prev.ppm>0?' ('+pc((d.tot.ppm-d.prev.ppm)/d.prev.ppm*100)+' vs anterior)':'')+'.');
   if(P.length)S_.push(['Peças, clientes, devolução e retrabalho',P])}
  /* 5. forno × refugo */
  {const fm_=fornoMes(d.ms);if(fm_&&fm_.some(x=>x.t>0)&&sum(fm_,x=>x.l+x.g+x.f)>0){const P=[],T=sum(fm_,x=>x.t),rp=T?sum(fm_,x=>x.p)/T*100:0,vi=fm_.map((x,i)=>x.ren!=null?{i,r:x.ren}:null).filter(Boolean),ult=vi[vi.length-1];
    P.push('No forno, <b>'+fm(rp,1)+'%</b> da carga virou peça bruta; <b>'+fm(100-rp,1)+'%</b> foi lingote, respingo e perda na fusão.');
    if(vi.length>=3){const ant=vi.slice(0,-1),mm=sum(ant,x=>x.r)/ant.length;P.push('Em '+g.lblM(d.ms[ult.i])+' o rendimento foi de <b>'+fm(ult.r,1)+'%</b>, '+(ult.r<mm-1?'<b class="up">abaixo</b>':ult.r>mm+1?'<b class="dn">acima</b>':'em linha com')+' a média dos meses anteriores ('+fm(mm,1)+'%).')}
    const pr=pearson(fm_.map(x=>x.ren),d.perc);if(pr){const a=Math.abs(pr.r);P.push(a>=.5?'<b>Cruzamento:</b> em '+pr.n+' meses com dados dos dois lados, quando o rendimento do forno '+(pr.r<0?'cai a % de refugo tende a subir':'sobe a % de refugo também tende a subir')+' (correlação '+fm(pr.r,2)+'). '+(pr.r<0?'Vale investigar fusão, vazamento e temperatura nesses meses.':'Isso não é esperado; confira se os lançamentos do boletim estão completos.'):a<.3?'<b>Cruzamento:</b> não há relação clara entre o rendimento do forno e a % de refugo nos '+pr.n+' meses comparados; as causas estão mais ligadas a moldagem, projeto e processo do que ao forno.':'<b>Cruzamento:</b> há uma relação fraca entre o rendimento do forno e a % de refugo ('+fm(pr.r,2)+'); não é suficiente para concluir.')}
    S_.push(['Forno (Boletim de Fusão)',P])}}
  /* 6. custos */
  {const P=[],ic=insCustoPeriodo(d.ms);
   if(d.cu){if(d.tot.rs>0)P.push('A <b>não qualidade</b> (refugo + devolução) custou <b>R$ '+fm(d.tot.rs,0)+'</b>'+(d.prev.rs>0?' ('+pc((d.tot.rs-d.prev.rs)/d.prev.rs*100)+' vs anterior)':'')+'.');
     if(ic&&ic.tc>0){P.push('Os <b>insumos</b> da fundição custaram <b>R$ '+fm(ic.tc,0)+'</b>'+(ic.prodC>0?' (R$ '+fm(ic.tc/ic.prodC,2)+' por kg fundido)':'')+(ic.top?'; o maior custo é <b>'+esc(ic.top[0])+'</b> ('+fm(ic.top[1]/ic.tc*100,0)+'%)':'')+'.');
       if(d.tot.rs>0)P.push('Cruzando: para cada <b>R$ 100</b> gastos em insumos, cerca de <b>R$ '+fm(d.tot.rs/ic.tc*100,0)+'</b> foram perdidos em refugo e devolução.');
       if(ic.semP){P.push('Há '+ic.semP+' lançamento(s) de insumo sem preço; o custo de insumos está parcial.');att.push('Preencher o preço dos insumos em Cadastro › Insumos.')}}
     else if(ic&&ic.tq>0&&!(ic.tc>0)){P.push('Há consumo de insumos no período ('+fm(ic.tq,0)+' kg), mas nenhum preço cadastrado; informe os preços em Cadastro › Insumos para calcular o custo e cruzar com a não qualidade.');att.push('Cadastrar o preço dos insumos.')}
     else if(!ic)P.push('Sem insumos cadastrados no período; cadastre em Cadastro › Insumos para cruzar custo de insumos com a não qualidade.')}
   else P.push('Os valores em R$ estão bloqueados. Libere com “Mostrar custos” para incluir custo da não qualidade e de insumos nesta análise.');
   if(P.length)S_.push(['Custos',P])}
  /* 7. conclusão */
  {const P=[],t=d._top,pl=pecasLista(d)[0];let cls='';
   if(d.tot.perc!=null&&meta_!=null)cls=d.tot.perc>meta_?'<b class="up">situação de atenção</b>: a % de refugo está acima da meta':'<b class="dn">situação sob controle</b>: a % de refugo está dentro da meta';
   if(cls)P.push('Em resumo, o período está em '+cls+(d.prev.perc!=null?' e '+(d.tot.perc>d.prev.perc+.05?'<b class="up">piorou</b>':d.tot.perc<d.prev.perc-.05?'<b class="dn">melhorou</b>':'ficou estável')+' em relação ao período anterior':'')+'.');
   const pr=[];if(t)pr.push('atacar <b>'+esc(t.nome)+'</b>, o motivo de maior peso');if(pl&&pl.sc>0)pr.push('revisar a peça <b>'+esc((pl.cod?pl.cod+' ':'')+(pl.nome||''))+'</b>, a mais crítica no cruzamento de refugo, devolução e retrabalho');
   if(pr.length)P.push('Prioridades sugeridas: '+pr.map((x,i)=>(i+1)+') '+x).join('; ')+'.');
   if(att.length)P.push('Pontos de atenção nos dados: '+att.join(' ')+'');
   P.push('<span class="mu">Texto gerado automaticamente a partir dos lançamentos do período e dos filtros escolhidos; os cruzamentos mostram associação, não prova de causa. Confirme no chão de fábrica antes de decidir.</span>');
   S_.push(['Conclusão',P])}
  const plain=S_.map(s=>s[0].toUpperCase()+'\n'+s[1].map(x=>x.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&')).join('\n')).join('\n\n');window.__p3diag='DIAGNÓSTICO INTEGRADO — '+per+'\n\n'+plain;
  return '<div class="p3c p3dg"><h4>🧠 Diagnóstico integrado — situação atual ('+per+')</h4>'+S_.map(s=>'<h5>'+s[0]+'</h5>'+s[1].map(x=>'<p>'+x+'</p>').join('')).join('')+'<div class="p3bar" style="margin-top:10px"><button class="btn secondary" type="button" id="p3dgcp">📋 Copiar texto</button></div></div>'}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#p3dgcp');if(!b)return;var t=window.__p3diag||'';try{navigator.clipboard.writeText(t).then(function(){b.textContent='✅ Copiado'})}catch(x){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');b.textContent='✅ Copiado'}catch(y){}a.remove()}});
function tExec(d){
  const g=G(),lb=d.ms.map(g.lblM),U=d.un,mt=d.mt==='qtd';
  const relBtn='<div class="p3bar" style="margin-bottom:8px"><button class="btn secondary" type="button" data-a="rel">📄 Relatório mensal (PDF) — '+g.lblM(S.b)+'</button><span class="p3hint">Gera uma página pronta para imprimir ou salvar em PDF, do mês final do período.</span><button class="btn secondary" type="button" data-a="rf">📑 Relatório de fundição (nodular × cinzento)</button></div>';
  const yld=d.tot.perc!=null?100-d.tot.perc:null,yp=d.prev.perc!=null?100-d.prev.perc:null;
  let h=relBtn+'<div class="p3kp">'+
   kpi('Refugo ('+U+')',fm(d.tot.ref,mt?0:1),delta(d.tot.ref,d.prev.ref),spark(d.ref,OR))+
   (d.tot.perc!=null?kpi('% refugo Fundição',fm(d.tot.perc,2)+'%',delta(d.tot.perc,d.prev.perc)+(typeof meta!=='undefined'&&meta&&meta.perc>0?'<small class="'+(d.tot.perc>meta.perc?'up':'dn')+'"> · meta '+fm(meta.perc,1)+'%</small>':''),spark(d.perc.map(N),RD),RD)+kpi('Rendimento de qualidade',fm(yld,2)+'%','<small class="mu">produção boa ÷ produção</small>',spark(d.perc.map(v=>100-N(v)),GR),GR):'')+
   kpi('Retrabalho (peças)',fm(d.tot.rt),delta(d.tot.rt,d.prev.rt),spark(d.rtq,BL),BL)+
   kpi('Devolução procedente ('+U+')',fm(d.tot.dev,mt?0:1),delta(d.tot.dev,d.prev.dev),spark(d.dev,PU),PU)+
   (d.tot.ppm!=null?kpi('PPM de devolução',fm(d.tot.ppm,0),delta(d.tot.ppm,d.prev.ppm)+'<small class="mu"> · kg devolvido por milhão de kg produzido</small>',spark(d.ppm.map(N),YL),YL):'')+
   (d.cu?kpi('Custo da não qualidade','R$ '+fm(d.tot.rs),delta(d.tot.rs,d.prev.rs),spark(d.cus,RD),RD):'')+'</div>';
  h+='<div class="p3g2"><div class="p3c"><h4>Refugo mensal'+(d.tot.perc!=null?' × % da produção da Fundição':'')+'</h4>'+combo({labels:lb,bars:[{name:'Refugo ('+U+')',color:OR,values:d.ref}],unit:U,vals:true,line:d.tot.perc!=null?{name:'% produção',color:'#cfe0f2',values:d.perc.map(v=>v==null?null:v),suf:'%'}:null,ref:(d.tot.perc!=null&&typeof meta!=='undefined'&&meta&&meta.perc>0)?meta.perc:null,refTxt:'meta'})+'</div>'+
   '<div class="p3c"><h4>Perda total: refugo + devolução ('+U+')</h4>'+combo({labels:lb,stack:true,bars:[{name:'Refugo',color:OR,values:d.ref},{name:'Devolução procedente',color:PU,values:d.dev}],unit:U})+'<div class="p3lg"><i style="--c:'+OR+'"></i>Refugo <i style="--c:'+PU+'"></i>Devolução</div></div></div>';
  h+='<div class="p3g2"><div class="p3c"><h4>Retrabalho (peças) por mês</h4>'+combo({labels:lb,bars:[{name:'Retrabalho',color:BL,values:d.rtq}],unit:'peças',vals:true})+'</div>'+
   (d.both?'<div class="p3c"><h4>Fundição × Usinagem ('+U+')</h4>'+lines({labels:lb,series:[{name:'Fundição',color:OR,values:d.refF},{name:'Usinagem',color:ST,values:d.refU}]})+'</div>':'<div class="p3c"><h4>Devolução por mês ('+U+')</h4>'+combo({labels:lb,bars:[{name:'Devolução',color:PU,values:d.dev}],unit:U,vals:true})+'</div>')+'</div>';
  /* montante por mês: devolução + refugo da Fundição + refugo da Fundição na Usinagem */
  {const mm=(cls,f)=>d.ms.map(k=>sum(d.R.filter(r=>r.k===k&&plc(r.pl)===cls),f)),mF=mm('F',d.vv),mN=mm('M',d.vv),mD=d.dev,tt=d.ms.map((k,i)=>N(mF[i])+N(mN[i])+N(mD[i])),
    leg='<div class="p3lg"><i style="--c:'+OR+'"></i>Refugo Fundição <i style="--c:'+YL+'"></i>Refugo Fundição na Usinagem <i style="--c:'+PU+'"></i>Devolução</div>',
    tab=(a,b,c,u,dec)=>'<div class="tablewrap"><table class="p3t"><thead><tr><th>Mês</th><th>Fundição</th><th>Fund. Usin.</th><th>Devolução</th><th>Total</th></tr></thead><tbody>'+d.ms.map((k,i)=>'<tr><td>'+esc(lb[i])+'</td><td>'+fm(a[i],dec)+'</td><td>'+fm(b[i],dec)+'</td><td>'+fm(c[i],dec)+'</td><td><b>'+fm(N(a[i])+N(b[i])+N(c[i]),dec)+'</b></td></tr>').join('')+'</tbody><tfoot><tr><td><b>Total</b></td><td><b>'+fm(sum(a,x=>N(x)),dec)+'</b></td><td><b>'+fm(sum(b,x=>N(x)),dec)+'</b></td><td><b>'+fm(sum(c,x=>N(x)),dec)+'</b></td><td><b>'+fm(sum(tt,x=>x),dec)+'</b></td></tr></tfoot></table></div>';
   h+='<div class="p3c"><h4>📊 Montante por mês — Devolução + Refugo da Fundição + Refugo da Fundição na Usinagem ('+U+')</h4>'+combo({labels:lb,stack:true,bars:[{name:'Refugo Fundição',color:OR,values:mF},{name:'Refugo Fundição na Usinagem',color:YL,values:mN},{name:'Devolução',color:PU,values:mD}],unit:U,h:320})+leg+tab(mF,mN,mD,U,mt?0:1)+
     '<span class="mu">Cada barra soma, no mês, o refugo da planta Fundição, o refugo da planta Fundição na Usinagem e a devolução procedente. Refugo da Usinagem pura não entra neste gráfico.</span></div>';
   if(d.cu){const rF=d.ms.map(k=>sum(d.R.filter(r=>r.k===k&&plc(r.pl)==='F'),r=>N(r.rs))),rN=d.ms.map(k=>sum(d.R.filter(r=>r.k===k&&plc(r.pl)==='M'),r=>N(r.rs))),rD=d.ms.map(k=>sum(d.D.filter(r=>r.k===k),r=>N(r.rs)));
     h+='<div class="p3c"><h4>💰 Montante por mês em R$ — Devolução + Refugo da Fundição + Refugo da Fundição na Usinagem</h4>'+combo({labels:lb,stack:true,bars:[{name:'Refugo Fundição',color:OR,values:rF},{name:'Refugo Fundição na Usinagem',color:YL,values:rN},{name:'Devolução',color:PU,values:rD}],unit:'R$',h:320})+leg+tab(rF,rN,rD,'R$',0)+'</div>'}}
  /* leitura automática */
  const L=[],im=d.ref.indexOf(Math.max(...d.ref)),mot=rank(d.R,r=>r.mot,d.vv,3),cli=rank(d.R,r=>r.cli,d.vv,1),cau=rank(d.R,r=>r.causa,d.vv,1);
  if(d.ref.some(v=>v>0)){L.push('Pior mês do período: <b>'+g.lblM(d.ms[im])+'</b> com '+fm(d.ref[im],mt?0:1)+' '+U+' de refugo.');
    if(mot.length)L.push('Os 3 maiores motivos somam <b>'+fm(sum(mot,e=>e.v)/Math.max(1,d.tot.ref)*100,0)+'%</b> do refugo: '+mot.map(e=>esc(e.nome)).join(', ')+'.');
    if(cli.length&&d.tot.ref)L.push('Cliente com maior parcela do refugo: <b>'+esc(cli[0].nome)+'</b> ('+fm(cli[0].v/d.tot.ref*100,0)+'%).');
    if(cau.length&&d.tot.ref)L.push('Causa 6M predominante: <b>'+esc(cau[0].nome)+'</b> ('+fm(cau[0].v/d.tot.ref*100,0)+'%).');
    const a3=d.ref.slice(-3),b3=d.ref.slice(-6,-3);if(b3.length===3&&sum(b3,x=>x)>0){const t=(sum(a3,x=>x)-sum(b3,x=>x))/sum(b3,x=>x)*100;L.push('Últimos 3 meses vs 3 anteriores: <b class="'+(t>0?'up':'dn')+'">'+(t>0?'▲ +':'▼ ')+fm(Math.abs(t),0)+'%</b> no refugo.')}}
  h+='<div class="p3c"><h4>🔎 Leitura automática</h4>'+(L.length?'<ul class="p3ul">'+L.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<span class="mu">Sem lançamentos no período.</span>')+'</div>';
  try{h+=diag(d)}catch(e){console.warn('Diagnóstico:',e)}
  return h;
}
function tPareto(d){
  const U=d.un,mot=rank(d.R,r=>r.mot,d.vv,14),tot=d.tot.ref||1;let ac=0;const cum=mot.map(e=>(ac+=e.v)/tot*100);
  const cau=rank(d.R,r=>r.causa,d.vv),pl=rank(d.R,r=>plc(r.pl)==='F'?'Fundição':plc(r.pl)==='U'?'Usinagem':plc(r.pl)==='M'?'Fundição na Usinagem':'Outros',d.vv);
  let h='<div class="p3c"><h4>Pareto — motivos de refugo ('+U+') · linha = % acumulado</h4>'+(mot.length?combo({labels:mot.map(e=>e.nome),bars:[{name:'Refugo',color:OR,values:mot.map(e=>e.v)}],unit:U,line:{name:'% acumulado',color:'#cfe0f2',values:cum,max:100,suf:'%'},ref:80,refTxt:'80%',rot:true,h:340}):'<span class="mu">Sem dados.</span>')+'<div class="p3hint">Clique em uma barra para ver clientes e peças daquele motivo.</div><div id="p3det"></div></div>';
  h+='<div class="p3g2"><div class="p3c"><h4>Causa 6M</h4>'+(cau.length?hbar(cau,v=>fm(v,0)+' '+U,tot,TE):'<span class="mu">—</span>')+'</div><div class="p3c"><h4>Por planta</h4>'+(pl.length?hbar(pl,v=>fm(v,0)+' '+U,tot,ST):'<span class="mu">—</span>')+'</div></div>';
  const v80=cum.findIndex(x=>x>=80)+1;if(v80)h+='<div class="p3c"><h4>Regra 80/20</h4><p><b>'+v80+'</b> motivo(s) concentram <b>80%</b> do refugo do período. Priorize ação nesses primeiro.</p></div>';
  return h;
}
function heatTbl(d,key,titulo,lim){
  const items=rank(d.R,key,d.vv,lim).map(e=>e.nome),lb=d.ms.map(G().lblM);
  const M=items.map(nm=>d.ms.map(k=>sum(d.R.filter(r=>r.k===k&&(String(key(r)||'').trim()||'Não informado')===nm),d.vv)));
  const mx=Math.max(1,...M.flat());
  return '<div class="p3c"><h4>'+titulo+'</h4><div class="p3hm"><table><thead><tr><th></th>'+lb.map(l=>'<th>'+esc(l.replace('/20','/'))+'</th>').join('')+'<th>Total</th></tr></thead><tbody>'+items.map((nm,i)=>'<tr><th title="'+esc(nm)+'">'+esc(nm.slice(0,30))+'</th>'+M[i].map((v,j)=>'<td data-r="'+esc(nm)+'" data-k="'+d.ms[j]+'" data-w="'+(titulo.includes('Cliente')?'c':'m')+'" style="--a:'+(v/mx).toFixed(3)+'" class="'+(v>0?'on':'')+'" title="'+esc(nm)+' · '+lb[j]+': '+fm(v,1)+'">'+(v>0?fm(v,v<10?1:0):'')+'</td>').join('')+'<td class="tt">'+fm(sum(M[i],x=>x),0)+'</td></tr>').join('')+'</tbody></table></div></div>';
}
function tHeat(d){return heatTbl(d,r=>r.mot,'Motivo × mês ('+d.un+')',12)+heatTbl(d,r=>r.cli,'Cliente × mês ('+d.un+')',12)+'<div class="p3hint">Quanto mais forte o laranja, maior o valor. Clique numa célula para ver o detalhe.</div><div id="p3det"></div>'}
function pecasLista(d){
  const m=new Map(),add=(cod,nome,cli,f,v)=>{const k=cod||nome;if(!k)return;let e=m.get(k);if(!e){e={cod,nome,cli,ref:0,dev:0,rt:0,ser:d.ms.map(()=>0)};m.set(k,e)}if(nome&&!e.nome)e.nome=nome;e[f]+=v;return e};
  d.R.forEach(r=>{const e=add(r.cod,r.pec,r.cli,'ref',d.vv(r));if(e){const i=d.ms.indexOf(r.k);if(i>=0)e.ser[i]+=d.vv(r)}});
  d.D.forEach(r=>add(r.cod,r.pec,r.cli,'dev',d.vv(r)));
  d.T.forEach(r=>add(r.cod,r.prod,r.cli,'rt',N(r.qtd)));
  const tr=d.tot.ref||1,td=d.tot.dev||1,tt=d.tot.rt||1;
  return [...m.values()].map(e=>{e.sc=(e.ref/tr+e.dev/td+e.rt/tt)/((d.tot.ref>0)+(d.tot.dev>0)+(d.tot.rt>0)||1)*100;const a=e.ser.slice(-3),b=e.ser.slice(-6,-3),sa=sum(a,x=>x),sb=sum(b,x=>x);e.tr=sb>0?(sa-sb)/sb*100:(sa>0?100:0);return e}).sort((x,y)=>y.sc-x.sc);
}
function tPecas(d){
  const q=norm(S.q),L=pecasLista(d).filter(e=>!q||norm(e.cod+' '+e.nome+' '+e.cli).includes(q)).slice(0,40);
  return '<div class="p3c"><h4>Ranking de criticidade das peças</h4><div class="p3hint">Índice = média da participação da peça no refugo, na devolução e no retrabalho do período. Clique numa linha para ver o histórico.</div><input id="p3q" class="p3in" placeholder="Buscar por código, peça ou cliente" value="'+esc(S.q)+'"><div class="tablewrap"><table class="p3t"><thead><tr><th>#</th><th>Peça</th><th>Cliente</th><th>Refugo ('+d.un+')</th><th>Devolução ('+d.un+')</th><th>Retrab. (pç)</th><th>Índice</th><th>12 meses</th><th>Tendência</th></tr></thead><tbody>'+
    L.map((e,i)=>'<tr data-cod="'+esc(e.cod||e.nome)+'"><td>'+(i+1)+'</td><td>'+esc((e.cod?e.cod+' — ':'')+(e.nome||''))+'</td><td>'+esc(e.cli||'')+'</td><td>'+fm(e.ref,d.mt==='qtd'?0:1)+'</td><td>'+fm(e.dev,d.mt==='qtd'?0:1)+'</td><td>'+fm(e.rt)+'</td><td><div class="ib"><i style="width:'+Math.min(100,e.sc*3).toFixed(0)+'%"></i></div>'+fm(e.sc,1)+'%</td><td>'+spark(e.ser,OR)+'</td><td class="'+(e.tr>0?'up':'dn')+'">'+(e.ref>0?(e.tr>0?'▲ +':'▼ ')+fm(Math.abs(e.tr),0)+'%':'—')+'</td></tr>').join('')+(L.length?'':'<tr><td colspan="9" class="mu">Nada encontrado.</td></tr>')+'</tbody></table></div><div id="p3det"></div></div>';
}
function tCli(d){
  const m=new Map(),add=(c,f,v)=>{c=String(c||'').trim()||'Não informado';let e=m.get(c);if(!e){e={nome:c,ref:0,dev:0,rt:0};m.set(c,e)}e[f]+=v};
  d.R.forEach(r=>add(r.cli,'ref',d.vv(r)));d.D.forEach(r=>add(r.cli,'dev',d.vv(r)));d.T.forEach(r=>add(r.cli,'rt',N(r.qtd)));
  const L=[...m.values()].map(e=>{e.t=e.ref+e.dev;return e}).sort((a,b)=>b.t-a.t).slice(0,12),tt=d.tot.ref+d.tot.dev||1;
  return '<div class="p3c"><h4>Clientes — refugo + devolução ('+d.un+')</h4>'+(L.length?combo({labels:L.map(e=>e.nome),stack:true,bars:[{name:'Refugo',color:OR,values:L.map(e=>e.ref)},{name:'Devolução',color:PU,values:L.map(e=>e.dev)}],unit:d.un,rot:true,h:340}):'<span class="mu">Sem dados.</span>')+'</div>'+
   '<div class="p3c"><h4>Tabela por cliente</h4><div class="tablewrap"><table class="p3t"><thead><tr><th>Cliente</th><th>Refugo</th><th>Devolução</th><th>Retrab. (pç)</th><th>% do total</th></tr></thead><tbody>'+L.map(e=>'<tr><td>'+esc(e.nome)+'</td><td>'+fm(e.ref,1)+'</td><td>'+fm(e.dev,1)+'</td><td>'+fm(e.rt)+'</td><td><div class="ib"><i style="width:'+Math.min(100,e.t/tt*100).toFixed(0)+'%"></i></div>'+fm(e.t/tt*100,1)+'%</td></tr>').join('')+'</tbody></table></div></div>';
}
function tCal(d){
  const DS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],dw=DS.map(()=>0),sm=[0,0,0,0,0],dm=Array(31).fill(0);let n=0;
  d.R.forEach(r=>{if(!r.dt)return;const p=r.dt.split('-').map(Number);if(p.length<3)return;const dt=new Date(p[0],p[1]-1,p[2]),v=d.vv(r);dw[dt.getDay()]+=v;sm[Math.min(4,Math.floor((p[2]-1)/7))]+=v;dm[p[2]-1]+=v;n++});
  if(!n)return '<div class="p3c"><span class="mu">Sem lançamentos com data no período.</span></div>';
  const top=dw.indexOf(Math.max(...dw));
  return '<div class="p3g2"><div class="p3c"><h4>Refugo por dia da semana ('+d.un+')</h4>'+combo({labels:DS,bars:[{name:'Refugo',color:OR,values:dw}],unit:d.un,vals:true})+'<p class="p3hint">Dia mais crítico: <b>'+DS[top]+'</b> ('+fm(dw[top]/Math.max(1,sum(dw,x=>x))*100,0)+'% do refugo).</p></div>'+
   '<div class="p3c"><h4>Por semana do mês ('+d.un+')</h4>'+combo({labels:['1–7','8–14','15–21','22–28','29–31'],bars:[{name:'Refugo',color:ST,values:sm}],unit:d.un,vals:true})+'</div></div>'+
   '<div class="p3c"><h4>Por dia do mês ('+d.un+')</h4>'+combo({labels:dm.map((_,i)=>String(i+1)),bars:[{name:'Refugo',color:OR,values:dm}],unit:d.un})+'</div>';
}
/* ---------- detalhes ao clicar ---------- */
function det(html){const e=$('p3det');if(e){e.innerHTML=html;try{e.scrollIntoView({behavior:'smooth',block:'nearest'})}catch(x){}}}
function detMotivo(d,mot){
  const rr=d.R.filter(r=>(String(r.mot||'').trim()||'Não informado')===mot),tot=sum(rr,d.vv);
  const l=(t,a)=>'<div><h5>'+t+'</h5>'+hbar(a,v=>fm(v,0)+' '+d.un,tot,OR)+'</div>';
  det('<div class="p3dt"><h4>'+esc(mot)+' — '+fm(tot,1)+' '+d.un+'</h4><div class="p3g3">'+l('Clientes',rank(rr,r=>r.cli,d.vv,6))+l('Peças',rank(rr,r=>(r.cod?r.cod+' - ':'')+(r.pec||''),d.vv,6))+l('Meses',rank(rr,r=>G().lblM(r.k),d.vv,6))+'</div></div>');
}
function detCel(d,nm,k,w){
  const rr=d.R.filter(r=>r.k===k&&(String((w==='c'?r.cli:r.mot)||'').trim()||'Não informado')===nm),tot=sum(rr,d.vv);
  det('<div class="p3dt"><h4>'+esc(nm)+' · '+G().lblM(k)+' — '+fm(tot,1)+' '+d.un+' ('+rr.length+' lançamento(s))</h4><div class="p3g3"><div><h5>'+(w==='c'?'Motivos':'Clientes')+'</h5>'+hbar(rank(rr,r=>w==='c'?r.mot:r.cli,d.vv,6),v=>fm(v,0)+' '+d.un,tot,OR)+'</div><div><h5>Peças</h5>'+hbar(rank(rr,r=>(r.cod?r.cod+' - ':'')+(r.pec||''),d.vv,6),v=>fm(v,0)+' '+d.un,tot,ST)+'</div></div></div>');
}
function detPeca(d,cod){
  const e=pecasLista(d).find(x=>(x.cod||x.nome)===cod);if(!e)return;
  const rr=d.R.filter(r=>(r.cod||r.pec)===cod);
  det('<div class="p3dt"><h4>'+esc((e.cod?e.cod+' — ':'')+(e.nome||''))+'</h4>'+combo({labels:d.ms.map(G().lblM),bars:[{name:'Refugo',color:OR,values:e.ser}],unit:d.un,vals:true,h:220})+'<div class="p3g3"><div><h5>Motivos</h5>'+hbar(rank(rr,r=>r.mot,d.vv,6),v=>fm(v,0)+' '+d.un,e.ref,OR)+'</div></div></div>');
}

/* ---------- espinha de peixe (Ishikawa 6M) ---------- */
const MS6=[['Mão de obra','#3b82f6'],['Método','#22c55e'],['Máquina','#ff6a1f'],['Material','#a855f7'],['Medição','#eab308'],['Meio ambiente','#14b8a6']];
function fishSvg(o){
  const dk=o.tema!=='lt',tx=dk?'#e8eef4':'#1d2733',mu=dk?'#9fb0c2':'#5b6b7c',bg=dk?'#16202a':'#ffffff',bd=dk?'#2f3f50':'#cfd8e2',rows=o.rows||[],cost=!!o.cost;
  const vq=r=>N(r.qtd),vk=r=>N(r.kgB!=null?r.kgB:r.kg),vr=r=>N(r.rs);
  const tq=sum(rows,vq),tk=sum(rows,vk),tr=sum(rows,vr),id='f'+(++_g);
  const A=MS6.map(([nome,c])=>{const rr=rows.filter(r=>r.causa===nome);return{nome,c,q:sum(rr,vq),k:sum(rr,vk),r:sum(rr,vr),mot:rank(rr,r=>r.mot,vk,3),n:rr.length}});
  const cls=A.reduce((s,a)=>s+a.k,0),sem=tk-cls,semQ=tq-sum(A,a=>a.q);
  const W=1000,H=548,SY=262,money=v=>cost?'R$ '+fm(v):'🔒';
  let s='<svg xmlns="http://www.w3.org/2000/svg" class="p3svg p3fs" viewBox="0 0 '+W+' '+H+'" font-family="Segoe UI,Arial,sans-serif"><defs><linearGradient id="'+id+'s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f0f7"/><stop offset=".5" stop-color="#8da2b8"/><stop offset="1" stop-color="#4a5d72"/></linearGradient><linearGradient id="'+id+'h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c3b4b"/><stop offset=".55" stop-color="#121a23"/><stop offset="1" stop-color="#26323f"/></linearGradient>'+A.map((a,i)=>grad(id+i,a.c)).join('')+'</defs>';
  /* cauda + espinha dorsal + cabeça */
  s+='<polygon points="8,'+(SY-26)+' 52,'+SY+' 8,'+(SY+26)+'" fill="url(#'+id+'s)"/><rect x="40" y="'+(SY-5)+'" width="760" height="10" rx="5" fill="url(#'+id+'s)" stroke="'+bd+'"/>';
  s+='<path d="M790,'+(SY-92)+' H936 Q992,'+(SY-92)+' 992,'+(SY-36)+' V'+(SY+36)+' Q992,'+(SY+92)+' 936,'+(SY+92)+' H790 Z" fill="url(#'+id+'h)" stroke="#ff6a1f" stroke-width="2.5"/>';
  s+='<text x="891" y="'+(SY-60)+'" text-anchor="middle" font-size="13" font-weight="800" fill="#ff9a55" letter-spacing="1.5">PROBLEMA</text><text x="891" y="'+(SY-36)+'" text-anchor="middle" font-size="19" font-weight="900" fill="#f4f8fc">REFUGO</text>'+
     '<text x="891" y="'+(SY-6)+'" text-anchor="middle" font-size="22" font-weight="900" fill="#ffffff">'+fm(tq)+' <tspan font-size="12" font-weight="700" fill="#aebccb">peças</tspan></text>'+
     '<text x="891" y="'+(SY+22)+'" text-anchor="middle" font-size="19" font-weight="900" fill="#ffffff">'+fm(tk,1)+' <tspan font-size="12" font-weight="700" fill="#aebccb">kg</tspan></text><text x="891" y="'+(SY+37)+'" text-anchor="middle" font-size="10" fill="#aebccb">peso bruto fracionado</text>'+
     '<text x="891" y="'+(SY+66)+'" text-anchor="middle" font-size="19" font-weight="900" fill="#ffb27a">'+money(tr)+'</text>';
  /* ossos */
  A.forEach((a,i)=>{
    const top=i<3,col=i%3,cx=(top?150:150)+col*244,bx=cx-95,by=top?6:H-6-86,y0=top?by+86:by,y1=SY,x1=cx+112,sh=tk>0?a.k/tk:0,sw=(3+sh*13).toFixed(1);
    const xAt=y=>cx+(y-y0)*(x1-cx)/(y1-y0);
    s+='<g class="p3m" data-m="'+esc(a.nome)+'" style="cursor:pointer"><line x1="'+cx+'" y1="'+y0+'" x2="'+x1+'" y2="'+y1+'" stroke="url(#'+id+i+')" stroke-width="'+sw+'" stroke-linecap="round"/>';
    a.mot.forEach((m,j)=>{const y=top?y0+34+j*40:y0-34-j*40,x=xAt(y),pc=a.k>0?m.v/a.k*100:0;
      s+='<line x1="'+(x-26)+'" y1="'+y+'" x2="'+x+'" y2="'+y+'" stroke="'+a.c+'" stroke-width="2.2" opacity=".85"/><text x="'+(x-30)+'" y="'+(y-4)+'" text-anchor="end" font-size="11.5" font-weight="700" fill="'+tx+'">'+esc(String(m.nome).slice(0,24))+'</text><text x="'+(x-30)+'" y="'+(y+9)+'" text-anchor="end" font-size="10.5" fill="'+mu+'">'+fm(m.v,1)+' kg · '+fm(pc,0)+'%</text>'});
    s+='<rect x="'+bx+'" y="'+by+'" width="190" height="86" rx="10" fill="'+bg+'" stroke="'+a.c+'" stroke-width="2"/><path d="M'+bx+','+(by+24)+' V'+(by+10)+' Q'+bx+','+by+' '+(bx+10)+','+by+' H'+(bx+180)+' Q'+(bx+190)+','+by+' '+(bx+190)+','+(by+10)+' V'+(by+24)+' Z" fill="url(#'+id+i+')"/>'+
     '<text x="'+(bx+95)+'" y="'+(by+17)+'" text-anchor="middle" font-size="13.5" font-weight="900" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width=".4">'+esc(a.nome.toUpperCase())+'</text>'+
     '<text x="'+(bx+95)+'" y="'+(by+44)+'" text-anchor="middle" font-size="13" font-weight="800" fill="'+tx+'">'+fm(a.q)+' pç · '+fm(a.k,1)+' kg</text>'+
     '<text x="'+(bx+95)+'" y="'+(by+64)+'" text-anchor="middle" font-size="13" font-weight="800" fill="'+a.c+'">'+money(a.r)+'</text><text x="'+(bx+95)+'" y="'+(by+79)+'" text-anchor="middle" font-size="10.5" fill="'+mu+'">'+fm(sh*100,0)+'% do peso</text><title>'+esc(a.nome)+': '+fm(a.q)+' peças, '+fm(a.k,1)+' kg'+(cost?', R$ '+fm(a.r):'')+' — clique para detalhar</title></g>';
  });
  if(sem>0.0001||semQ>0)s+='<text x="12" y="'+(H-6)+'" font-size="11" fill="'+mu+'">Sem classificação 6M: '+fm(semQ)+' pç · '+fm(sem,1)+' kg ('+fm(tk>0?sem/tk*100:0,0)+'%) — classifique os motivos em Cadastro para completar o diagrama.</text>';
  return s+'</svg>';
}
function fishRows(a,b,pl){const PF=pl!=='u',PU=pl!=='f',ms=range(a,b);return G().refAll().filter(r=>ms.includes(r.k)&&(plc(r.pl)==='F'?PF:(plc(r.pl)==='U'||plc(r.pl)==='M')?PU:(PF&&PU)))}
function costOk(){try{return costAccessAllowed()}catch(e){return false}}
function tLing(d){
  const L=window.__ling;if(!L)return '<div class="p3c"><span class="mu">Dados de lingotes indisponíveis.</span></div>';
  const dias=L.dias(),ms=[];for(let m=S.a;m<=S.b&&ms.length<36;m=G().addM(m,1))ms.push(m);
  const li=ms.map(()=>0),re=ms.map(()=>0),nc=ms.map(()=>0);
  dias.forEach((o,dt)=>{const i=ms.indexOf(dt.slice(0,7));if(i<0)return;li[i]+=o.l;re[i]+=o.g;nc[i]+=o.det.length});
  const tl=li.reduce((a,b)=>a+b,0),tr=re.reduce((a,b)=>a+b,0),tn=nc.reduce((a,b)=>a+b,0);
  if(!tl&&!tr)return '<div class="p3c"><span class="mu">Sem lingotes/respingos lançados no período.</span></div>';
  const mk=S.b,cor=[];[...dias.keys()].filter(dt=>dt.slice(0,7)===mk).sort().forEach(dt=>dias.get(dt).det.forEach(c=>cor.push(c)));
  let tp=0,tlR=0,trR=0,tfR=0;const pF=window.__ling.perdaF||(()=>0);dias.forEach((o,dt)=>{if(ms.indexOf(dt.slice(0,7))>=0&&o.p>0){tp+=o.p;tlR+=o.l;trR+=o.g;tfR+=pF(o)}});
  const pm=ms.map(()=>0),lR=ms.map(()=>0),rR=ms.map(()=>0),fR=ms.map(()=>0);dias.forEach((o,dt)=>{const i=ms.indexOf(dt.slice(0,7));if(i>=0&&o.p>0){pm[i]+=o.p;lR[i]+=o.l;rR[i]+=o.g;fR[i]+=pF(o)}});
  const dm=[...dias.keys()].filter(dt=>dt.slice(0,7)===S.b&&dias.get(dt).p>0).sort(),ult=dm[dm.length-1];
  const ren=(tp+tlR+trR+tfR)?tp/(tp+tlR+trR+tfR)*100:0;
  const ag=L.rendPizzaAgg?L.rendPizzaAgg(dias,dt=>ms.indexOf(dt.slice(0,7))>=0):{n:0,cf:0,p:0,l:0,g:0},perdaAg=ag.cf?ag.cf-(ag.p+ag.l+ag.g):0;
  const pizzaHtml=L.rendPizzaHtml?'<div style="display:flex;flex-wrap:wrap;gap:24px;margin-top:16px">'+(ult&&dias.get(ult).cf>0?L.rendPizzaHtml('Dia '+ult.split('-').reverse().join('/')+' — para onde foi a carga fria',{cf:dias.get(ult).cf,p:dias.get(ult).p,l:dias.get(ult).l,g:dias.get(ult).g}):'')+(ag.n?L.rendPizzaHtml('Período ('+ag.n+' dias com carga fria)',ag):'')+'</div>':'';
  const rendHtml=!tp?'<div class="p3c"><h4>Rendimento do forno</h4><span class="mu">Nenhum dia do período tem “Kg fundidos” lançado. Em Lançamento › Boletim de Fusão, lance as corridas ou importe a planilha; o peso vem do TOTAL PANELÕES.</span></div>':'<div class="p3c"><h4>Rendimento do forno — total dos panelões − lingotes − respingos = peso bruto (kg)</h4>'+
    (ult&&window.__ling.rendResumoHtml?window.__ling.rendResumoHtml(ult,dias.get(ult)):'')+pizzaHtml+
    '<div style="margin-top:12px">'+window.__ling.rendEmpilhado(ms.map(m=>G().lblM(m).replace('/20','/')),pm,lR,rR,undefined,undefined,fR)+'</div>'+
    '<h4 style="margin-top:16px">Perdas por mês (% da carga fria)</h4>'+window.__ling.rendPerdas(ms.map(m=>G().lblM(m).replace('/20','/')),pm,lR,rR,undefined,undefined,fR)+
    (dm.length?'<h4 style="margin-top:18px">Por dia — '+G().lblM(S.b)+'</h4>'+window.__ling.rendEmpilhado(dm.map(x=>x.slice(8)),dm.map(x=>dias.get(x).p||0),dm.map(x=>dias.get(x).l),dm.map(x=>dias.get(x).g),undefined,undefined,dm.map(x=>pF(dias.get(x))))+'<h4 style="margin-top:16px">Perdas por dia (% da carga fria)</h4>'+window.__ling.rendPerdas(dm.map(x=>x.slice(8)),dm.map(x=>dias.get(x).p||0),dm.map(x=>dias.get(x).l),dm.map(x=>dias.get(x).g),undefined,undefined,dm.map(x=>pF(dias.get(x)))):'')+
    '<p class="p3hint">Rendimento no período: <b>'+fm(ren,1)+'%</b> da carga fria virou peso bruto de peça; <b>'+fm(100-ren,1)+'%</b> foi lingote, respingo e perda na fusão (carga fria − total dos panelões). Considera só os dias com boletim lançado. O resumo do dia e o gráfico diário são do mês do campo “até”.</p></div>';
  return '<div class="p3kp">'+kpi('Lingotes',fm(tl)+' kg','<small>no período</small>','',OR)+kpi('Respingos',fm(tr)+' kg','<small>no período</small>','',ST)+kpi('Lingotes + respingos',fm(tl+tr)+' kg','<small>'+fm(tn)+' corridas</small>','',BL)+kpi('Média por corrida',tn?fm((tl+tr)/tn,1)+' kg':'—','<small>'+(tn?fm(tl/tn,1)+' lingotes + '+fm(tr/tn,1)+' respingos':'')+'</small>','',GR)+kpi('Rendimento do forno',tp?fm(ren,1)+'%':'—','<small>peso bruto ÷ total fundido</small>','',GR)+kpi('Perda na fusão',ag.cf?fm(perdaAg)+' kg':'—','<small>'+(ag.cf?fm(perdaAg/ag.cf*100,1)+'% da carga fria':'sem carga fria lançada')+'</small>','',OR)+'</div>'+rendHtml+
   '<div class="p3c"><h4>Lingotes e respingos por mês (kg)</h4>'+combo({labels:ms.map(m=>G().lblM(m)),bars:[{name:'Lingotes',color:OR,values:li},{name:'Respingos',color:ST,values:re}],unit:'kg',vals:true})+'</div>'+
   '<div class="p3c"><h4>Por corrida — '+G().lblM(mk)+' (kg)</h4>'+(cor.length?combo({labels:cor.map(c=>String(c[0]).padStart(3,'0')),bars:[{name:'Lingotes',color:OR,values:cor.map(c=>c[1])},{name:'Respingos',color:ST,values:cor.map(c=>c[2])}],unit:'kg',rot:true})+(window.__ling.matTabelaHtml?window.__ling.matTabelaHtml(cor):'')+'<p class="p3hint">Média no mês: <b>'+fm(sum(cor,c=>c[1])/cor.length,1)+' kg</b> de lingotes e <b>'+fm(sum(cor,c=>c[2])/cor.length,1)+' kg</b> de respingos por corrida. O mês exibido é o do campo “até”.</p>':'<span class="mu">Sem corridas neste mês.</span>')+'</div>';
}

function tIns(d){
  let bar='';try{if(typeof insLer==='function'){const mk=Object.keys(insLer().qtd.meses).sort();if(S.im&&mk.indexOf(S.im)<0)S.im='';bar='<div class="p3bar" style="margin-bottom:8px"><label class="p3hint">Mês: <select id="p3im"><option value="">Período do painel ('+G().lblM(S.a)+' a '+G().lblM(S.b)+')</option>'+mk.map(m=>'<option value="'+m+'"'+(S.im===m?' selected':'')+'>'+G().lblM(m)+'</option>').join('')+'</select></label></div>'}}catch(e){}
  return bar+tIns0(d);
}
function tIns0(d){
  if(typeof insLer!=='function')return '<div class="p3c"><span class="mu">Recarregue a página (Ctrl+F5) para carregar os insumos.</span></div>';
  const I=insLer(),it=I.qtd.itens,ms=[];if(S.im)ms.push(S.im);else for(let m=S.a;m<=S.b&&ms.length<36;m=G().addM(m,1))ms.push(m);
  const lb=ms.map(m=>G().lblM(m)),ver=costOk();
  if(!it.length)return '<div class="p3c"><h4>Insumos da fundição</h4><span class="mu">Ainda não há quantidades. Em Cadastro › 🧪 Insumos, leia os arquivos do Boletim de Fusão e informe o valor pago por kg em cada mês.</span></div>';
  const rows=it.map(nm=>{const q=ms.map(m=>(I.qtd.meses[m]||{})[nm]||0),p=ms.map(m=>{const v=(I.preco.v[nm]||{})[m];return v==null?null:+v}),c=ms.map((m,i)=>p[i]==null?0:q[i]*p[i]);
    const tq=q.reduce((a,b)=>a+b,0),tc=c.reduce((a,b)=>a+b,0),semPreco=q.some((x,i)=>x>0&&p[i]==null);return{nome:nm,q,p,c,tq,tc,semPreco}}).filter(x=>x.tq>0);
  if(!rows.length)return '<div class="p3c"><span class="mu">Sem consumo de insumos nos meses do período.</span></div>';
  const tq=rows.reduce((a,x)=>a+x.tq,0),qm=ms.map((m,i)=>rows.reduce((a,x)=>a+x.q[i],0));
  const prodM=ms.map(m=>{try{return insProdKg(m)}catch(e){return 0}}),prodT=prodM.reduce((a,b)=>a+b,0);
  const semP=rows.filter(x=>x.semPreco).map(x=>x.nome);
  let h='';
  if(!ver){
    h+='<div class="p3kp">'+kpi('Consumo total',fm(tq)+' kg','<small>'+rows.length+' materiais no período</small>','',OR)+kpi('Maior consumo',esc(rows.slice().sort((a,b)=>b.tq-a.tq)[0].nome),'<small>'+fm(rows.slice().sort((a,b)=>b.tq-a.tq)[0].tq)+' kg</small>','',BL)+'</div>';
    h+='<div class="p3c"><h4>Consumo por mês (kg)</h4>'+combo({labels:lb,bars:[{name:'Consumo',color:OR,values:qm}],unit:'kg',vals:true})+'</div>';
    h+='<div class="p3c"><h4>Consumo por material (kg)</h4>'+hbar(rows.slice().sort((a,b)=>b.tq-a.tq).map(x=>({nome:x.nome,v:x.tq})).slice(0,14),v=>fm(v)+' kg',tq,OR)+'<div class="p3bar" style="margin-top:8px"><button class="btn secondary" type="button" data-a="cost">🔐 Mostrar valores (R$)</button></div></div>';
    return h;
  }
  const cm=ms.map((m,i)=>rows.reduce((a,x)=>a+x.c[i],0)),tc=cm.reduce((a,b)=>a+b,0),top=rows.slice().sort((a,b)=>b.tc-a.tc)[0];
  const prodC=ms.reduce((a,m,i)=>a+(cm[i]>0?prodM[i]:0),0),rk=prodC?tc/prodC:0;
  const R=v=>'R$ '+fm(v,0),R2=v=>'R$ '+fm(v,2);
  h+='<div class="p3kp">'+kpi('Custo de insumos',R(tc),'<small>'+rows.length+' materiais • '+fm(tq)+' kg</small>',spark(cm,OR),OR)+kpi('R$ por kg fundido',prodC?R2(rk):'—','<small>'+(prodC?'custo ÷ produção dos meses com preço':'sem produção lançada')+'</small>',spark(ms.map((m,i)=>prodM[i]&&cm[i]?cm[i]/prodM[i]:0),GR),GR)+kpi('Maior custo',esc(top.nome),'<small>'+R(top.tc)+(tc?' • '+fm(top.tc/tc*100,0)+'% do total':'')+'</small>','',BL)+kpi('Preço médio',tq&&tc?R2(tc/tq)+'/kg':'—','<small>custo ÷ consumo total</small>','',ST)+'</div>';
  h+='<div class="p3g2"><div class="p3c"><h4>Custo de insumos por mês (R$)</h4>'+combo({labels:lb,bars:[{name:'Custo (R$)',color:OR,values:cm}],unit:'R$',vals:true})+'</div>'+
     '<div class="p3c"><h4>R$ por kg fundido, por mês</h4>'+combo({labels:lb,bars:[{name:'R$/kg fundido',color:GR,values:ms.map((m,i)=>prodM[i]&&cm[i]?+(cm[i]/prodM[i]).toFixed(3):0)}],unit:'R$/kg',vals:true})+'</div></div>';
  h+='<div class="p3g2"><div class="p3c"><h4>Custo por material (R$)</h4>'+hbar(rows.slice().filter(x=>x.tc>0).sort((a,b)=>b.tc-a.tc).slice(0,14).map(x=>({nome:x.nome,v:x.tc})),v=>R(v),tc,OR)+'</div>'+
     '<div class="p3c"><h4>Consumo por material (kg)</h4>'+hbar(rows.slice().sort((a,b)=>b.tq-a.tq).slice(0,14).map(x=>({nome:x.nome,v:x.tq})),v=>fm(v)+' kg',tq,BL)+'</div></div>';
  h+='<div class="p3c"><h4>Resumo por material</h4><div class="tablewrap"><table class="p3t"><thead><tr><th>Material</th><th>Consumo (kg)</th><th>Custo (R$)</th><th>Preço médio (R$/kg)</th><th>% do custo</th></tr></thead><tbody>'+
     rows.slice().sort((a,b)=>b.tc-a.tc||b.tq-a.tq).map(x=>'<tr><td>'+esc(x.nome)+(x.semPreco?' <span title="há meses com consumo sem preço" style="color:#e65100">⚠</span>':'')+'</td><td>'+fm(x.tq,1)+'</td><td>'+(x.tc?fm(x.tc,2):'—')+'</td><td>'+(x.tc?fm(x.tc/x.tq,2):'—')+'</td><td>'+(tc&&x.tc?fm(x.tc/tc*100,1)+'%':'—')+'</td></tr>').join('')+
     '<tr style="font-weight:800"><td>TOTAL</td><td>'+fm(tq,1)+'</td><td>'+fm(tc,2)+'</td><td>'+(tq?fm(tc/tq,2):'—')+'</td><td>100%</td></tr></tbody></table></div>'+
     (semP.length?'<p class="p3hint" style="color:#e65100">⚠ Falta preço em alguns meses de: '+semP.map(esc).join(', ')+'. Material sem preço entra com custo zero — preencha em Cadastro › 🧪 Insumos.</p>':'<p class="p3hint">Valores informados em Cadastro › 🧪 Insumos. Gotas e retornos são metal que volta ao forno; deixe sem preço se não quiser contá-los.</p>')+'</div>';
  return h;
}
function PG(id){return window.programacao?window.programacao.tab(id,{kpi,hbar,fm,esc,combo}):'<div class="p3c"><span class="mu">Recarregue a página (Ctrl+F5) para carregar a programação.</span></div>'}
function PD(id){return window.pedidos?window.pedidos.tab(id,{kpi,hbar,fm,esc,combo}):'<div class="p3c"><span class="mu">Recarregue a página (Ctrl+F5) para carregar os pedidos.</span></div>'}
function tPeixe(d){
  const dk=document.documentElement.getAttribute('data-theme')==='dark';
  return '<div class="p3c"><h4>Espinha de peixe — causa e efeito (6M)</h4><div class="p3hint">O problema é o refugo do período. Cada espinha é um dos 6M, com quantidade, peso bruto fracionado e valor. Nas espinhas menores ficam os principais motivos. Clique em um M para detalhar.</div><div class="p3fish">'+fishSvg({rows:d.R,tema:dk?'dk':'lt',cost:d.cu})+'</div><div class="p3bar" style="margin-top:8px"><button class="btn secondary" type="button" data-a="png">⬇ Baixar imagem (PNG)</button>'+(d.cu?'':'<button class="btn secondary" type="button" data-a="cost">🔐 Mostrar valores (R$)</button>')+'</div><div id="p3det"></div></div>';
}
function detM(d,nm){
  const rr=d.R.filter(r=>r.causa===nm),tk=sum(rr,r=>N(r.kgB!=null?r.kgB:r.kg)),vk=r=>N(r.kgB!=null?r.kgB:r.kg);
  const l=(t,a)=>'<div><h5>'+t+'</h5>'+hbar(a,v=>fm(v,1)+' kg',tk,OR)+'</div>';
  det('<div class="p3dt"><h4>'+esc(nm)+' — '+fm(sum(rr,r=>N(r.qtd)))+' peças · '+fm(tk,1)+' kg'+(d.cu?' · R$ '+fm(sum(rr,r=>N(r.rs))):'')+'</h4><div class="p3g3">'+l('Todos os motivos',rank(rr,r=>r.mot,vk,8))+l('Peças',rank(rr,r=>(r.cod?r.cod+' - ':'')+(r.pec||''),vk,8))+l('Clientes',rank(rr,r=>r.cli,vk,8))+'</div></div>');
}
function pngFish(){
  const sv=document.querySelector('#painel360 .p3fs');if(!sv)return;
  const dk=document.documentElement.getAttribute('data-theme')==='dark',xml=new XMLSerializer().serializeToString(sv),im=new Image(),url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));
  im.onload=()=>{const c=document.createElement('canvas');c.width=2000;c.height=Math.round(2000*548/1000);const x=c.getContext('2d');x.fillStyle=dk?'#0f1720':'#ffffff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>G().baixar(b,'espinha-de-peixe-6M.png'),'image/png')};
  im.onerror=()=>alert('Não foi possível gerar a imagem.');im.src=url;
}
/* ---------- página ---------- */
const CSS='@media(max-width:640px){.p3 .p3bar{display:grid!important;grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr);gap:8px!important;align-items:center}.p3 .p3bar label{grid-column:1}.p3 .p3bar input[type=month]{grid-column:2/-1;width:100%;min-width:0;box-sizing:border-box}.p3 .p3bar select{grid-column:1/-1;width:100%;min-width:0}.p3 .p3bar .btn{grid-column:span 2;width:100%;min-height:42px;padding:8px 6px;font-size:13px}.p3 .p3tabs{display:flex;overflow-x:auto;gap:6px;scrollbar-width:none}.p3 .p3tabs button{flex:0 0 auto;white-space:nowrap}}.p3{--o:#ff6a1f}.p3 .p3bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.p3 .p3bar label{font-size:12px;font-weight:800;color:var(--muted)}.p3 .p3bar input,.p3 .p3bar select,.p3in{border:1px solid var(--border);border-radius:10px;padding:7px 10px;background:var(--card);color:var(--text);font:inherit}.p3in{width:100%;max-width:340px;margin:6px 0 10px}'+
'.p3grp{margin-bottom:6px!important}.p3grp button{font-size:15px!important;padding:10px 18px!important;font-weight:800!important}.p3tabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:12px;padding-bottom:4px}.p3tabs button{white-space:nowrap;border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:999px;padding:8px 15px;font-weight:800;cursor:pointer}.p3tabs button.on{background:linear-gradient(180deg,#ff9a55,#ff6a1f 55%,#d94a08);color:#fff;border-color:transparent;box-shadow:0 4px 14px rgba(255,106,31,.4)}'+
'.p3dg h5{margin:14px 0 4px;font-size:13px;color:#ff6a1f;text-transform:uppercase;letter-spacing:.5px}.p3dg p{margin:5px 0;line-height:1.55;font-size:14px}.p3ki{cursor:pointer}.p3ki:focus-visible{outline:2px solid #ff6a1f}.p3ii{position:absolute;top:8px;right:10px;font-style:normal;font-size:13px;color:var(--muted);opacity:.7}.p3ki:hover .p3ii{opacity:1;color:#ff6a1f}.p3info{margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(255,106,31,.09);border:1px solid rgba(255,106,31,.35);font-size:12px;line-height:1.45;font-weight:500;text-transform:none;letter-spacing:0;cursor:default}.p3k .p3info b{display:block;font-size:13px;font-weight:800;margin:0 0 4px}.p3info p{margin:6px 0 0}.p3info u{text-decoration:none;font-weight:800;color:#ff6a1f}'+
'.p3kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px}.p3k{position:relative;border:1px solid var(--border);border-radius:14px;padding:12px 14px;background:linear-gradient(150deg,rgba(255,255,255,.1),rgba(255,255,255,.02) 40%,rgba(0,0,0,.1)),var(--card);box-shadow:var(--shadow,0 4px 14px rgba(0,0,0,.15)),inset 0 1px 0 rgba(255,255,255,.25);overflow:hidden}.p3k::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--c);box-shadow:0 0 10px var(--c)}'+
'.p3k span{display:block;font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.6px}.p3k b{display:block;font-size:26px;font-weight:900;margin:3px 0}.p3k small{display:block;font-size:11px}.p3sk{margin-top:4px;height:26px}.p3sp{width:100%;height:26px}'+
'.p3g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;margin-bottom:12px}.p3g3{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}'+
'.p3c{border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:12px;background:linear-gradient(150deg,rgba(255,255,255,.08),rgba(255,255,255,.01) 40%),var(--card);box-shadow:var(--shadow,0 4px 14px rgba(0,0,0,.12)),inset 0 1px 0 rgba(255,255,255,.22);min-width:0}.p3g2 .p3c{margin-bottom:0}.p3c h4{margin:0 0 10px;font-size:14px;display:flex;gap:8px;align-items:center}.p3c h4::before{content:"";width:5px;height:16px;border-radius:3px;background:linear-gradient(180deg,#ffb27a,#ff6a1f,#b53a04)}.p3c h5{margin:0 0 6px;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}'+
'.p3svg{width:100%;height:auto;display:block;overflow:visible}.p3svg .gl{stroke:var(--border);stroke-width:1}.p3svg .ax{font-size:11.5px;fill:var(--muted)}.p3svg .vl{font-size:11.5px;font-weight:800;fill:var(--text);paint-order:stroke;stroke:var(--card);stroke-width:3px;stroke-linejoin:round}.p3svg .vl2{font-size:11px;font-weight:800;paint-order:stroke;stroke:var(--card);stroke-width:3px;stroke-linejoin:round}.p3svg .vls{font-size:10.5px;font-weight:800;fill:#fff;paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:2.5px;stroke-linejoin:round;pointer-events:none}.p3svg .bar{cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,.28));transition:opacity .15s}.p3svg .bar:hover{opacity:.82}.p3svg .glow{filter:drop-shadow(0 0 5px currentColor)}'+
'.p3hint{font-size:12px;color:var(--muted);margin:6px 0}.mu{color:var(--muted)}.up{color:#ef4444;font-weight:800}.dn{color:#22c55e;font-weight:800}.p3lg{font-size:12px;color:var(--muted)}.p3lg i{display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--c);margin:0 4px 0 10px}'+
'.p3ul{margin:0;padding-left:18px;line-height:1.7}.hb .hr{display:grid;grid-template-columns:minmax(90px,38%) 1fr auto;gap:8px;align-items:center;margin:5px 0;font-size:12.5px;cursor:default}.hb .hn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hb .ht{height:14px;border-radius:7px;background:rgba(0,0,0,.2);box-shadow:inset 0 1px 3px rgba(0,0,0,.4);overflow:hidden}.hb .ht i{display:block;height:100%;border-radius:7px;background:linear-gradient(180deg,var(--c),color-mix(in srgb,var(--c) 55%,#000));box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}.hb .hv{font-weight:800;white-space:nowrap}.hb small{color:var(--muted);font-weight:600}'+
'.p3hm{overflow:auto}.p3hm table{border-collapse:separate;border-spacing:3px;font-size:11.5px;width:100%}.p3hm th{font-weight:800;text-align:left;padding:3px 6px;white-space:nowrap;color:var(--muted)}.p3hm thead th{text-align:center}.p3hm td{min-width:40px;height:30px;text-align:center;border-radius:6px;background:rgba(127,140,155,.1);cursor:default}.p3hm td.on{background:rgba(255,106,31,calc(.12 + var(--a)*.88));color:#fff;font-weight:800;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,.4)}.p3hm td.on:hover{outline:2px solid #fff}.p3hm td.tt{background:none;font-weight:900;color:var(--text)}'+
'@media(max-width:600px){.p3t{font-size:11.5px}.p3t th,.p3t td{padding:6px 4px!important}}'+
'.p3t tfoot td{border-top:2px solid #ff6a1f;padding:8px}.p3t{width:100%;border-collapse:collapse;font-size:12.5px}.p3t th{text-align:left;padding:8px;background:linear-gradient(180deg,#52657a,#26323f);color:#fff;border-bottom:2px solid #ff6a1f;white-space:nowrap}.p3t td{padding:7px 8px;border-bottom:1px solid var(--border);vertical-align:middle}.p3t tbody tr{cursor:pointer}.p3t tbody tr:hover td{background:rgba(255,106,31,.1)}.ib{display:inline-block;width:60px;height:8px;border-radius:4px;background:rgba(0,0,0,.25);margin-right:6px;vertical-align:middle;overflow:hidden}.ib i{display:block;height:100%;background:linear-gradient(90deg,#ffb27a,#ff6a1f)}.p3t .p3sp{width:84px}'+
'.p3fish{overflow-x:auto}.p3fs{min-width:720px;max-width:1100px;margin:0 auto}.p3m:hover line{filter:brightness(1.2)}.p3dt{margin-top:12px;padding:12px;border:1px dashed var(--border);border-radius:12px;animation:p3in .3s both}@keyframes p3in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media(max-width:820px){.p3g2{grid-template-columns:1fr}.p3k b{font-size:21px}}';
let built=false,SIG='';
/* ---------- metas finas (cliente/peça), projeção, ações da ata e relatório mensal ---------- */
function ymdS(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function mfOk(){try{if(typeof cadastroAccessAllowed==='function'&&!cadastroAccessAllowed()){alert('Para alterar metas, libere o acesso ao Cadastro (senha).');return false}}catch(e){}return true}
function mfStat(real,proj,meta){return real>meta?'bad':proj>meta?'warn':'ok'}
function mfLinhas(){
  const g=G(),k=hk(),Rm=g.refAll().filter(r=>r.k===k),dt=new Date(),dd=dt.getDate(),dm=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate(),f=dm/Math.max(1,dd),M=typeof mfLer==='function'?mfLer():{p:{},c:{}},out=[];
  Object.keys(M.c||{}).forEach(n=>{const real=sum(Rm.filter(r=>r.cli===n),r=>N(r.kg)),meta=N(M.c[n]);out.push({t:'c',n,meta,real,proj:real*f})});
  Object.keys(M.p||{}).forEach(n=>{const real=sum(Rm.filter(r=>r.cod===n),r=>N(r.kg)),meta=N(M.p[n]);out.push({t:'p',n,meta,real,proj:real*f})});
  return out;
}
window.__mfAlertas=function(){try{return mfLinhas().filter(x=>x.meta>0&&x.proj>x.meta).map(x=>(x.t==='c'?'Cliente ':'Peça ')+x.n+': '+(x.real>x.meta?'já passou':'vai passar')+' a meta de '+fm(x.meta,0)+' kg no mês (realizado '+fm(x.real,0)+' kg, projeção '+fm(x.proj,0)+' kg).')}catch(e){return[]}};
function tMetas(d){
  const g=G(),k=hk(),R0=g.refAll(),dt=new Date(),dd=dt.getDate(),dm=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate(),f=dm/Math.max(1,dd);
  const mt=g.metricasMes(k,R0,g.devAll()),kgF=mt.kgF,projF=kgF*f,prod=mt.prod,perc=mt.perc,mk=(typeof meta!=='undefined'&&meta)?N(meta.kg):0,mp=(typeof meta!=='undefined'&&meta)?N(meta.perc):0;
  let h='<div class="p3c"><h4>📈 Projeção de fechamento — '+g.lblM(k)+' (Fundição)</h4><div class="p3hint">Projeção simples: ritmo do mês até hoje ('+dd+' de '+dm+' dias) mantido até o fim do mês. Usa o tipo de peso selecionado.</div><div class="p3kp">'+
    kpi('Refugo realizado',fm(kgF,1)+' kg','<small class="mu">até hoje</small>')+
    kpi('Projeção do mês',fm(projF,1)+' kg',mk>0?'<small class="'+(projF>mk?'up':'dn')+'">meta '+fm(mk,0)+' kg · '+(projF>mk?'acima':'dentro')+'</small>':'<small class="mu">sem meta em kg (Cadastro › Metas)</small>')+
    kpi('% refugo atual',perc==null?'—':fm(perc,2)+'%',mp>0?'<small class="'+(perc!=null&&perc>mp?'up':'dn')+'">meta '+fm(mp,2)+'%</small>':'<small class="mu">sem meta em %</small>')+
    (perc!=null&&mp>0&&prod>0?kpi('Folga até a meta de %',fm(mp*prod*f/100-projF,0)+' kg','<small class="mu">no ritmo atual de produção</small>'):'')+'</div></div>';
  const M=typeof mfLer==='function'?mfLer():{p:{},c:{}},L=mfLinhas(),cl=[...new Set(R0.map(r=>r.cli))].filter(Boolean).sort(),pc=new Map();R0.forEach(r=>{if(r.cod&&!pc.has(r.cod))pc.set(r.cod,r.pec)});
  h+='<div class="p3c"><h4>🎯 Metas por cliente e por peça (kg de refugo por mês)</h4><div class="p3hint">Defina um limite mensal. O status usa o realizado e a projeção do mês atual. Alterar exige acesso ao Cadastro.</div>'+
    '<div class="p3bar"><select id="mfTipo"><option value="c">Cliente</option><option value="p">Peça (código)</option></select><input id="mfNome" class="p3in" style="max-width:280px" list="mfLista" placeholder="Cliente ou código da peça"><datalist id="mfLista">'+cl.map(x=>'<option value="'+esc(x)+'">').join('')+[...pc].slice(0,2000).map(x=>'<option value="'+esc(x[0])+'" label="'+esc(x[1])+'">').join('')+'</datalist><input id="mfVal" class="p3in" style="max-width:130px" type="number" min="0" step="any" placeholder="Meta kg/mês"><button type="button" class="btn secondary" data-mf="add">Adicionar</button></div>'+
    '<div class="tablewrap"><table class="p3t"><thead><tr><th>Tipo</th><th>Cliente / peça</th><th>Meta (kg/mês)</th><th>Realizado</th><th>Projeção</th><th>Status</th><th></th></tr></thead><tbody>'+
    L.map(x=>{const st=x.meta>0?mfStat(x.real,x.proj,x.meta):'none';return '<tr><td>'+(x.t==='c'?'Cliente':'Peça')+'</td><td>'+esc(x.n)+(x.t==='p'&&pc.get(x.n)?' <span class="mu">'+esc(pc.get(x.n))+'</span>':'')+'</td><td><input class="p3in" style="width:100px" type="number" min="0" step="any" data-mfi="1" data-t="'+x.t+'" data-n="'+esc(x.n)+'" value="'+x.meta+'"></td><td>'+fm(x.real,1)+'</td><td>'+fm(x.proj,1)+'</td><td class="'+(st==='ok'?'dn':st==='none'?'':'up')+'">'+(st==='ok'?'✔ dentro':st==='warn'?'⚠ vai passar':st==='bad'?'▲ passou':'—')+'</td><td><button type="button" class="btn secondary" data-mf="del" data-t="'+x.t+'" data-n="'+esc(x.n)+'">✕</button></td></tr>'}).join('')+(L.length?'':'<tr><td colspan="7" class="mu">Nenhuma meta definida ainda.</td></tr>')+'</tbody></table></div></div>';
  const Rm=R0.filter(r=>r.k===k),top=(key,def)=>rank(Rm,key,r=>N(r.kg),8).map(e=>{const m=N((def||{})[e.nome]);return{nome:e.nome,v:e.v,m}});
  h+='<div class="p3g2"><div class="p3c"><h4>Maiores clientes no mês (kg)</h4>'+hbar(top(r=>r.cli),v=>fm(v,1),0,OR)+'</div><div class="p3c"><h4>Maiores peças no mês (kg)</h4>'+hbar(rank(Rm,r=>r.cod||r.pec,r=>N(r.kg),8),v=>fm(v,1),0,OR)+'</div></div>';
  return h;
}
function acAlvoMatch(alvo){const n=norm(alvo);return r=>norm(r.mot).includes(n)||norm(r.cod)===n||norm(r.pec).includes(n)||norm(r.cli).includes(n)}
function acAvalia(m,x,R0){
  if(!x.alvo)return null;const ref=String(x.prazo||m.data||'').slice(0,10);if(!ref)return null;
  const hoje=ymdS(new Date()),mt=acAlvoMatch(x.alvo),add=(s,n)=>{const p=s.split('-'),dt=new Date(+p[0],+p[1]-1,+p[2]+n);return ymdS(dt)};
  const diff=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
  const A=R0.filter(r=>r.dt&&mt(r));
  if(ref>hoje)return{ref,st:'aguarda',txt:'⏳ Aguardando o prazo ('+ref.split('-').reverse().join('/')+')'};
  const ini=add(ref,-90),fim=ref>=add(hoje,-90)?hoje:add(ref,90),db=90,da=Math.max(1,diff(ref,fim));
  const kb=sum(A.filter(r=>r.dt>=ini&&r.dt<ref),r=>N(r.kg)),ka=sum(A.filter(r=>r.dt>=ref&&r.dt<=fim),r=>N(r.kg)),rb=kb/db*30,ra=ka/da*30,ch=rb>0?(ra-rb)/rb*100:null;
  let st,txt;if(da<14){st='acomp';txt='🔎 Em acompanhamento (só '+da+' dia(s) depois do prazo)'}else if(rb===0&&ra===0){st='sem';txt='— Alvo sem lançamentos no período'}else if(ch==null){st='piorou';txt='▲ Alvo passou a ter refugo (antes não tinha)'}else if(ch<=-10){st='ok';txt='✅ Eficaz: queda de '+fm(Math.abs(ch),0)+'%'}else if(ch>=10){st='piorou';txt='▲ Piorou: alta de '+fm(ch,0)+'%'}else{st='neutro';txt='➖ Sem efeito claro ('+(ch>=0?'+':'')+fm(ch,0)+'%)'}
  return{ref,st,txt,rb,ra,ch,db,da};
}
function acSvg(vals,labs,mi){
  const W=cwid(),H=150,pl=8,pb=26,pt=18,n=vals.length,bw=(W-pl*2)/n,mx=Math.max(1,...vals);let s='<svg viewBox="0 0 '+W+' '+H+'" class="p3svg" style="width:100%;max-width:'+W+'px">';
  vals.forEach((v,i)=>{const h=(H-pb-pt)*v/mx,x=pl+i*bw+bw*.15,y=H-pb-h;s+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+(bw*.7).toFixed(1)+'" height="'+Math.max(0,h).toFixed(1)+'" fill="'+(i>=mi&&mi>=0?GR:OR)+'" rx="2"/>'+(v>0?'<text x="'+(x+bw*.35).toFixed(1)+'" y="'+(y-3).toFixed(1)+'" text-anchor="middle" font-size="'+(bw<30?9:11)+'" fill="currentColor">'+fm(v,v<10?1:0)+'</text>':'')+'<text x="'+(x+bw*.35).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle" font-size="'+(bw<30?8:10)+'" fill="currentColor" opacity=".7">'+esc(labs[i])+'</text>'});
  if(mi>=0)s+='<line x1="'+(pl+mi*bw).toFixed(1)+'" x2="'+(pl+mi*bw).toFixed(1)+'" y1="4" y2="'+(H-pb)+'" stroke="#888" stroke-dasharray="4 3"/><text x="'+(pl+mi*bw+3).toFixed(1)+'" y="12" font-size="10" fill="currentColor">ação ▸</text>';
  return s+'</svg>';
}
function acoesAbertas(){const hoje=ymdS(new Date()),o=[];(window.reunioes||[]).forEach(m=>(m.acoes||[]).forEach(x=>{if(x&&x.acao&&x.status!=='Concluída')o.push({m,x,venc:!!(x.prazo&&String(x.prazo).slice(0,10)<hoje)})}));return o}
window.__acVencidas=function(){try{return acoesAbertas().filter(a=>a.venc).map(a=>a.x.acao+(a.x.resp?' ('+a.x.resp+')':'')+' — prazo '+String(a.x.prazo).slice(0,10).split('-').reverse().join('/'))}catch(e){return[]}};
function tAcoes(d){
  const g=G(),R0=g.refAll(),L=[];(window.reunioes||[]).forEach(m=>(m.acoes||[]).forEach(x=>{if(x&&x.acao)L.push({m,x})}));
  L.sort((a,b)=>String(b.x.prazo||b.m.data).localeCompare(String(a.x.prazo||a.m.data)));
  const ab=acoesAbertas(),ev=ab.filter(a=>a.venc).length,av=L.map(a=>acAvalia(a.m,a.x,R0)),ef=av.filter(a=>a&&a.st==='ok').length,ac=av.filter(a=>a).length;
  let h='<div class="p3c"><h4>✅ Ações da ata × resultado no refugo</h4><div class="p3hint">Para cada ação com <b>alvo</b> preenchido na ata, compara o refugo do alvo (motivo, peça ou cliente) nos 90 dias antes e depois do prazo, em kg por 30 dias. Eficaz = queda de 10% ou mais. No gráfico, as barras verdes são os meses a partir do prazo.</div><div class="p3kp">'+
    kpi('Ações cadastradas',String(L.length),'<small class="mu">em '+(window.reunioes||[]).length+' ata(s)</small>')+kpi('Abertas',String(ab.length),'<small class="'+(ev?'up':'mu')+'">'+ev+' vencida(s)</small>')+kpi('Eficazes',String(ef),'<small class="mu">de '+ac+' avaliada(s)</small>')+'</div></div>';
  if(!L.length)return h+'<div class="p3c"><span class="mu">Nenhuma ação registrada nas atas ainda.</span></div>';
  const m12=g.addM(hk(),-11),ms=[];for(let i=0;i<12;i++)ms.push(g.addM(m12,i));
  L.slice(0,16).forEach((a,i)=>{const v=av[i],x=a.x,mt=x.alvo?acAlvoMatch(x.alvo):null,vals=mt?ms.map(k=>sum(R0.filter(r=>r.k===k&&mt(r)),r=>N(r.kg))):null,refK=v?v.ref.slice(0,7):'',mi=ms.indexOf(refK);
    h+='<div class="p3c"><h4>'+esc(x.acao)+'</h4><div class="p3hint">Ata '+esc(a.m.num||'')+' · '+String(a.m.data||'').split('-').reverse().join('/')+' · resp.: '+esc(x.resp||'—')+' · prazo: '+(x.prazo?String(x.prazo).slice(0,10).split('-').reverse().join('/'):'—')+' · status: <b>'+esc(x.status||'')+'</b>'+(x.alvo?' · alvo: <b>'+esc(x.alvo)+'</b>':'')+'</div>'+
      (v?'<p><b>'+v.txt+'</b>'+(v.rb!=null&&v.st!=='aguarda'?' <span class="mu">(antes '+fm(v.rb,1)+' kg/30d → depois '+fm(v.ra,1)+' kg/30d)</span>':'')+'</p>':'<p class="mu">Preencha o <b>alvo</b> e o prazo na ata para acompanhar o efeito no refugo.</p>')+(vals&&vals.some(q=>q>0)?acSvg(vals,ms.map(k=>k.slice(5,7)+'/'+k.slice(2,4)),mi):'')+'</div>'});
  if(L.length>16)h+='<div class="p3c"><span class="mu">Mostrando as 16 ações mais recentes de '+L.length+'.</span></div>';
  return h;
}

function imprimirPainel(){
  let st=document.getElementById('p3printcss');
  if(!st){st=document.createElement('style');st.id='p3printcss';
  st.textContent='@media print{@page{size:A4 landscape;margin:8mm}body.p3print{background:#fff!important}body.p3print .page{display:none!important}body.p3print #painel360{display:block!important;animation:none!important;--text:#111;--muted:#555;--card:#fff;--border:#d0d5dd;--bg:#fff;--shadow:none;color:#111;background:#fff}body.p3print #painel360 *{text-shadow:none!important;box-shadow:none!important}body.p3print #painel360 .p3bar,body.p3print #painel360 .p3grp,body.p3print #painel360 .dbSub,body.p3print #painel360 button{display:none!important}body.p3print #painel360 .p3c,body.p3print #painel360 .p3p{break-inside:avoid}body.p3print #relatorio,body.p3print #securityModal,body.p3print .sidebar,body.p3print .topbar,body.p3print #siteGate,body.p3print .mobile-menu-btn{display:none!important}body.p3print .main{width:100%}body.p3print #painel360 .p3c,body.p3print #painel360 .p3p,body.p3print #painel360 .p3k,body.p3print #painel360 table,body.p3print #painel360 .tablewrap{background:#fff!important;border-color:#cfd5dc!important}body.p3print #painel360 *:not(svg):not(svg *):not(.bar):not(.p3th){color:#111!important}body.p3print #painel360 .hint,body.p3print #painel360 .sub,body.p3print #painel360 small{color:#555!important}body.p3print #painel360 th{background:#e8edf2!important;color:#111!important}body.p3print #painel360 text{fill:#222!important}body.p3print .wrap{padding:0;max-width:none}}';
  document.head.appendChild(st)}
  const rt=document.documentElement,tema=rt.getAttribute('data-theme');
  rt.setAttribute('data-theme','light');document.body.classList.add('p3print');
  const volta=()=>{document.body.classList.remove('p3print');if(tema==null)rt.removeAttribute('data-theme');else rt.setAttribute('data-theme',tema)};
  window.addEventListener('afterprint',function f(){window.removeEventListener('afterprint',f);volta()});
  setTimeout(()=>{try{window.print()}catch(e){}setTimeout(volta,60000)},300);
}
function relMensal(mes){
  const g=G(),sv={a:S.a,b:S.b,pl:S.pl,mt:S.mt};let dm,d6;
  try{S.pl='ab';S.mt='kg';S.a=S.b=mes;dm=dados();S.a=g.addM(mes,-5);S.b=mes;d6=dados()}catch(e){console.error(e);alert('Não foi possível montar o relatório.');return}finally{S.a=sv.a;S.b=sv.b;S.pl=sv.pl;S.mt=sv.mt}
  const lb=d6.ms.map(g.lblM),U='kg',hoje=new Date().toLocaleDateString('pt-BR');
  let h='<div class="p3rh"><h2>Relatório mensal de refugos — '+g.lblM(mes)+'</h2><span>Metal Indianápolis · gerado em '+hoje+' · peso: '+((typeof PESO_CURTO!=='undefined'&&PESO_CURTO[pesoTipo()])||pesoTipo())+'</span></div>';
  h+='<div class="p3kp">'+kpi('Refugo (kg)',fm(dm.tot.ref,1),delta(dm.tot.ref,dm.prev.ref),spark(d6.ref,OR))+(dm.tot.perc!=null?kpi('% refugo Fundição',fm(dm.tot.perc,2)+'%',delta(dm.tot.perc,dm.prev.perc)+(typeof meta!=='undefined'&&meta&&meta.perc>0?'<small class="'+(dm.tot.perc>meta.perc?'up':'dn')+'"> · meta '+fm(meta.perc,1)+'%</small>':''),spark(d6.perc.map(N),RD),RD):'')+
    kpi('Retrabalho (peças)',fm(dm.tot.rt),delta(dm.tot.rt,dm.prev.rt),spark(d6.rtq,BL),BL)+kpi('Devolução procedente (kg)',fm(dm.tot.dev,1),delta(dm.tot.dev,dm.prev.dev),spark(d6.dev,PU),PU)+(dm.tot.ppm!=null?kpi('PPM de devolução',fm(dm.tot.ppm,0),delta(dm.tot.ppm,dm.prev.ppm),spark(d6.ppm.map(N),YL),YL):'')+(dm.cu?kpi('Custo da não qualidade','R$ '+fm(dm.tot.rs),delta(dm.tot.rs,dm.prev.rs),spark(d6.cus,RD),RD):'')+'</div>';
  const mm=(cls)=>d6.ms.map(k=>sum(d6.R.filter(r=>r.k===k&&plc(r.pl)===cls),d6.vv)),mF=mm('F'),mN=mm('M');
  h+='<div class="p3g2"><div class="p3c"><h4>Refugo mensal (últimos 6 meses)</h4>'+combo({labels:lb,bars:[{name:'Refugo (kg)',color:OR,values:d6.ref}],unit:U,vals:true})+'</div><div class="p3c"><h4>Montante: refugo + devolução (kg)</h4>'+combo({labels:lb,stack:true,bars:[{name:'Refugo Fundição',color:OR,values:mF},{name:'Refugo Fund. na Usinagem',color:YL,values:mN},{name:'Devolução',color:PU,values:d6.dev}],unit:U,vals:true})+'<div class="p3lg"><i style="--c:'+OR+'"></i>Fundição <i style="--c:'+YL+'"></i>Fund. na Usinagem <i style="--c:'+PU+'"></i>Devolução</div></div></div>';
  const t=dm.tot.ref||1;
  h+='<div class="p3g2"><div class="p3c"><h4>Principais motivos</h4>'+hbar(rank(dm.R,r=>r.mot,dm.vv,6),v=>fm(v,1),t,OR)+'</div><div class="p3c"><h4>Principais clientes</h4>'+hbar(rank(dm.R,r=>r.cli,dm.vv,6),v=>fm(v,1),t,BL)+'</div></div>';
  const pl=pecasLista(dm).slice(0,6);
  h+='<div class="p3c"><h4>Peças mais críticas do mês</h4><div class="tablewrap"><table class="p3t"><thead><tr><th>Peça</th><th>Cliente</th><th>Refugo (kg)</th><th>Devolução (kg)</th><th>Retrab. (pç)</th></tr></thead><tbody>'+pl.map(e=>'<tr><td>'+esc((e.cod?e.cod+' — ':'')+(e.nome||''))+'</td><td>'+esc(e.cli||'')+'</td><td>'+fm(e.ref,1)+'</td><td>'+fm(e.dev,1)+'</td><td>'+fm(e.rt)+'</td></tr>').join('')+(pl.length?'':'<tr><td colspan="5" class="mu">Sem dados.</td></tr>')+'</tbody></table></div></div>';
  const ab=acoesAbertas();
  h+='<div class="p3c"><h4>Ações em aberto</h4>'+(ab.length?'<ul class="p3ul">'+ab.slice(0,12).map(a=>'<li>'+(a.venc?'<b class="up">VENCIDA · </b>':'')+esc(a.x.acao)+' — '+esc(a.x.resp||'sem responsável')+(a.x.prazo?' · prazo '+String(a.x.prazo).slice(0,10).split('-').reverse().join('/'):'')+'</li>').join('')+'</ul>':'<span class="mu">Nenhuma ação em aberto.</span>')+'</div>';
  try{h+=diag(dm)}catch(e){}
  let box=$('p3rel');if(box)box.remove();box=document.createElement('div');box.id='p3rel';
  box.innerHTML='<div class="p3rbar"><button type="button" class="p3rb1" id="p3relPrint">🖨 Imprimir / salvar em PDF</button><button type="button" id="p3relClose">✕ Fechar</button></div><div class="p3 p3rbody">'+h+'</div>';
  box.querySelectorAll('#p3dgcp,.p3kp .p3info').forEach(x=>x.remove());
  let st=$('p3relcss');if(st)st.remove();st=document.createElement('style');st.id='p3relcss';
  st.textContent='#p3rel{position:fixed;inset:0;z-index:100000;overflow:auto;background:#fff;color:#111;--text:#111;--muted:#555;--card:#fff;--border:#d0d5dd;--shadow:none;--bg:#fff;padding:14px 16px}#p3rel *{text-shadow:none}#p3rel .p3rbar{display:flex;gap:8px;margin-bottom:12px;position:sticky;top:0;background:#fff;padding:6px 0;z-index:2}#p3rel .p3rbar button{border:1px solid #ccc;background:#f4f4f4;color:#111;border-radius:8px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer}#p3rel .p3rbar .p3rb1{background:#ff6a1f;color:#fff;border-color:#ff6a1f}#p3rel .p3c{background:#fff!important;color:#111!important;border:1px solid #d0d5dd!important;box-shadow:none!important}#p3rel .p3rbody{max-width:1100px;margin:0 auto;--text:#111;--muted:#555;--card:#fff;--border:#d0d5dd;--shadow:none;color:#111}#p3rel .p3k{background:#fff!important;box-shadow:none!important;color:#111!important}#p3rel .p3k b,#p3rel .p3t td,#p3rel li,#p3rel p,#p3rel h4,#p3rel h5,#p3rel .hn,#p3rel .hv{color:#111!important}#p3rel .p3t th{color:#fff!important}.p3rh{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;margin-bottom:12px;border-bottom:3px solid #ff6a1f;padding-bottom:6px}.p3rh h2{margin:0;color:#111}@media print{html,html body.p3relmode,body.p3relmode{background:#fff!important}html:has(body.p3relmode){color-scheme:light!important;background:#fff!important}body.p3relmode::before,body.p3relmode::after{display:none!important}body.p3relmode>*:not(#p3rel){display:none!important}body.p3relmode #p3rel{position:static!important;overflow:visible!important;padding:0!important;display:block!important}#p3rel .p3rbar{display:none!important}#p3rel .p3c{break-inside:avoid}}';
  document.head.appendChild(st);document.body.appendChild(box);
  const fim=()=>{document.body.classList.remove('p3relmode');const b=$('p3rel');if(b)b.remove();document.body.style.overflow=''};
  document.body.style.overflow='hidden';
  $('p3relClose').onclick=fim;
  $('p3relPrint').onclick=()=>{document.body.classList.add('p3relmode');setTimeout(()=>{try{window.print()}catch(e){}setTimeout(()=>document.body.classList.remove('p3relmode'),500)},100)};
}
function build(){
  if(built||$('painel360'))return;built=true;
  const st=document.createElement('style');st.id='p3css';st.textContent=CSS;document.head.appendChild(st);
  const sec=document.createElement('section');sec.id='painel360';sec.className='page p3';
  const host=$('dashboardQtd');if(!host||!host.parentNode)return;host.parentNode.insertBefore(sec,host.nextSibling);
  document.querySelectorAll('.tab[data-page="dashboardQtd"]').forEach(b=>{const n=document.createElement('button');n.className='tab';n.dataset.page='painel360';n.type='button';n.innerHTML='📊 &nbsp; Painel 360';n.addEventListener('click',e=>{e.preventDefault();navigate('painel360');setTimeout(()=>render(true),60)});b.parentNode.insertBefore(n,b.nextSibling)});
  sec.addEventListener('click',onClick);sec.addEventListener('change',onChange);sec.addEventListener('input',onInput);
}
let _lw=cwid();window.addEventListener('resize',function(){clearTimeout(window.__p3rs);window.__p3rs=setTimeout(function(){const w=cwid();if(Math.abs(w-_lw)>=30){_lw=w;try{render(true)}catch(e){}}},250)});
function render(force){
  const sec=$('painel360');if(!sec||!sec.classList.contains('active'))return;
  let sig='';try{sig=[Array.isArray(data)?data.length:0,pesoTipo(),window.devDados?window.devDados().length:0,(typeof rtLoad==='function'?rtLoad().length:0),S.a,S.b,S.pl,S.mt,S.tab,(typeof mfLer==='function'?mfLer().ts:0),(window.reunioes||[]).length,window.__ling?window.__ling.sig():'',(typeof insLer==='function'?(()=>{const q=insLer();return q.qtd.em+'-'+q.preco.em})():'')].join('|')}catch(e){}
  if(!force&&sig===SIG&&sec.firstChild)return;
  if(!force&&S.tab==='rfund'&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#rfTab'))return;/* não refaz a tela enquanto você edita o relatório */
  SIG=sig;
  const g=G();let d;try{d=dados()}catch(e){console.error(e);sec.innerHTML='<div class="p3c">Não foi possível montar o painel.</div>';return}
  const pesoOpts=['bruto','liquido','usinado'].map(t=>'<option value="'+t+'"'+(pesoTipo()===t?' selected':'')+'>'+((typeof PESO_CURTO!=='undefined'&&PESO_CURTO[t])||t)+'</option>').join('');
  const f=document.activeElement&&document.activeElement.id==='p3q';
  let h=(window.__dbSubHtml?window.__dbSubHtml('painel360'):'')+'<div class="p3bar"><label>De</label><input type="month" id="p3a" value="'+S.a+'"><label>até</label><input type="month" id="p3b" value="'+S.b+'"><select id="p3pl"><option value="ab"'+(S.pl==='ab'?' selected':'')+'>Fundição + Usinagem</option><option value="f"'+(S.pl==='f'?' selected':'')+'>Só Fundição</option><option value="u"'+(S.pl==='u'?' selected':'')+'>Só Usinagem</option></select><select id="p3mt"><option value="kg"'+(S.mt==='kg'?' selected':'')+'>Peso (kg)</option><option value="qtd"'+(S.mt==='qtd'?' selected':'')+'>Quantidade (peças)</option></select><select id="p3pe" title="Tipo de peso">'+pesoOpts+'</select><button class="btn secondary" type="button" data-a="m6">Últimos 6 meses</button><button class="btn secondary" type="button" data-a="m12">12 meses</button><button class="btn secondary" type="button" data-a="ano">Ano atual</button><button class="btn primary" type="button" data-a="pdf">🖨 Imprimir / PDF</button></div>';
  const gAt=grpDe(S.tab),gDef=GRUPOS.find(g=>g[0]===gAt);
  h+='<div class="p3tabs p3grp">'+GRUPOS.map(g=>'<button type="button" data-g="'+g[0]+'" class="'+(g[0]===gAt?'on':'')+'">'+g[1]+'</button>').join('')+'</div>';
  h+='<div class="p3tabs">'+TABS.filter(t=>gDef[2].includes(t[0])).map(t=>'<button type="button" data-t="'+t[0]+'" class="'+(S.tab===t[0]?'on':'')+'">'+t[1]+'</button>').join('')+'</div>';
  h+={exec:tExec,pareto:tPareto,heat:tHeat,pecas:tPecas,cli:tCli,cal:tCal,peixe:tPeixe,ling:tLing,ins:tIns,pgocup:()=>PG('pgocup'),pgfus:()=>PG('pgfus'),pgimp:()=>PG('pgimp'),pdres:()=>PD('pdres'),pdcli:()=>PD('pdcli'),pdrisco:()=>PD('pdrisco'),pdimp:()=>PD('pdimp'),rfund:()=>window.relFund?relFund.tabHtml():'<div class="p3c">Recarregue a página (Ctrl+F5) para carregar o relatório de fundição.</div>',metas:tMetas,acoes:tAcoes}[S.tab](d);
  sec.innerHTML=h;sec._d=d;
  if(S.tab==='rfund'&&window.relFund){try{relFund.ligarTab()}catch(e){console.error(e)}}
  if(f){const q=$('p3q');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}
}
function onClick(e){
  const sec=$('painel360'),d=sec._d;
  const mf=e.target.closest('[data-mf]');if(mf){
    if(!mfOk())return;const M=mfLer();
    if(mf.dataset.mf==='add'){const t=$('mfTipo').value,n=String($('mfNome').value||'').trim(),v=parseFloat($('mfVal').value);if(!n||!(v>=0)){alert('Informe o cliente ou o código da peça e a meta em kg.');return}(t==='c'?M.c:M.p)[n]=v}
    else if(mf.dataset.mf==='del'){if(!confirm('Remover esta meta?'))return;delete (mf.dataset.t==='c'?M.c:M.p)[mf.dataset.n]}
    mfGravar(M);render(true);return}
  const gb=e.target.closest('[data-g]');if(gb){const g=GRUPOS.find(x=>x[0]===gb.dataset.g);if(g&&grpDe(S.tab)!==g[0]){S.lt=S.lt||{};S.lt[grpDe(S.tab)]=S.tab;S.tab=(S.lt[g[0]]&&g[2].includes(S.lt[g[0]]))?S.lt[g[0]]:g[2][0];save();render(true)}return}
  const t=e.target.closest('[data-t]');if(t){S.tab=t.dataset.t;save();render(true);return}
  const a=e.target.closest('[data-a]');if(a){const k=a.dataset.a,h=hk();if(k==='m6'){S.b=h;S.a=G().addM(h,-5)}else if(k==='m12'){S.b=h;S.a=G().addM(h,-11)}else if(k==='ano'){S.a=h.slice(0,4)+'-01';S.b=h}else if(k==='pdf'){imprimirPainel();return}else if(k==='rel'){relMensal(S.b);return}else if(k==='rf'){if(window.relFund)relFund.setMes(S.b);S.tab='rfund';save();render(true);return}else if(k==='png'){pngFish();return}else if(k==='cost'){try{toggleCostAccess()}catch(x){}setTimeout(()=>render(true),400);return}save();render(true);return}
  const mm=e.target.closest('.p3m');if(mm){detM(d,mm.dataset.m);return}
  const bar=e.target.closest('rect.bar');if(bar&&S.tab==='pareto'){const mot=rank(d.R,r=>r.mot,d.vv,14)[+bar.dataset.i];if(mot)detMotivo(d,mot.nome);return}
  const c=e.target.closest('.p3hm td.on');if(c){detCel(d,c.dataset.r,c.dataset.k,c.dataset.w);return}
  const r=e.target.closest('.p3t tbody tr[data-cod]');if(r){detPeca(d,r.dataset.cod)}
}
function onChange(e){const id=e.target.id;if(e.target.dataset&&e.target.dataset.mfi){if(!mfOk()){render(true);return}const M=mfLer(),v=parseFloat(e.target.value);if(v>=0){(e.target.dataset.t==='c'?M.c:M.p)[e.target.dataset.n]=v;mfGravar(M)}render(true);return}if(id==='p3a'&&e.target.value){S.a=e.target.value;if(S.a>S.b)S.b=S.a}else if(id==='p3b'&&e.target.value){S.b=e.target.value;if(S.b<S.a)S.a=S.b}else if(id==='p3im'){S.im=e.target.value}else if(id==='p3pl')S.pl=e.target.value;else if(id==='p3mt')S.mt=e.target.value;else if(id==='p3pe'){setPesoTipo(e.target.value);return}else return;save();render(true)}
let tq=0;function onInput(e){if(e.target.id==='p3q'){S.q=e.target.value;clearTimeout(tq);tq=setTimeout(()=>render(true),250)}}
function ini(){try{build()}catch(e){console.error(e)}}
ini();
window.addEventListener('pesotipo',()=>setTimeout(()=>render(true),30));
setInterval(()=>{if(document.hidden)return;try{render(false)}catch(e){}},2500);
window.__painel360={dados,render,fishSvg,fishRows,costOk};
})();

/* ==================================================================
   MENUS AGRUPADOS: "Dashboards" (Peso + Quantidade + Painel 360) e
   "Dados e auditoria" (Dados e backup + Auditoria) — menos abas.
   ================================================================== */
(function(){
const GR=[{main:'dashboard',label:'Dashboards',icon:'▣',tip:'Peso, Quantidade e Painel 360',items:[['dashboard','⚖ Peso'],['dashboardQtd','🔢 Quantidade'],['painel360','📊 Painel 360']]},
          {main:'dados',label:'Dados e auditoria',icon:'⚙',tip:'Dados e backup, e Auditoria',items:[['dados','💾 Dados e backup'],['auditoria','🗂 Auditoria']]}];
const grOf=p=>GR.find(g=>g.items.some(x=>x[0]===p));
const css=document.createElement('style');css.textContent='.dbSub{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.dbSub button{border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:999px;padding:8px 16px;cursor:pointer;font:inherit;font-weight:800;transition:all .2s}.dbSub button:hover{border-color:#ff6a1f}.dbSub button.on{background:linear-gradient(180deg,#ff9a55,#ff6a1f 55%,#d94a08);color:#fff;border-color:transparent;box-shadow:0 4px 14px rgba(255,106,31,.4)}@media print{.dbSub{display:none!important}}';document.head.appendChild(css);
window.__dbSubHtml=cur=>{const g=grOf(cur);return g?'<div class="dbSub">'+g.items.map(p=>'<button type="button" data-dbp="'+p[0]+'" class="'+(p[0]===cur?'on':'')+'">'+p[1]+'</button>').join('')+'</div>':''};
function rename(b,g){const sp=b.querySelector('span');if(sp)sp.textContent=g.label;else b.innerHTML=g.icon+' &nbsp; '+g.label;b.title=g.tip}
function ini(){
  GR.forEach(g=>{
    g.items.slice(1).forEach(it=>document.querySelectorAll('.tab[data-page="'+it[0]+'"]').forEach(b=>{b.style.display='none'}));
    document.querySelectorAll('.tab[data-page="'+g.main+'"]').forEach(b=>{if(b.dataset.grp!==g.label){rename(b,g);b.dataset.grp=g.label}});
    g.items.forEach(it=>{const sec=document.getElementById(it[0]);if(it[0]==='painel360')return;if(sec&&!sec.querySelector(':scope>.dbSub'))sec.insertAdjacentHTML('afterbegin',window.__dbSubHtml(it[0]))});
  });
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.dbSub button[data-dbp]');if(!b)return;e.preventDefault();navigate(b.dataset.dbp);if(b.dataset.dbp==='painel360')setTimeout(()=>{try{window.__painel360.render(true)}catch(x){}},80)});
const nav0=window.navigate;
if(typeof nav0==='function')window.navigate=function(page){
  const r=nav0.apply(this,arguments),g=grOf(page);
  if(g){document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.page===g.main));const t=document.querySelector('.top-title h1');if(t)t.textContent=g.label+' — '+g.items.find(p=>p[0]===page)[1].replace(/^\S+\s/,'');setTimeout(ini,50)}
  return r;
};
ini();setInterval(()=>{if(!document.hidden)ini()},2500);
})();
