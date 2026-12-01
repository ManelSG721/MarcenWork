/* MarcenWork — painéis e relatórios com consultas reais da Etapa 04.
   Dados reais; o funcionário consulta somente recursos autorizados pela API. */
(async () => {
'use strict';
const {api,run,aviso,date,statusPedido,statusEtapa,statusEntrega}=window.MW;
const screen=Number(document.body.dataset.mwScreen||0);
if(![2,3,20].includes(screen))return;
const main=document.querySelector('main');
const tr=(...values)=>{const r=document.createElement('tr');for(const v of values){const c=document.createElement('td');c.textContent=v??'—';c.className='py-3 px-3 text-sm';r.append(c);}return r;};
const empty=(body,count=5,label='Nenhum registro encontrado.')=>{const r=tr(label);r.firstElementChild.colSpan=count;body?.append(r);};
const label=(code,map)=>map[code]||code||'—';
const getAll=async(includeOverdue=false)=>await run(()=>Promise.all([
 api('/relatorios/resumo'),api('/pedidos'),api('/clientes'),api('/entregas'),
 ...(includeOverdue?[api('/relatorios/pedidos-atrasados')]:[])
]));
const caption=(el,code)=>{if(!el)return;const s=label(code,statusPedido);
  el.textContent=s;const done=['CONCLUIDO','CONCLUIDA','ENTREGUE','AGENDADA'].includes(code),error=['CANCELADA','CANCELADO','PROBLEMA_NA_ENTREGA'].includes(code);
  el.style.color=done?'#2e7d32':error?'#a62d2d':'#715639';
};

if(screen===2){
 const kpi=main.querySelector('[aria-label="Indicadores Operacionais"]');
 kpi?.querySelectorAll('.font-display-kpi').forEach(n=>n.textContent='—');
 main.querySelectorAll('table tbody').forEach(b=>b.replaceChildren());
 const data=await getAll();if(!data)return;
 const [resumo,pedidos,clientes,entregas]=data;
 const names=new Map(clientes.map(c=>[c.idCliente,c.nome]));
 const orders=new Map(pedidos.map(p=>[p.idPedido,p]));
 const cards=kpi?.children||[];
 const metrics=[resumo.totalPedidos,resumo.pedidosPorStatus?.EM_PRODUCAO||0,resumo.pedidosAtrasados||0,resumo.entregasPorStatus?.AGENDADA||0];
 Array.from(cards).forEach((card,i)=>{const value=card.querySelector('.font-display-kpi');if(value)value.textContent=String(metrics[i]??0);
   if(i===2){const t=card.querySelector('span.font-body-md');if(t)t.textContent='Pedidos em atraso';}
 });
 const bodies=main.querySelectorAll('table tbody');
 const producao=pedidos.filter(p=>p.status==='EM_PRODUCAO').slice(0,6);
 producao.forEach(p=>{const row=tr('#'+p.idPedido,names.get(p.idCliente)||'Cliente #'+p.idCliente,'Em produção',date(p.prazoEntrega));
   row.addEventListener('click',()=>location.assign('08-detalhes-pedido.html?id='+p.idPedido));row.style.cursor='pointer';
   bodies[0]?.append(row);});
 if(!producao.length)empty(bodies[0],4,'Nenhum pedido em produção.');
 const proximas=entregas.filter(e=>['AGENDADA','PENDENTE','EM_TRANSPORTE'].includes(e.status))
   .sort((a,b)=>String(a.dataPrevista||'9999').localeCompare(String(b.dataPrevista||'9999'))).slice(0,6);
 proximas.forEach(e=>{const p=orders.get(e.idPedido);const row=tr('#'+e.idEntrega,names.get(p?.idCliente)||'—',date(e.dataPrevista),label(e.status,statusEntrega));
   row.addEventListener('click',()=>location.assign('19-atualizacao-entrega.html?entregaId='+e.idEntrega));row.style.cursor='pointer';
   bodies[1]?.append(row);});
 if(!proximas.length)empty(bodies[1],4,'Não existem entregas pendentes ou agendadas.');
 // Substituir as barras fictícias por totais do banco.
 const graph=main.querySelector('[data-mw-inline="mw-inline-02-02"]')?.parentElement?.parentElement;
 if(graph){
   const codes=['PENDENTE','EM_PRODUCAO','CONCLUIDO','EM_TRANSPORTE','ENTREGUE','CANCELADO'];
   const colors=['#b7a690','#7c4e2d','#608f6b','#477ba5','#2e7d32','#c85a54'];
   const values=codes.map(c=>Number(resumo.pedidosPorStatus?.[c]||0));const max=Math.max(1,...values);
   graph.replaceChildren();graph.style.display='flex';graph.style.gap='8px';graph.style.alignItems='end';graph.style.justifyContent='space-around';
   codes.forEach((c,i)=>{const bar=document.createElement('div');bar.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:end;height:100%;gap:6px;flex:1';
     const count=document.createElement('span');count.textContent=String(values[i]);count.style.fontWeight='600';
     const rect=document.createElement('div');rect.style.cssText='width:75%;max-width:42px;border-radius:4px 4px 0 0;background:'+colors[i]+';height:'+ (values[i]===0?'2':Math.max(8,Math.round(values[i]/max*115)))+'px';
     const title=document.createElement('span');title.textContent=label(c,statusPedido);title.style.cssText='font-size:10px;text-align:center;line-height:1.1;min-height:32px';
     bar.append(count,rect,title);graph.append(bar);
   });
   // A legenda fixa da tela original representava números demonstrativos.
   const originalLabels=graph.parentElement?.querySelector(':scope > div:last-child');
   if(originalLabels&&originalLabels!==graph)originalLabels.hidden=true;
 }
 const alertTitle=[...main.querySelectorAll('h3')].find(h=>h.textContent.includes('Alertas e pendências'));
 if(alertTitle){const card=alertTitle.closest('.rounded-xl');
   if(card){const nodes=[...card.children].filter(el=>!el.contains(alertTitle));nodes.forEach(el=>el.remove());
     const section=document.createElement('div');section.style.cssText='font-size:13px;line-height:1.8';
     const overdue=pedidos.filter(p=>p.prazoEntrega&&String(p.prazoEntrega)<new Date().toISOString().slice(0,10)&&!['ENTREGUE','CANCELADO'].includes(p.status));
     if(!overdue.length)section.textContent='Nenhum pedido atrasado no momento.';
     else overdue.slice(0,5).forEach(p=>{const line=document.createElement('p');line.textContent=`Pedido #${p.idPedido} — ${names.get(p.idCliente)||'Cliente'} — prazo ${date(p.prazoEntrega)}`;section.append(line);});
     card.append(section);
   }
 }
}

if(screen===3){
 const kpiValues=[...main.querySelectorAll('.font-display-kpi')];
 kpiValues.forEach(value=>value.textContent='—');
 const bodies=[...main.querySelectorAll('table tbody')];
 bodies.forEach(body=>{body.replaceChildren();body.hidden=false;});
 const alertHeading=[...main.querySelectorAll('h2')].find(h=>h.textContent.includes('Alertas'));
 const alertCard=alertHeading?.parentElement;
 const data=await getAll(true);
 if(!data){
   empty(bodies[0],6,'Dados de produção indisponíveis.');
   empty(bodies[1],4,'Dados de entrega indisponíveis.');
   const notice=document.createElement('p');notice.className='text-sm text-on-surface-variant';notice.textContent='Não foi possível carregar os alertas reais.';
   alertCard?.append(notice);
   return;
 }
 const [resumo,pedidos,clientes,entregas,atrasados]=data;
 const names=new Map(clientes.map(c=>[c.idCliente,c.nome]));
 const orders=new Map(pedidos.map(p=>[p.idPedido,p]));
 const openDeliveries=entregas.filter(e=>!['ENTREGUE','CANCELADA'].includes(e.status));
 const metrics=[
   Number(resumo.etapasPendentes||0)+Number(resumo.etapasEmAndamento||0),
   openDeliveries.length,
   Number(resumo.pedidosAtrasados||0),
   Number(resumo.etapasConcluidas||0)
 ];
 metrics.forEach((value,index)=>{if(kpiValues[index])kpiValues[index].textContent=String(value);});
 const selected=pedidos.filter(p=>['PENDENTE','EM_PRODUCAO'].includes(p.status)).slice(0,8);
 let work=[];
 for(const p of selected){const items=await run(()=>api('/pedidos/'+p.idPedido+'/itens'));if(!items)continue;
   for(const it of items){const stages=await run(()=>api('/itens/'+it.idItem+'/etapas'));if(!stages)continue;
     for(const st of stages.filter(st=>st.status!=='CONCLUIDA'))work.push({pedido:p,etapa:st,item:it});
   }
 }
 work=work.slice(0,10);
 work.forEach(o=>{const row=tr('#'+o.pedido.idPedido,names.get(o.pedido.idCliente)||'—',o.etapa.nomeEtapa,date(o.etapa.prazo),label(o.etapa.status,statusEtapa));
   const cell=document.createElement('td');const link=document.createElement('a');link.textContent='Ver etapas';link.style.cssText='color:#7c4e2d;text-decoration:underline';
   link.href='14-acompanhamento-producao.html?itemId='+o.item.idItem;cell.append(link);row.append(cell);bodies[0]?.append(row);});
 if(!work.length)empty(bodies[0],6,'Nenhuma etapa pendente encontrada.');
 openDeliveries.slice(0,10).forEach(e=>{
   const row=tr('#'+e.idEntrega,names.get(orders.get(e.idPedido)?.idCliente)||'—',date(e.dataPrevista),label(e.status,statusEntrega));
   bodies[1]?.append(row);row.addEventListener('click',()=>location.assign('19-atualizacao-entrega.html?entregaId='+e.idEntrega));row.style.cursor='pointer';
 });
 if(!bodies[1]?.children.length)empty(bodies[1],4,'Nenhuma entrega em aberto.');
 if(alertCard){
   alertCard.querySelectorAll('p').forEach(p=>p.remove());
   if(!atrasados.length){const note=document.createElement('p');note.textContent='Nenhum pedido atrasado no momento.';note.className='text-sm text-on-surface-variant';alertCard.append(note);}
   atrasados.slice(0,5).forEach(pedido=>{const note=document.createElement('p');note.className='text-sm text-on-surface';
     note.textContent=`Pedido #${pedido.idPedido} — ${pedido.cliente} — prazo ${date(pedido.prazoEntrega)}`;
     alertCard.append(note);
   });
 }
}

if(screen===20){
 const dlg=document.createElement('dialog');dlg.style.cssText='border:1px solid #e8e2dc;border-radius:15px;max-width:820px;width:min(94vw,820px);max-height:85vh;padding:0;background:#fff;color:#28231f;box-shadow:0 20px 70px #0003';
 document.body.append(dlg);
 dlg.addEventListener('click',event=>{if(event.target===dlg)dlg.close();});
 const show=(title,heads,rows,notes='')=>{
   dlg.replaceChildren();const wrapper=document.createElement('div');wrapper.style.cssText='padding:24px;font:14px Arial,sans-serif;overflow:auto;max-height:80vh';
   const head=document.createElement('div');head.style.cssText='display:flex;justify-content:space-between;gap:12px;align-items:center';
   const h=document.createElement('h2');h.textContent=title;h.style.cssText='font-size:20px;font-weight:700';
   const close=document.createElement('button');close.textContent='Fechar';close.type='button';close.style.cssText='border:1px solid #d5c3b4;padding:8px;border-radius:7px';close.addEventListener('click',()=>dlg.close());head.append(h,close);wrapper.append(head);
   if(notes){const note=document.createElement('p');note.textContent=notes;note.style.cssText='margin:12px 0;color:#5f5850';wrapper.append(note);}
   const table=document.createElement('table');table.style.cssText='border-collapse:collapse;width:100%;margin-top:18px;text-align:left';
   const thead=document.createElement('thead');const hr=document.createElement('tr');heads.forEach(name=>{const cell=document.createElement('th');cell.textContent=name;cell.style.cssText='padding:10px;border-bottom:2px solid #ded8cf';hr.append(cell);});thead.append(hr);table.append(thead);
   const body=document.createElement('tbody');rows.forEach(row=>{const r=document.createElement('tr');row.forEach(value=>{const cell=document.createElement('td');cell.textContent=value??'—';cell.style.cssText='padding:9px;border-bottom:1px solid #eee9e4';r.append(cell);});body.append(r);});
   if(!rows.length)empty(body,heads.length,'Nenhum registro encontrado.');table.append(body);wrapper.append(table);dlg.append(wrapper);dlg.showModal();
 };
 const orderCard=main.querySelector('[data-purpose="report-card-orders"]');
 orderCard?.querySelector('button')?.addEventListener('click',()=>run(async()=>{
   const resumo=await api('/relatorios/resumo');const by=resumo.pedidosPorStatus||{};
   const codes=['PENDENTE','EM_PRODUCAO','CONCLUIDO','EM_TRANSPORTE','ENTREGUE','CANCELADO'];
   show('Pedidos por status',['Status','Quantidade'],codes.map(c=>[label(c,statusPedido),by[c]||0]),'Dados reais consultados no PostgreSQL.');
 }));
 const stageCard=main.querySelector('[data-purpose="report-card-stages"]');
 if(stageCard){const h=stageCard.querySelector('h2');if(h)h.textContent='Etapas por status';
   const p=stageCard.querySelector('p');if(p)p.textContent='Consulte as etapas de produção por situação e tipo.';
   stageCard.querySelector('button')?.addEventListener('click',()=>run(async()=>{
     const list=await api('/relatorios/producao');show('Etapas por status',['Etapa','Status','Quantidade'],
       list.map(r=>[r.etapa,label(r.status,statusEtapa),r.quantidade]),'Agrupamento real. Relatório por responsável depende da gestão de usuários.');
   }));
 }
 const materialCard=main.querySelector('[data-purpose="report-card-materials"]');
 materialCard?.querySelector('button')?.addEventListener('click',()=>run(async()=>{
   const pedidos=await api('/pedidos');const rows=[];
   for(const p of pedidos){const itens=await api('/pedidos/'+p.idPedido+'/itens');
     for(const it of itens){const material=await api('/itens/'+it.idItem+'/materiais');
       material.forEach(m=>rows.push(['#'+p.idPedido,it.nome,m.nome,`${Number(m.quantidadeEstimada).toLocaleString('pt-BR',{maximumFractionDigits:3})} ${m.unidadeMedida}`]));
     }
   }
   show('Materiais estimados por pedido',['Pedido','Móvel','Material','Quantidade'],rows,'Quantidades salvas. Não representam estoque nem plano de corte.');
 }));
}
})();
