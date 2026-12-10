/* Integração das telas 04–19 com a API real. */
(async () => {
'use strict';
const {api,byId,params,go,date,iso,text,click,aviso,fail,run,statusPedido,statusEtapa,statusEntrega,badge,td,empty,area,btn}=window.MW;
const screen=Number(document.body.dataset.mwScreen||0);
const funcionario=window.MWAuth?.usuario()?.perfil==='FUNCIONARIO';
const idParam=(name)=>{const n=Number(params.get(name));return Number.isInteger(n)&&n>0?n:null;};
const field=id=>byId(id)?.value?.trim()||'';
const goPedido=id=>go('08-detalhes-pedido.html','?id='+id);
const goItem=(pedidoId,itemId)=>go('09-item-medidas.html','?pedidoId='+pedidoId+(itemId?'&itemId='+itemId:''));
const fmtStatus=(s,map)=>map[s]||s||'—';
const firstTable=()=>document.querySelector('main table')||document.querySelector('table');
const navBack=(target)=>{click('Cancelar',()=>go(target));click('Voltar',()=>go(target));document.querySelectorAll('main a').forEach(a=>{if(a.textContent.trim()==='Voltar')a.href=target;});};
// Paginação real mantendo o rodapé e os seletores originais, sem contadores fictícios.
function paginar(selector,render,defaultSize=5){
 const footer=document.querySelector(selector);let page=1;const select=footer?.querySelector('select');let size=Number(select?.value)||defaultSize;
 const count=footer?.querySelector('#orders-count,#materials-count,p')||footer?.querySelector('div');
 const original=footer?.querySelector('button')?.parentElement;
 if(original)original.replaceChildren();
 if(select)select.addEventListener('change',()=>{size=Number(select.value)||defaultSize;page=1;render();});
 return {reset(){page=1;},slice(items,label){const pages=Math.max(1,Math.ceil(items.length/size));page=Math.min(page,pages);const start=(page-1)*size;
  if(footer)footer.hidden=false;if(count)count.textContent=items.length?`Mostrando ${start+1}–${Math.min(start+size,items.length)} de ${items.length} ${label}`:`Nenhum ${label} encontrado`;
  if(original){original.replaceChildren();const add=(text,num,title,disabled=false,active=false)=>{const b=document.createElement('button');b.type='button';b.className='mw6-pager-btn';b.textContent=text;b.setAttribute('aria-label',title);b.disabled=disabled;if(active)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{page=num;render();});original.append(b);};
   add('«',1,'Primeira página',page===1);add('‹',Math.max(1,page-1),'Página anterior',page===1);for(let i=Math.max(1,page-2);i<=Math.min(pages,page+2);i++)add(String(i),i,'Página '+i,false,i===page);add('›',Math.min(pages,page+1),'Próxima página',page===pages);add('»',pages,'Última página',page===pages);}
  return items.slice(start,start+size);}};
}


const chooseItem=async target=>{
 const main=document.querySelector('main');const heading=main?.querySelector('h1');
 const original=heading?.cloneNode(true);main?.replaceChildren();
 if(original){const h=document.createElement('header');h.className='mw6-page-header';h.append(original);main.append(h);}
 const row=document.createElement('section');row.className='mw6-card';row.textContent='Selecione um móvel cadastrado.';main?.append(row);
 const all=await run(()=>api('/pedidos'));if(!all)return;
 const out=await run(()=>Promise.all(all.map(p=>api('/pedidos/'+p.idPedido+'/itens'))));if(!out)return;
 const items=out.flat();const wrap=document.createElement('div');wrap.className='mw-item-picker';wrap.style.cssText='display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px';
 const select=document.createElement('select');select.setAttribute('aria-label','Móvel');select.style.cssText='padding:10px;background:white;border:1px solid #d4c5ba;border-radius:6px';
 select.add(new Option('Selecione um móvel...',''));
 items.forEach(i=>select.add(new Option('#'+i.idPedido+' — '+i.nome+' (item '+i.idItem+')',String(i.idItem))));
 const proceed=btn('Abrir móvel',()=>{if(select.value)go(target,'?itemId='+select.value);else aviso('Selecione um móvel.',true);});
 select.disabled=items.length===0;proceed.disabled=!select.value;
 select.addEventListener('change',()=>{proceed.disabled=!select.value;});
 wrap.append(select,proceed);row?.append(wrap);
 if(!items.length){const msg=document.createElement('p');msg.className='mw6-note';msg.textContent='Nenhum móvel registrado. Cadastre primeiro um pedido e um item.';row?.append(msg);}
};

// Não inserir faixas informativas demonstrativas nas telas conectadas.
const tagCurrent=()=>document.createElement('div');
const statusColor=code => ['CONCLUIDA','CONCLUIDO','ENTREGUE','AGENDADA'].includes(code) ? ['#edf7ed','#2e7d32']
    : ['CANCELADA','CANCELADO','PROBLEMA_NA_ENTREGA'].includes(code) ? ['#fdecec','#a62d2d']
    : ['EM_ANDAMENTO','EM_PRODUCAO','EM_TRANSPORTE'].includes(code) ? ['#eaf1ff','#245c97']
    : ['#f3f2ef','#61594f'];
function colorStatus(el,code) {
    if(!el)return;
    const span=el.matches('span')?el:el.querySelector('span')||document.createElement('span');
    if(span!==el&&!span.parentNode) {span.textContent=el.textContent;el.replaceChildren(span);}
    const [bg,fg]=statusColor(code);
    Object.assign(span.style,{backgroundColor:bg,color:fg,borderRadius:'999px',padding:'4px 9px',fontWeight:'600',display:'inline-flex',alignItems:'center'});
    span.querySelectorAll('span').forEach(child=>child.remove());
}
const updatePedidoLabel=async (container,pedidoId,opts={})=>{
    if(!container||!pedidoId)return;
    const payload=await run(()=>Promise.all([api('/pedidos/'+pedidoId),api('/clientes')]));
    if(!payload)return;
    const [pedido,clientes]=payload;
    const cliente=clientes?.find(c=>c.idCliente===pedido.idCliente)?.nome||'Cliente #'+pedido.idCliente;
    for(const [key,value] of Object.entries({pedido:'#'+pedidoId,cliente,movel:opts.itemName,tipo:opts.itemType})){
      if(value!==undefined)container.querySelectorAll('[data-mw-context="'+key+'"]').forEach(el=>text(el,value));
    }
    const status=container.querySelector('[data-mw-context="status"]');
    if(!opts.skipStatus && status){text(status,fmtStatus(pedido.status,statusPedido));colorStatus(status,pedido.status);}
};

if(screen===4){
 tagCurrent('Clientes — registros reais do PostgreSQL.');
 const tbody=firstTable()?.querySelector('tbody');const template=tbody?.querySelector('tr')?.cloneNode(true);if(template)template.hidden=false;tbody?.replaceChildren();
 if(!tbody||!template)return;
 let clientes=await run(()=>api('/clientes'));if(!clientes)return;
 const search=document.querySelector('main input[type="text"]');
 const pager=paginar('[data-purpose="table-footer-pagination"]',()=>render());
 const render=()=>{
   tbody.replaceChildren();const q=(search?.value||'').toLocaleLowerCase('pt-BR');
   const filtered=clientes.filter(c=>(c.nome+' '+(c.telefone||'')+' '+(c.email||'')).toLocaleLowerCase('pt-BR').includes(q));
   for(const c of pager.slice(filtered,'registros')){const tr=template.cloneNode(true);tr.dataset.id=c.idCliente;
     const cells=tr.querySelectorAll('td');[('#'+c.idCliente),c.nome,c.telefone||'—',c.email||'—'].forEach((v,i)=>text(cells[i],v));
     const actions=cells[4];actions?.querySelectorAll('button').forEach(b=>{
       const action=(b.getAttribute('aria-label')||'').split(' ')[0];b.setAttribute('aria-label',action+' '+c.nome);
       if(funcionario&&action!=='Visualizar'){b.hidden=true;b.disabled=true;b.style.setProperty('display','none','important');return;}
       b.addEventListener('click',()=>run(async()=>{
         if(action==='Editar')go('05-cadastro-cliente.html','?id='+c.idCliente);
         if(action==='Visualizar')go('05-cadastro-cliente.html','?id='+c.idCliente+'&modo=visualizar');
         if(action==='Excluir'){
           if(!await window.MWModals.confirmar({titulo:'Excluir cliente',mensagem:'Pedidos vinculados impedem a exclusão. Confirma a tentativa de exclusão?',
       detalhes:c.nome,confirmar:'Excluir cliente',danger:true}))return;
           await api('/clientes/'+c.idCliente,{method:'DELETE'});
           clientes=clientes.filter(item=>item.idCliente!==c.idCliente);render();aviso('Cliente excluído.');
         }
       }));
     });tbody.append(tr);
   }
   if(!filtered.length)empty(tbody,'Nenhum cliente encontrado no PostgreSQL.',5);

 };
 search?.addEventListener('input',()=>{pager.reset();render();});
 click('Buscar',()=>{pager.reset();render();});
 document.querySelectorAll('button').forEach(b=>{if(b.textContent.includes('Novo Cliente')){if(funcionario){b.hidden=true;b.disabled=true;b.style.setProperty('display','none','important');}else b.addEventListener('click',()=>go('05-cadastro-cliente.html'));}});
 render();
}

if(screen===5){
 const id=idParam('id');const visual=params.get('modo')==='visualizar'||funcionario;
 if(funcionario&&!id){go('04-lista-clientes.html');return;}
 document.querySelectorAll('[data-purpose="form-actions"] button').forEach(b=>{
   const label=b.textContent.trim();
   if(visual&&label==='Salvar')b.hidden=true;
 });
 const map={nome:'nome-completo',cpf:'cpf',telefone:'telefone',email:'email',endereco:'endereco'};
 const c=id?await run(()=>api('/clientes/'+id)):null;if(id&&!c)return;
 if(c)for(const [key,selector] of Object.entries(map)){const el=byId(selector);if(el)el.value=c[key]||'';}
 const h=[...document.querySelectorAll('h2')].find(x=>x.textContent.includes('Novo Cliente'));
 if(h)text(h,visual?'Visualizar Cliente':id?'Editar Cliente':'Novo Cliente');
 if(visual){for(const selector of Object.values(map)){const el=byId(selector);if(el)el.readOnly=true;}click('Salvar',e=>e?.preventDefault?.());[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Salvar').forEach(b=>b.hidden=true);}
 navBack('04-lista-clientes.html');tagCurrent('Clientes — formulário conectado à API (PostgreSQL).');
 if(!visual)click('Salvar',()=>run(async()=>{
   const form=document.querySelector('form');if(form&&!form.reportValidity())return;
   const body=Object.fromEntries(Object.entries(map).map(([key,selector])=>[key,field(selector)||null]));
   if(!MW.cpfValido(body.cpf))return aviso("CPF inválido. Confira os dígitos verificadores.",true);
   if(!MW.telefoneValido(body.telefone))return aviso("Telefone inválido. Informe DDD e número brasileiro válido.",true);
   if(!body.nome){aviso('Informe o nome.',true);return;}
   const result=await api(id?'/clientes/'+id:'/clientes',{method:id?'PUT':'POST',body});
   aviso('Cliente salvo: #'+result.idCliente);go('04-lista-clientes.html');
 }));
}

if(screen===6){
 tagCurrent('Pedidos — lista real do banco. Clique em Novo pedido para registrar um pedido.');
 const tbody=firstTable()?.querySelector('tbody');if(!tbody)return;
 const all=await run(()=>Promise.all([api('/pedidos'),api('/clientes')]));if(!all)return;
 let [pedidos,clientes]=all;const names=new Map(clientes.map(c=>[c.idCliente,c.nome]));
 const search=byId('search-input'),status=byId('status-filter');
 const pager=paginar('[data-purpose="orders-pagination"]',()=>render());
 const render=()=>{
   tbody.replaceChildren();const q=(search?.value||'').toLowerCase();const s=status?.value||'';
   const codes={producao:'EM_PRODUCAO',concluido:'CONCLUIDO',pendente:'PENDENTE',cancelado:'CANCELADO',entregue:'ENTREGUE',transporte:'EM_TRANSPORTE'};
   const list=pedidos.filter(p=>(!s||p.status===codes[s]) && (String(p.idPedido).includes(q)||(names.get(p.idCliente)||'').toLowerCase().includes(q)));
   for(const p of pager.slice(list,'pedidos')){const tr=document.createElement('tr');tr.className='border-b border-gray-100 hover:bg-stone-50';
     [('#'+p.idPedido),names.get(p.idCliente)||'#'+p.idCliente,date(p.dataPedido),date(p.prazoEntrega),fmtStatus(p.status,statusPedido)].forEach(v=>tr.append(td(v,'px-5 py-4 text-sm')));
     colorStatus(tr.children[4],p.status);
     const act=td('', 'px-4 py-2');act.append(btn('Ver',()=>goPedido(p.idPedido)));
     if(!funcionario&&['PENDENTE','EM_PRODUCAO'].includes(p.status))act.append(btn('Editar',()=>go('07-cadastro-edicao-pedido.html','?id='+p.idPedido)));
     tr.append(act);tbody.append(tr);
   }
   if(!list.length)empty(tbody,'Não há pedidos que correspondam ao filtro.',6);

 };
 search?.addEventListener('input',()=>{pager.reset();render();});status?.addEventListener('change',()=>{pager.reset();render();});
 document.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();pager.reset();render();});
 click('Buscar',()=>{pager.reset();render();});click('Novo pedido',()=>go('07-cadastro-edicao-pedido.html'));render();
}

if(screen===7){
 const id=idParam('id'),cliente=byId('cliente');
 tagCurrent('Pedido real: selecione um cliente, informe prazo futuro e descrição. Usuário responsável identificado pelo login.');
 const busca=byId('cliente-busca'),info=byId('cliente-busca-info');
 const clientes=await run(()=>api('/clientes'));if(!clientes){info.textContent='Não foi possível carregar os clientes. Recarregue a página.';return;}
 const normalizar=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
 const ordenados=[...clientes].sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR')||a.idCliente-b.idCliente);
 const rotulo=c=>`${c.nome} — #${c.idCliente}`;
 const sugestoes=byId('clientes-sugestoes');
 function filtrar(){
   const termo=normalizar(busca.value);
   const encontrados=ordenados.filter(c=>normalizar(rotulo(c)).includes(termo)||normalizar(c.nome).includes(termo));
   sugestoes.replaceChildren(...encontrados.map(c=>new Option(rotulo(c),rotulo(c))));
   const escolhido=ordenados.find(c=>normalizar(rotulo(c))===termo);
   cliente.replaceChildren(new Option(escolhido?rotulo(escolhido):'',escolhido?String(escolhido.idCliente):''));
   info.textContent=escolhido?'Cliente selecionado.':encontrados.length?'Selecione um cliente nas sugestões.':'Nenhum cliente encontrado.';
 }
 if(!id){busca.disabled=false;busca.addEventListener('input',filtrar);busca.addEventListener('change',filtrar);filtrar();}
 const data=byId('data-cadastro');if(data)data.value=new Date().toLocaleDateString('pt-BR');if(byId('status-inicial'))byId('status-inicial').value='Pendente';
 let pedido=null;if(id){pedido=await run(()=>api('/pedidos/'+id));if(!pedido)return;
   const vinculado=clientes.find(c=>String(c.idCliente)===String(pedido.idCliente));
   const nome=vinculado?.nome||'Cliente #'+pedido.idCliente;
   cliente.replaceChildren(new Option(vinculado?rotulo(vinculado):nome,String(pedido.idCliente)));
   cliente.value=String(pedido.idCliente);cliente.disabled=true;
   busca.value=nome;busca.disabled=true;
   info.textContent='O cliente vinculado não pode ser alterado na edição do pedido.';
   if(data)data.value=date(pedido.dataPedido);
   byId('descricao').value=pedido.descricao;byId('prazo-entrega').value=date(pedido.prazoEntrega);byId('status-inicial').value=fmtStatus(pedido.status,statusPedido);
   if(!['PENDENTE','EM_PRODUCAO'].includes(pedido.status)){aviso('Pedido encerrado ou em entrega: somente consulta.',true);document.querySelectorAll('main input,main textarea,main select').forEach(e=>e.disabled=true);document.querySelectorAll('main button').forEach(b=>{if(b.textContent.trim().toLowerCase()==='salvar pedido'){b.disabled=true;b.style.setProperty('display','none','important');}});navBack('06-lista-pedidos.html');return;}
 }
 navBack('06-lista-pedidos.html');
 click('Salvar pedido',()=>run(async()=>{
   const desc=field('descricao');if(!cliente.value||!desc){aviso('Informe cliente e descrição.',true);return;}
   const deadline=iso(field('prazo-entrega'));
   if(!MW.dataValida(deadline,id?String(pedido.dataPedido).slice(0,10):MW.hojeISO()))return aviso('Prazo anterior à data do pedido ou fora do intervalo permitido.',true);
   const body={descricao:desc,prazoEntrega:deadline};if(!id){body.idCliente=Number(cliente.value);body.idUsuario=window.MWAuth?.usuario()?.idUsuario;}
   const result=await api(id?'/pedidos/'+id:'/pedidos',{method:id?'PUT':'POST',body});
   aviso('Pedido salvo com ID '+result.idPedido);goPedido(result.idPedido);
 }));
}

if(screen===8){
 const id=idParam('id');if(!id){go('06-lista-pedidos.html');return;}
 const out=await run(()=>Promise.all([api('/pedidos/'+id),api('/pedidos/'+id+'/itens'),api('/clientes')]));if(!out)return;
 const [pedido,itens,clientes]=out, cliente=clientes.find(c=>c.idCliente===pedido.idCliente);
 tagCurrent('Pedido #'+id+' carregado do PostgreSQL.');
 const summary=document.querySelector('[data-purpose="order-summary-card"]');
 if(summary){const h=summary.querySelector('h2');text(h,'Pedido nº '+id);
   const spans=summary.querySelectorAll('p span.font-medium');[cliente?.nome||'#'+pedido.idCliente,pedido.descricao,date(pedido.dataPedido),date(pedido.prazoEntrega)].forEach((v,i)=>text(spans[i],v));
   const badgeEl=summary.querySelector('div.flex.items-center.gap-2 > span:last-child');if(badgeEl){badgeEl.textContent=fmtStatus(pedido.status,statusPedido);colorStatus(badgeEl,pedido.status);}
 }
 const tbody=firstTable()?.querySelector('tbody');if(tbody){tbody.replaceChildren();
   itens.forEach((item,i)=>{const tr=document.createElement('tr');tr.className='border-b border-gray-100';
     [i+1,item.nome,item.tipoMovel,item.descricao||item.caracteristicas||'—'].forEach(v=>tr.append(td(v)));
     const a=td('');
     if(!funcionario){
       a.append(btn('Medidas',()=>goItem(id,item.idItem)));
       a.append(btn('Materiais',()=>go('10-estimativa-materiais.html','?itemId='+item.idItem)));
     }
     a.append(btn('Produção',()=>go(funcionario?'14-acompanhamento-producao.html':'13-planejamento-producao.html','?itemId='+item.idItem)));
     tr.append(a);tbody.append(tr);
   });if(!itens.length)empty(tbody,'Ainda não há móveis neste pedido. Clique em Adicionar Item.',5);
 }
 // Os cartões de status iniciais continham um exemplo fixo; substitua por informação confiável.
 // Exibir a situação real da entrega, sem manter o aviso fictício após a conclusão.
 const faixaEntrega=[...document.querySelectorAll('span')].find(el=>el.textContent.trim()==='Status de Entrega:');
 const valorEntrega=faixaEntrega?.parentElement?.querySelector('span.font-medium');
 if(valorEntrega){
   let estado='Sem entrega cadastrada';
   try{const entrega=await api('/pedidos/'+id+'/entrega');estado=fmtStatus(entrega.status,statusEntrega);}
   catch(e){if(pedido.status==='ENTREGUE')estado='Entregue';else if(pedido.status==='CONCLUIDO')estado='Pronto para agendamento';else estado='Aguardando a produção';}
   valorEntrega.textContent=estado;
   colorStatus(valorEntrega,pedido.status==='ENTREGUE'?'ENTREGUE':pedido.status);
 }
 let todasEtapasConcluidas=false;
 const producaoResumo=byId('mw6-producao-resumo');
 if(producaoResumo){
   try{const etapas=(await Promise.all(itens.map(i=>api('/itens/'+i.idItem+'/etapas')))).flat();
     todasEtapasConcluidas=itens.length>0&&itens.every(i=>['CORTE','MONTAGEM','ACABAMENTO'].every(nome=>etapas.some(e=>Number(e.idItem)===Number(i.idItem)&&e.nomeEtapa===nome&&e.status==='CONCLUIDA')));
     producaoResumo.replaceChildren();
     if(!itens.length)producaoResumo.textContent='Nenhum móvel cadastrado.';
     for(const nome of (itens.length?['CORTE','MONTAGEM','ACABAMENTO']:[])){
       const done=etapas.filter(e=>e.nomeEtapa===nome&&e.status==='CONCLUIDA').length;
       const l=document.createElement('span');l.textContent=nome+': '+done+'/'+itens.length+' concluída(s)';
       l.className='px-2 py-1 rounded bg-neutral-100';producaoResumo.append(l);
     }
   }catch{producaoResumo.textContent='Não foi possível consultar as etapas.';}
 }
 if(!funcionario&&todasEtapasConcluidas&&['PENDENTE','EM_PRODUCAO'].includes(pedido.status)){
   // Apenas para pedidos legados, concluídos antes da automação.
   const action=document.querySelector('[data-purpose="order-details-tabs"] .p-4.rounded-xl');
   action?.append(btn('Sincronizar produção concluída',()=>run(async()=>{
     if(!await window.MWModals.confirmar({titulo:'Sincronizar produção concluída',
       mensagem:'Este pedido ainda está aberto apesar de todas as etapas concluídas. Deseja atualizar seu status?',
       detalhes:'Pedido #'+id,confirmar:'Sincronizar'}))return;
     await api('/pedidos/'+id+'/concluir',{method:'PATCH'});location.reload();
   })));
 }
 navBack('06-lista-pedidos.html');
 const editarPedido=document.querySelector('[data-mw-edit-order]')?.closest('button');
 if(editarPedido){const permitido=!funcionario&&['PENDENTE','EM_PRODUCAO'].includes(pedido.status);editarPedido.hidden=!permitido;editarPedido.disabled=!permitido;if(!permitido)editarPedido.style.setProperty('display','none','important');}
 if(!funcionario&&['PENDENTE','EM_PRODUCAO'].includes(pedido.status)){click('Adicionar Item',()=>goItem(id));click('Editar Pedido',()=>go('07-cadastro-edicao-pedido.html','?id='+id));}
 else document.querySelectorAll('main button').forEach(b=>{if(['Adicionar Item','Editar Pedido'].some(t=>b.textContent.replace(/\s+/g,' ').trim().toLowerCase().includes(t.toLowerCase()))){b.hidden=true;b.disabled=true;b.style.setProperty('display','none','important');}});
 // Evita ações duplicadas: Produção e Materiais permanecem em cada linha de móvel.
 const selecionarItem=target=>{
   if(!itens.length)return aviso('Cadastre o móvel primeiro.',true);
   if(itens.length===1)return go(target,'?itemId='+itens[0].idItem);
   const {el,button,dialog}=window.MW6;const m=dialog('Selecione o móvel');const select=el('select');itens.forEach(i=>select.add(new Option(i.nome,i.idItem)));m.body.append(select);m.footer.append(button('Abrir',()=>go(target,'?itemId='+select.value)));
 };
 const tabs={ 'Produção':()=>selecionarItem(funcionario?'14-acompanhamento-producao.html':'13-planejamento-producao.html'),
 'Materiais':()=>{if(funcionario)return aviso('Estimativa restrita ao administrador.',true);selecionarItem('10-estimativa-materiais.html');},
 'Histórico':()=>selecionarItem('16-historico-producao.html'),
 'Entrega':()=>go('17-lista-entregas.html','?pedidoId='+id) };
 for(const [label,fn] of Object.entries(tabs)){const controls=[...document.querySelectorAll('[data-purpose="order-details-tabs"] nav button')].filter(b=>b.textContent.trim()===label);controls.forEach(b=>{if(funcionario&&label==='Materiais')b.hidden=true;else b.addEventListener('click',fn);});}
}

if(screen===9){
 const pedidoId=idParam('pedidoId'),itemId=idParam('itemId');
 if(!pedidoId&&!itemId){go('06-lista-pedidos.html');return;}
 tagCurrent(itemId?'Editando item real #'+itemId:'Novo móvel no pedido #'+pedidoId);
 const tbody=firstTable()?.querySelector('tbody');const template=tbody?.querySelector('tr')?.cloneNode(true);if(template)template.hidden=false;tbody?.replaceChildren();if(!tbody||!template)return;
 let item=null,medidas=[];
 const typeSelect=byId('item-type');
 const customType=document.createElement('input');customType.id='mw-custom-item-type';customType.placeholder='Informe o tipo de móvel';customType.maxLength=80;
 customType.className='w-full mt-2 px-3.5 py-2 text-sm bg-white border border-gray-300 rounded-xl text-gray-800';
 typeSelect.parentElement.parentElement.append(customType);
 const toggleCustom=()=>{customType.hidden=typeSelect.value!=='Outros';customType.required=!customType.hidden;};
 typeSelect.addEventListener('change',toggleCustom);
 ['item-name','item-description','item-features'].forEach(id=>{if(byId(id))byId(id).value='';});
 typeSelect.selectedIndex=0;toggleCustom();
 if(itemId){item=await run(()=>api('/itens/'+itemId));if(!item)return;
   medidas=await run(()=>api('/itens/'+itemId+'/medidas'))||[];
   byId('item-name').value=item.nome;
   if([...typeSelect.options].some(o=>o.value===item.tipoMovel))typeSelect.value=item.tipoMovel;
   else {typeSelect.value='Outros';customType.value=item.tipoMovel;}
   toggleCustom();byId('item-description').value=item.descricao||'';byId('item-features').value=item.caracteristicas||'';
 }
 // Cabeçalho com pedido/cliente/status reais.
 await updatePedidoLabel(document.querySelector('[data-purpose="order-summary"]'),pedidoId||item?.idPedido);
 tbody.replaceChildren();
 const addMeasure=(m=null)=>{const tr=template.cloneNode(true);const inputs=tr.querySelectorAll('input');
   [m?.largura??'',m?.altura??'',m?.profundidade??''].forEach((v,i)=>{inputs[i].value=v;inputs[i].min='0.01';inputs[i].step='any';});
   if(m)tr.dataset.id=m.idMedida;
   tr.querySelector('td:first-child').textContent=String(tbody.children.length+1);
   tr.querySelector('button')?.addEventListener('click',()=>run(async()=>{
     if(tr.dataset.id){if(!await window.MWModals.confirmar({titulo:'Remover medida',mensagem:'Confirma a remoção desta medida e a revisão das reservas?',confirmar:'Remover',danger:true}))return;await api('/medidas/'+tr.dataset.id,{method:'DELETE'});}
     tr.remove();[...tbody.children].forEach((row,i)=>text(row.firstElementChild,i+1));
   }));tbody.append(tr);
 };
 medidas.forEach(addMeasure);if(!medidas.length)addMeasure();
 click('Adicionar medida',()=>addMeasure());
 const voltar='08-detalhes-pedido.html?id='+(pedidoId||item?.idPedido);navBack(voltar);
 click('Salvar item',()=>run(async()=>{
   const body={nome:field('item-name'),tipoMovel:typeSelect.value==='Outros'?customType.value.trim():typeSelect.value,descricao:field('item-description'),caracteristicas:field('item-features')};
   if(!body.nome||!body.tipoMovel)return aviso('Informe nome e tipo do móvel.',true);
   const entries=[...tbody.querySelectorAll('tr')].map(row=>({id:row.dataset.id,
     values:[...row.querySelectorAll('input')].map(e=>Number(e.value))}));
   if(entries.length===0||entries.some(x=>x.values.length!==3||x.values.some(v=>!Number.isFinite(v)||v<=0)))return aviso('Informe ao menos uma medida com valores positivos.',true);
   const saved=await api(itemId?'/itens/'+itemId:'/pedidos/'+pedidoId+'/itens',{method:itemId?'PUT':'POST',body});
   for(const entry of entries){const v=entry.values;const payload={largura:v[0],altura:v[1],profundidade:v[2]};
     const anterior=medidas.find(m=>String(m.idMedida)===String(entry.id));if(anterior&&['largura','altura','profundidade'].every((k,i)=>Number(anterior[k])===v[i]))continue;
     await api(entry.id?'/medidas/'+entry.id:'/itens/'+saved.idItem+'/medidas',{method:entry.id?'PUT':'POST',body:payload});
   }
   aviso('Móvel e medidas gravados.');goPedido(saved.idPedido);
 }));
}

if(screen===11){
 tagCurrent('Catálogo de materiais — dados reais do PostgreSQL.');
 const tbody=firstTable()?.querySelector('tbody');const template=tbody?.querySelector('tr')?.cloneNode(true);if(template)template.hidden=false;tbody?.replaceChildren();if(!tbody||!template)return;
 let records=await run(()=>api('/materiais'));if(!records)return;
 const search=byId('search-material');const pager=paginar('[data-purpose="table-pagination"]',()=>render());
 const render=()=>{tbody.replaceChildren();const q=(search?.value||'').toLowerCase();
   const list=records.filter(m=>(m.nome+' '+m.tipo+' '+m.unidadeMedida).toLowerCase().includes(q));
   for(const m of pager.slice(list,'materiais')){const row=template.cloneNode(true),cells=row.querySelectorAll('td');
     [m.idMaterial,m.nome,m.tipo,m.unidadeMedida].forEach((v,i)=>text(cells[i],v));
     const buttons=cells[4]?.querySelectorAll('button')||[];buttons.forEach(b=>{
       const a=(b.getAttribute('aria-label')||'').split(' ')[0];b.setAttribute('aria-label',a+' '+m.nome);
       if(funcionario){b.hidden=true;return;}
       b.addEventListener('click',()=>run(async()=>{
         if(a==='Editar')go('12-cadastro-edicao-material.html','?id='+m.idMaterial);
         if(a==='Excluir'){
           if(!await window.MWModals.confirmar({titulo:'Excluir material',mensagem:'Materiais com estimativas ou movimentações não podem ser excluídos.',detalhes:m.nome,confirmar:'Excluir',danger:true}))return;
           await api('/materiais/'+m.idMaterial,{method:'DELETE'});
           records=await api('/materiais');render();
         }
       }));
     });tbody.append(row);
   }
   if(!list.length)empty(tbody,'Nenhum material cadastrado no PostgreSQL.',5);

 };
 search?.addEventListener('input',()=>{pager.reset();render();});click('Buscar',()=>{pager.reset();render();});
 document.querySelector('[data-mw-action="novo-material"]')?.addEventListener('click',()=>go('12-cadastro-edicao-material.html'));render();
}

if(screen===12){
 tagCurrent('Cadastro e edição de materiais — PostgreSQL.');
 const id=idParam('id');if(id){const m=await run(()=>api('/materiais/'+id));if(!m)return;
   byId('material-nome').value=m.nome;
   const tipo=byId('material-tipo');let to=[...tipo.options].find(o=>o.textContent.trim()===m.tipo||o.value===m.tipo);
   if(!to){to=new Option(m.tipo,m.tipo);tipo.add(to);}tipo.value=to.value;
   const un=byId('material-unidade');let uo=[...un.options].find(o=>o.textContent.trim()===m.unidadeMedida||o.value===m.unidadeMedida);
   if(!uo){uo=new Option(m.unidadeMedida,m.unidadeMedida);un.add(uo);}un.value=uo.value;
 }
 navBack('11-lista-materiais.html');
 const save=()=>run(async()=>{
   const form=document.querySelector('form');if(form&&!form.reportValidity())return;
   const tipo=byId('material-tipo'),un=byId('material-unidade');
   const body={nome:field('material-nome'),tipo:tipo.selectedOptions[0]?.textContent.trim(),unidadeMedida:un.selectedOptions[0]?.textContent.trim()};
   if(!body.nome||!tipo.value||!un.value)return aviso('Informe nome, tipo e unidade.',true);
   await api(id?'/materiais/'+id:'/materiais',{method:id?'PUT':'POST',body});go('11-lista-materiais.html');
 });
 document.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();save();});

}
if(screen===10){
 const itemId=idParam('itemId');
 if(!itemId){await chooseItem('10-estimativa-materiais.html');return;}
 const data=await run(()=>Promise.all([api('/itens/'+itemId),api('/itens/'+itemId+'/medidas'),api('/materiais'),api('/itens/'+itemId+'/materiais')]));if(!data)return;
 const [item,medidas,materiais]=data;
 tagCurrent('Estimativa de materiais');
 const meta=document.querySelector('[data-purpose="item-metadata-card"]');if(meta){const v=meta.querySelectorAll('.text-base');if(v[0])text(v[0],'#'+item.idPedido);if(v[1])text(v[1],item.nome);
   const label=meta.querySelector('.rounded.text-xs');if(label)text(label,medidas.length+' medida(s) cadastrada(s)');
   const spans=meta.querySelectorAll('.flex.flex-wrap > span');spans.forEach(el=>el.remove());
   const wrap=meta.querySelector('.flex.flex-wrap');medidas.forEach((m,i)=>{const el=document.createElement('span');el.className='px-2 py-1 rounded-md text-xs bg-[#fbf9f6] border';el.textContent=`${i+1}: ${m.largura} × ${m.altura} × ${m.profundidade} cm`;wrap?.append(el);});
 }
 const tbody=firstTable()?.querySelector('tbody');let records=data[3];
 const render=()=>{tbody.replaceChildren();records.forEach(m=>{const tr=document.createElement('tr');tr.className='border-b border-gray-100';
   [m.nome,m.unidadeMedida,Number(m.quantidadeEstimada).toLocaleString('pt-BR',{maximumFractionDigits:3}),m.revisaoNecessaria?'Revisão necessária':Number(m.retirado)>0?'Retirado: '+MW6.num(m.retirado):Number(m.reservado)>0?'Reservado: '+MW6.num(m.reservado):'Sem reserva'].forEach(v=>tr.append(td(v,'px-6 py-4 text-sm')));
   const act=td('','px-4 py-3 text-right');act.append(btn('Ajustar',()=>editar(m)));
   act.append(btn('Excluir',()=>run(async()=>{if(!await window.MWModals.confirmar({titulo:'Remover material',mensagem:'Deseja remover o material estimado deste móvel?',
       detalhes:m.nome,confirmar:'Remover material',danger:true}))return;
     await api(`/itens/${itemId}/materiais/${m.idMaterial}`,{method:'DELETE'});records=await api('/itens/'+itemId+'/materiais');render();})));
   tr.append(act);tbody.append(tr);
 });if(!records.length)empty(tbody,'Nenhum material estimado para este móvel. Utilize Adicionar.',5);};
 const editar=(m=null)=>{
   const {el,button,dialog,field}=window.MW6;const d=dialog(m?'Ajustar estimativa':'Adicionar material complementar');
   const f=el('form');d.body.append(f);const label=el('label','Material');const sel=el('select');sel.required=true;
   sel.add(new Option('Selecione',''));materiais.forEach(x=>sel.add(new Option(x.nome+' — '+x.unidadeMedida,x.idMaterial)));label.append(sel);f.append(label);
   if(m){sel.value=String(m.idMaterial);sel.disabled=true;}
   const q=field(f,'Quantidade na unidade do material','number',m?.quantidadeEstimada??'',{required:true,min:'0.001',step:'0.001',max:'999999999.999'});
   const obs=field(f,'Observação (opcional)','text',m?.observacao||'',{maxLength:500});
   d.body.append(el('p','Informe a quantidade calculada ou conferida. Ferragens, cola, parafusos e fita podem ser registrados sem presumir coeficientes. O sistema tentará reservar todos os materiais do item, sem dar baixa física.'));
   const save=button('Salvar estimativa',async()=>{if(!f.reportValidity())return;const id=Number(sel.value);
     if(!m&&records.some(x=>x.idMaterial===id)){d.error.textContent='Já existe uma estimativa desse material. Utilize Ajustar.';return;}
     save.disabled=true;d.close.disabled=true;d.error.textContent='';try{const resultado=await api(`/itens/${itemId}/materiais/${id}`,{method:'PUT',body:{quantidadeEstimada:Number(q.value),observacao:obs.value.trim()}});d.d.close();records=await api('/itens/'+itemId+'/materiais');render();aviso(resultado.reservaIntegral?'Estimativa salva e materiais reservados.':'Estimativa salva. Reserva pendente: confira as quantidades ou reponha o estoque.',!resultado.reservaIntegral);}catch(e){if(d.d.open)d.error.textContent=e.message;else aviso('Registro salvo, mas a atualização da lista falhou.',true);}finally{save.disabled=false;d.close.disabled=false;}
   });d.footer.append(save);f.addEventListener('submit',e=>{e.preventDefault();if(!save.disabled)save.click();});d.d.addEventListener('cancel',e=>{if(save.disabled)e.preventDefault();});
 };
 click('Adicionar',()=>editar());
 if(window.MWAuth?.usuario()?.perfil==='ADMINISTRADOR'){([...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Gerar estimativa')?.parentElement||document.querySelector('main')).append(window.MW6.button('Confirmar reserva de materiais',()=>run(async()=>{const x=await api('/estoque/itens/'+itemId+'/reservar',{method:'POST'});records=await api('/itens/'+itemId+'/materiais');render();window.MW6.message('Reserva de materiais',x.reservado?'Todos os materiais do item estão reservados.':'Reserva não realizada: confira estimativas pendentes de revisão ou reponha o estoque.');})));}
 click('Gerar estimativa',()=>run(()=>window.MWModals.estimativa({
   api,itemId,item,medidas,materiais,records,
   onSaved:async()=>{records=await api('/itens/'+itemId+'/materiais');render();aviso('Estimativa registrada no PostgreSQL.');}
 })));
 click('Salvar',()=>aviso('As quantidades foram gravadas individualmente no PostgreSQL.'));
 navBack('08-detalhes-pedido.html?id='+item.idPedido);render();
}

// A operação de produção depende do identificador do item escolhido em Detalhes do Pedido.
if(screen===13){
 const itemId=idParam('itemId');if(!itemId){await chooseItem('13-planejamento-producao.html');return;}
 const item=await run(()=>api('/itens/'+itemId));if(!item)return;
 const etapas=await run(()=>api('/itens/'+itemId+'/etapas'));if(!etapas)return;
 const banner=tagCurrent('Planejamento de produção');
 await updatePedidoLabel(document.querySelector('main form section'),item.idPedido,{itemName:item.nome,itemType:item.tipoMovel});
 document.querySelectorAll('main form section:first-child input').forEach(x=>x.value='');

 const form=document.querySelector('main form'),table=form?.querySelector('table');
 const usuarios=etapas.length?[]:(await run(()=>api('/usuarios'))||[]).filter(u=>u.ativo);
 form?.addEventListener('submit',e=>e.preventDefault());
 // A apresentação inicial da tela foi desenhada com dados fixos de 2026. Substituir sem reutilizá-los.
 if(table){const body=table.querySelector('tbody');if(body){body.replaceChildren();
   const nomes=['CORTE','MONTAGEM','ACABAMENTO'];
   nomes.forEach((nome,i)=>{
     const etapa=etapas.find(e=>e.nomeEtapa===nome);const tr=document.createElement('tr');
     tr.append(td(nome.charAt(0)+nome.slice(1).toLowerCase()));const responsavel=td('');
     if(etapa)responsavel.textContent=etapa.responsavel||'—';
     else {const sel=document.createElement('select');sel.dataset.responsavel=nome;sel.required=true;sel.className='border rounded p-2 bg-white';
       sel.add(new Option('Selecione um responsável',''));usuarios.forEach(u=>sel.add(new Option(u.nome,u.idUsuario)));sel.value=String(window.MWAuth?.usuario()?.idUsuario||'');responsavel.append(sel);}
     tr.append(responsavel);
     const prazo=td('');const inp=document.createElement('input');inp.type='date';inp.dataset.prazo=nome;inp.required=true;
     inp.min=MW.hojeISO();inp.max=MW.limiteData();
     inp.className='border rounded p-2 bg-white';if(etapa?.prazo)inp.value=String(etapa.prazo).slice(0,10);prazo.append(inp);tr.append(prazo);
     tr.append(td(fmtStatus(etapa?.status||'PENDENTE',statusEtapa)));body.append(tr);
   });
 }}
 if(etapas.length){banner.textContent='Produção já planejada.';
   form?.querySelectorAll('input[data-prazo]').forEach(i=>i.disabled=true);
   click('Salvar',()=>go('14-acompanhamento-producao.html','?itemId='+itemId));
   document.querySelector('main form')?.prepend(btn('Acompanhar etapas',()=>go('14-acompanhamento-producao.html','?itemId='+itemId)));
 } else {
   click('Salvar',()=>run(async()=>{
     const v=Object.fromEntries([...document.querySelectorAll('input[data-prazo]')].map(i=>[i.dataset.prazo,i.value]));
     if(!v.CORTE||!v.MONTAGEM||!v.ACABAMENTO)return aviso('Preencha as três datas.',true);
     if(!Object.values(v).every(d=>MW.dataValida(d,MW.hojeISO())))return aviso('Informe datas de hoje até cinco anos no futuro.',true);
     if(v.CORTE>v.MONTAGEM||v.MONTAGEM>v.ACABAMENTO)return aviso('Prazos devem seguir Corte → Montagem → Acabamento.',true);
     const resp=Object.fromEntries([...document.querySelectorAll('select[data-responsavel]')].map(i=>[i.dataset.responsavel,Number(i.value)]));
     if(!resp.CORTE||!resp.MONTAGEM||!resp.ACABAMENTO)return aviso('Selecione os responsáveis das três etapas.',true);
     await api('/itens/'+itemId+'/etapas/planejar',{method:'POST',body:{prazoCorte:v.CORTE,prazoMontagem:v.MONTAGEM,prazoAcabamento:v.ACABAMENTO,responsavelCorte:resp.CORTE,responsavelMontagem:resp.MONTAGEM,responsavelAcabamento:resp.ACABAMENTO}});
     go('14-acompanhamento-producao.html','?itemId='+itemId);
   }));
 }
 navBack('08-detalhes-pedido.html?id='+item.idPedido);
}

if(screen===14){
 const itemId=idParam('itemId');if(!itemId){await chooseItem('14-acompanhamento-producao.html');return;}
 const result=await run(()=>Promise.all([api('/itens/'+itemId),api('/itens/'+itemId+'/etapas')]));if(!result)return;
 const [item,etapas]=result;tagCurrent('Acompanhamento da produção');
 const summary=document.querySelector('main section');await updatePedidoLabel(summary,item.idPedido,{itemName:item.nome,itemType:item.tipoMovel});
 const nomesObrigatorios=['CORTE','MONTAGEM','ACABAMENTO'];
 const movelConcluido=nomesObrigatorios.every(nome=>etapas.some(e=>e.nomeEtapa===nome&&e.status==='CONCLUIDA'));
 const situacao=document.createElement('p');situacao.className='mt-3 text-sm font-medium';
 situacao.textContent=movelConcluido?'Produção deste móvel concluída.':'O pedido ficará pronto automaticamente após a conclusão das três etapas de todos os móveis.';
 if(movelConcluido)situacao.style.color='#2e7d32';
 summary?.append(situacao);
 const tbody=firstTable()?.querySelector('tbody');if(tbody){tbody.replaceChildren();
   etapas.forEach(e=>{const tr=document.createElement('tr');tr.className='border-b border-gray-100';
     [e.nomeEtapa,e.responsavel||'—',date(e.dataInicio),date(e.prazo),date(e.dataConclusao),(fmtStatus(e.status,statusEtapa)+(e.atrasada?' — atrasada':''))].forEach(v=>tr.append(td(v,'px-5 py-4 text-sm')));
     colorStatus(tr.children[5],e.status);
     const actions=td('');
     actions.append(btn(e.status==='CONCLUIDA'?'Histórico':'Atualizar',()=>{
       if(e.status==='CONCLUIDA')return go('16-historico-producao.html','?itemId='+itemId);
       return run(()=>window.MWModals.atualizarEtapa({api,etapa:e,item,onSaved:()=>location.reload()}));
     }));tr.append(actions);tbody.append(tr);
   });if(!etapas.length)empty(tbody,'Ainda não há etapas. Abra o planejamento da produção.',7);
 }
 navBack('08-detalhes-pedido.html?id='+item.idPedido);
 const main=document.querySelector('main');
 if(!funcionario)main?.prepend(btn('Planejar / Ver Etapas',()=>go('13-planejamento-producao.html','?itemId='+itemId)));
}

if(screen===15){
 const etapaId=idParam('etapaId'),itemId=idParam('itemId');
 if(!etapaId||!itemId){go('14-acompanhamento-producao.html'+(itemId?'?itemId='+itemId:''));return;}
 const stages=await run(()=>api('/itens/'+itemId+'/etapas'));if(!stages)return;
 const e=stages.find(x=>x.idEtapa===etapaId);if(!e)return aviso('Etapa não encontrada.',true);
 tagCurrent('Atualização da produção');
 const item=await run(()=>api('/itens/'+itemId));if(item)await updatePedidoLabel(document.querySelector('main section'),item.idPedido,{itemName:item.nome});
 text(document.querySelector('[data-mw-context="etapa"]'),e.nomeEtapa);
 [...document.querySelectorAll('main label')].filter(x=>x.textContent.trim()==='Status atual').forEach(l=>{
   const info=l.nextElementSibling;if(info)info.textContent=fmtStatus(e.status,statusEtapa);
 });
 byId('responsavel').value=e.responsavel||'—';byId('responsavel').readOnly=true;
 byId('prazo').value=date(e.prazo);byId('prazo').readOnly=true;
 byId('dataInicio').value=e.dataInicio?date(e.dataInicio):'';byId('dataInicio').readOnly=true;
 byId('dataConclusao').value=e.dataConclusao?date(e.dataConclusao):'';byId('dataConclusao').readOnly=true;
 const sel=byId('novoStatus');sel.replaceChildren();
 const allowed=e.status==='PENDENTE'?[['EM_ANDAMENTO','Em andamento'],['CONCLUIDA','Concluída']]:e.status==='EM_ANDAMENTO'?[['CONCLUIDA','Concluída']]:[];
 allowed.forEach(([v,t])=>sel.add(new Option(t,v)));if(!allowed.length)sel.add(new Option('Concluída','CONCLUIDA'));
 sel.disabled=allowed.length===0;const saveBtn=document.querySelector('[data-mw-action="salvar-etapa"]');if(saveBtn)saveBtn.disabled=allowed.length===0;
 document.querySelectorAll('[data-mw-action="voltar-producao"]').forEach(b=>b.addEventListener('click',()=>go('14-acompanhamento-producao.html','?itemId='+itemId)));
 let salvandoEtapa=false;
 saveBtn?.addEventListener('click',()=>run(async()=>{
   if(salvandoEtapa)return;
   salvandoEtapa=true;saveBtn.disabled=true;
   try{
     const retirar=e.nomeEtapa==='CORTE'&&e.status==='PENDENTE';
     const confirmado=retirar?await window.MWModals.confirmarRetirada({api,itemId}):await window.MWModals.confirmar({titulo:'Confirmar atualização da etapa',mensagem:'Deseja registrar a mudança de status? A alteração ficará no histórico.',detalhes:e.nomeEtapa+' → '+(statusEtapa[sel.value]||sel.value),confirmar:'Salvar alteração'});
     if(!confirmado)return;
     await api('/etapas/'+etapaId+'/status',{method:'PATCH',body:{status:sel.value,idUsuario:window.MWAuth?.usuario()?.idUsuario,observacao:field('observacoes'),retiradaConfirmada:retirar}});
     go('14-acompanhamento-producao.html','?itemId='+itemId);
   }finally{salvandoEtapa=false;saveBtn.disabled=allowed.length===0;}
 }));
}

if(screen===16){
 const itemId=idParam('itemId');if(!itemId){await chooseItem('16-historico-producao.html');return;}
 tagCurrent('Histórico real de mudanças de status');
 const item=await run(()=>api('/itens/'+itemId));if(item)await updatePedidoLabel(document.querySelector('[data-purpose="context-summary"]'),item.idPedido,{itemName:item.nome});
 const history=await run(()=>api('/itens/'+itemId+'/historico'));if(!history)return;
 const tbody=firstTable()?.querySelector('tbody');const period=byId('filter-period');if(period)period.value='';
 const render=()=>{tbody.replaceChildren();const filter=byId('filter-stage')?.value?.toUpperCase()||'';
   const range=(period?.value||'').trim();
   let begin=null,end=null;
   if(range){const m=range.match(/^(\d{2}\/\d{2}\/\d{4})\s+a\s+(\d{2}\/\d{2}\/\d{4})$/);
     if(!m)return aviso('Período: dd/mm/aaaa a dd/mm/aaaa.',true);
     try{begin=iso(m[1]);end=iso(m[2]);}catch(e){return aviso(e.message,true);}
     if(begin>end)return aviso('A data inicial deve ser anterior à final.',true);
   }
   const matches=history.filter(h=>(!filter||h.nomeEtapa===filter) && (!begin||(String(h.dataAlteracao||'').slice(0,10)>=begin&&String(h.dataAlteracao||'').slice(0,10)<=end)));
   matches.forEach(h=>{
     const tr=document.createElement('tr');tr.className='border-b border-gray-100';
     const when=h.dataAlteracao?new Date(h.dataAlteracao).toLocaleString('pt-BR'):'';
     [when,h.nomeEtapa,fmtStatus(h.statusAnterior,statusEtapa),fmtStatus(h.statusNovo,statusEtapa),h.usuario,h.observacao||'—'].forEach(v=>tr.append(td(v,'px-5 py-4 text-sm')));tbody.append(tr);
   });if(!matches.length)empty(tbody,'Não há mudanças registradas.',6);
 };
 byId('filter-stage')?.addEventListener('change',render);click('Pesquisar',render);document.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();render();});
 navBack('14-acompanhamento-producao.html?itemId='+itemId);render();
}

if(screen===17){
 tagCurrent('Entregas reais cadastradas no PostgreSQL. A criação requer pedido com produção concluída.');
 const result=await run(()=>Promise.all([api('/entregas'),api('/pedidos'),api('/clientes')]));if(!result)return;
 const [entregas,pedidos,clientes]=result;
 const pedidoById=new Map(pedidos.map(p=>[p.idPedido,p]));const clienteById=new Map(clientes.map(c=>[c.idCliente,c.nome]));
 const tbody=firstTable()?.querySelector('tbody');const search=byId('search-input'),status=byId('status-filter');
 const pager=paginar('[data-purpose="table-footer"]',()=>render());
 const labels={agendada:'AGENDADA','em-transporte':'EM_TRANSPORTE',entregue:'ENTREGUE',pendente:'PENDENTE',problema:'PROBLEMA_NA_ENTREGA',cancelada:'CANCELADA'};
 const render=()=>{tbody.replaceChildren();const q=(search?.value||'').toLowerCase();const s=labels[status?.value]||'';
   const list=entregas.filter(e=>{const p=pedidoById.get(e.idPedido),name=clienteById.get(p?.idCliente)||'';
     return(!idParam('pedidoId')||e.idPedido===idParam('pedidoId')) && (!s||s===e.status) && ('#'+e.idEntrega+' #'+e.idPedido+' '+name).toLowerCase().includes(q);
   });
   pager.slice(list,'entregas').forEach(e=>{const p=pedidoById.get(e.idPedido);const tr=document.createElement('tr');tr.className='border-b border-gray-100';
     [('#'+e.idEntrega),('#'+e.idPedido),clienteById.get(p?.idCliente)||'—',date(e.dataPrevista),e.modalidadeTransporte==='TERCEIRIZADO'?'Terceirizado — '+(e.transportadora||''): 'Próprio',fmtStatus(e.status,statusEntrega)].forEach(v=>tr.append(td(v,'px-5 py-4 text-sm')));
     colorStatus(tr.children[5],e.status);
     const action=td('');action.append(btn('Ver / Atualizar',()=>go('19-atualizacao-entrega.html','?entregaId='+e.idEntrega)));if(!funcionario&&e.status==='CANCELADA'&&p?.status==='CONCLUIDO')action.append(btn('Reagendar',()=>run(()=>window.MWModals.agendarEntrega({api,pedidos:[p],clientes,entregas,onSaved:()=>location.reload()}))));tr.append(action);tbody.append(tr);
   });if(!list.length)empty(tbody,'Nenhuma entrega encontrada.',7);

 };
 search?.addEventListener('input',()=>{pager.reset();render();});status?.addEventListener('change',()=>{pager.reset();render();});click('Buscar',()=>{pager.reset();render();});
 if(funcionario)document.querySelectorAll('button').forEach(b=>{if(/Nova entrega/i.test(b.textContent)){b.hidden=true;b.disabled=true;b.style.setProperty('display','none','important');}});
 if(!funcionario)click('Nova entrega',()=>run(()=>window.MWModals.agendarEntrega({api,pedidos,clientes,entregas,onSaved:()=>location.reload()})));render();
}

if(screen===18){
 tagCurrent('Cadastrar uma entrega real: somente pedidos concluídos, sem entrega anterior.');
 const result=await run(()=>Promise.all([api('/pedidos'),api('/clientes'),api('/entregas')]));if(!result)return;
 const [pedidos,clientes,entregas]=result;
 const selecionaveis=pedidos.filter(p=>p.status==='CONCLUIDO'&&!entregas.some(e=>e.idPedido===p.idPedido&&e.status!=='CANCELADA'));
 const lookup=new Map(clientes.map(c=>[c.idCliente,c]));
 if(!selecionaveis.length)aviso('Não existem pedidos concluídos sem entrega. Finalize Corte, Montagem e Acabamento de todos os móveis; o pedido ficará pronto automaticamente.',true);
 const section=document.querySelector('main section');
 const selector=document.createElement('select');selector.id='mw-pedido-entrega';selector.className='w-full border rounded-lg p-3 bg-white mb-3';
 selector.add(new Option('Selecione um pedido concluído...',''));
 selecionaveis.forEach(p=>selector.add(new Option('#'+p.idPedido+' — '+(lookup.get(p.idCliente)?.nome||'Cliente '+p.idCliente),String(p.idPedido))));
 if(section){const label=document.createElement('label');label.textContent='Pedido concluído *';label.style.display='block';label.style.marginBottom='5px';label.style.fontWeight='bold';
   section.prepend(selector);section.prepend(label);}
 const selected=idParam('pedidoId');if(selected&&selecionaveis.some(p=>p.idPedido===selected))selector.value=String(selected);
 const inputs=document.querySelectorAll('main form input');const [clientInput,addressInput,plannedInput,vehicleInput]=inputs;
 // Os responsáveis apresentados no mockup eram nomes fictícios: substituímos por campo livre.
 const oldOwner=document.querySelector('main form select');
 const owner=document.createElement('input');owner.type='text';owner.placeholder='Nome do responsável pelo transporte';owner.id='mw-responsavel-entrega';
 owner.required=true;owner.className=oldOwner?.className||'border rounded-lg p-3 w-full';
 oldOwner?.replaceWith(owner);
 const modalidade=document.createElement('select');modalidade.id='mw-modalidade-transporte';modalidade.className='w-full border rounded-lg p-3';
 modalidade.add(new Option('Transporte próprio','PROPRIO'));modalidade.add(new Option('Transportadora terceirizada','TERCEIRIZADO'));
 const campo=(rotulo,controle)=>{const l=document.createElement('label');l.className='block text-sm';l.textContent=rotulo;l.append(controle);return l;};
 const bloco=document.createElement('div');bloco.className='grid gap-3';bloco.append(campo('Modalidade de transporte *',modalidade));
 const empresa=document.createElement('input'),contato=document.createElement('input'),rastreio=document.createElement('input');
 for(const [x,max] of [[empresa,150],[contato,150],[rastreio,100]]){x.type='text';x.maxLength=max;x.className='w-full border rounded-lg p-3';}
 const terceiro=document.createElement('div');terceiro.className='grid gap-3';terceiro.append(campo('Transportadora *',empresa),campo('Contato (opcional)',contato),campo('Código de rastreio (opcional)',rastreio));bloco.append(terceiro);
 const ownerBox=owner.parentElement?.parentElement,vehicleBox=vehicleInput?.parentElement;
 ownerBox?.parentElement?.before(bloco);owner.maxLength=120;if(vehicleInput)vehicleInput.maxLength=100;
 const alternar=()=>{const t=modalidade.value==='TERCEIRIZADO';terceiro.style.display=t?'':'none';if(ownerBox)ownerBox.style.display=t?'none':'';if(vehicleBox)vehicleBox.style.display=t?'none':'';owner.required=!t;empresa.required=t;};modalidade.addEventListener('change',alternar);alternar();
 const comments=document.querySelector('main form textarea');
 if(plannedInput){plannedInput.value='';plannedInput.placeholder='dd/mm/aaaa';}
 if(vehicleInput){vehicleInput.value='';vehicleInput.placeholder='Veículo (opcional)';}
 if(clientInput){clientInput.value='';clientInput.readOnly=true;}
 if(addressInput)addressInput.value='';
 const refresh=()=>{const p=selecionaveis.find(p=>p.idPedido===Number(selector.value));if(clientInput)clientInput.value=lookup.get(p?.idCliente)?.nome||'';
   if(addressInput&&!addressInput.dataset.touched)addressInput.value=lookup.get(p?.idCliente)?.endereco||'';
   const initial=document.querySelector('main section');if(initial){
     [...initial.querySelectorAll('*')].filter(el=>el.children.length===0).forEach(el=>{
       if(el.dataset.mwContext==='pedido-entrega')text(el,p?'#'+p.idPedido+' — '+(lookup.get(p.idCliente)?.nome||''):'Selecione um pedido concluído');
       if(el.hasAttribute('data-mw-validacao'))text(el,p?'Validado':'—');
     });
   }
 };
 if(addressInput)addressInput.addEventListener('input',()=>addressInput.dataset.touched='1');selector.addEventListener('change',()=>{if(addressInput)delete addressInput.dataset.touched;refresh();});refresh();
 const form=document.querySelector('main form');form?.addEventListener('submit',e=>e.preventDefault());
 navBack('17-lista-entregas.html');
 const save=agendar=>run(async()=>{
   const p=Number(selector.value);if(!p)return aviso('Selecione um pedido concluído.',true);
   const t=modalidade.value==='TERCEIRIZADO';if(!addressInput?.value.trim()||!(t?empresa.value.trim():owner.value.trim()))return aviso('Informe o endereço e '+(t?'a transportadora.':'o responsável.'),true);
   const prevista=iso(plannedInput?.value);if(!MW.dataValida(prevista,MW.hojeISO()))return aviso('Data prevista deve ser hoje ou futura, até cinco anos.',true);
   const body={enderecoEntrega:addressInput.value.trim(),dataPrevista:prevista,
     modalidadeTransporte:modalidade.value,responsavelTransporte:t?null:owner.value.trim(),veiculo:t?null:vehicleInput?.value.trim(),transportadora:t?empresa.value.trim():null,contatoTransportadora:t?contato.value.trim():null,codigoRastreio:t?rastreio.value.trim():null,observacao:comments?.value.trim()};
   const created=await api('/pedidos/'+p+'/entrega',{method:'POST',body});
   if(agendar)await api('/entregas/'+created.id_entrega+'/status',{method:'PATCH',body:{status:'AGENDADA',observacao:body.observacao}});
   go('17-lista-entregas.html');
 });
 click('Salvar cadastro',()=>save(false));click('Agendar entrega',()=>save(true));
}

if(screen===19){
 const entregaId=idParam('entregaId');if(!entregaId){go('17-lista-entregas.html');return;}
 const e=await run(()=>api('/entregas/'+entregaId));if(!e)return;
 const status=e.status;
 await updatePedidoLabel(document.querySelector('[data-purpose="resumo-entrega"]'),e.id_pedido,{skipStatus:true});
 const sum=document.querySelector('main section');if(sum){
   const all=sum.querySelectorAll('*');all.forEach(el=>{
     if(el.children.length)return;
     if(el.dataset.mwContext==='entrega')text(el,'#'+entregaId);
     if(el.dataset.mwContext==='pedido')text(el,'#'+e.id_pedido);
   });
 }
 tagCurrent('Entrega real');
 const resumo=document.querySelector('[data-purpose="resumo-entrega"]');
 if(resumo){const badge=resumo.querySelector('[data-mw-context="status"]');
   if(badge){badge.textContent=fmtStatus(status,statusEntrega);colorStatus(badge,status);} }

 byId('address').value=e.endereco_entrega||'';byId('address').readOnly=true;
 byId('driver').value=e.responsavel_transporte||'';byId('driver').readOnly=true;
 byId('vehicle').value=e.veiculo||'';byId('vehicle').readOnly=true;
 const terceirizado=e.modalidade_transporte==='TERCEIRIZADO';
 byId('driver').parentElement.style.display=terceirizado?'none':'';byId('vehicle').parentElement.style.display=terceirizado?'none':'';
 const info=document.createElement('div');info.className='grid gap-2';
 for(const [rotulo,valor] of [['Modalidade de transporte',terceirizado?'Transportadora terceirizada':'Transporte próprio'],...(terceirizado?[['Transportadora',e.transportadora],['Contato',e.contato_transportadora],['Código de rastreio',e.codigo_rastreio]]:[])]){const linha=document.createElement('p');linha.className='text-sm';linha.textContent=rotulo+': '+(valor||'Não informado');info.append(linha);}
 byId('address').parentElement.after(info);
 byId('delivery-date').value=e.data_entrega?date(e.data_entrega):'';byId('delivery-date').readOnly=true;
 byId('notes').value=e.observacao||'';
 const allowed={PENDENTE:['AGENDADA','CANCELADA'],AGENDADA:['EM_TRANSPORTE','CANCELADA'],EM_TRANSPORTE:['ENTREGUE','PROBLEMA_NA_ENTREGA'],PROBLEMA_NA_ENTREGA:['EM_TRANSPORTE','CANCELADA']};
 const sel=byId('status');sel.replaceChildren();(allowed[status]||[]).forEach(code=>sel.add(new Option(statusEntrega[code],code)));
 if(!sel.options.length){sel.add(new Option(statusEntrega[status]||status,status));sel.disabled=true;}
 // O histórico de entregas agora tem acesso próprio; não confundir com o histórico de produção.
 const historicoButton=btn('Histórico da entrega',()=>run(async()=>{
   const linhas=await api('/entregas/'+entregaId+'/historico');
   const modal=document.createElement('dialog');modal.style.cssText='border:1px solid #e6ddd6;border-radius:14px;width:min(95vw,760px);max-height:80vh;overflow:auto;padding:24px;background:white;box-shadow:0 15px 55px #0003';
   const heading=document.createElement('h2');heading.textContent='Histórico da entrega #'+entregaId;heading.style.cssText='font-size:18px;font-weight:bold;margin-bottom:12px';
   const help=document.createElement('p');help.textContent='Alterações registradas após a implantação do histórico; registros antigos podem ter apenas um estado inicial.';help.style.cssText='font-size:12px;color:#666;margin-bottom:14px';
   const tabela=document.createElement('table');tabela.style.cssText='width:100%;border-collapse:collapse;text-align:left;font-size:12px';
   const header=document.createElement('tr');['Data','Anterior','Novo','Usuário','Observação'].forEach(t=>{const th=document.createElement('th');th.textContent=t;th.style.cssText='padding:7px;border-bottom:1px solid #ddd';header.append(th);});tabela.append(header);
   for(const h of linhas){const tr=document.createElement('tr');const d=h.dataAlteracao?new Date(h.dataAlteracao).toLocaleString('pt-BR'):'—';
     [d,h.statusAnterior,h.statusNovo,h.usuario||'Não informado',h.observacao||'—'].forEach(t=>{const cell=document.createElement('td');cell.textContent=t||'—';cell.style.cssText='padding:8px;border-bottom:1px solid #eee';tr.append(cell);});tabela.append(tr);}
   if(!linhas.length){const empty=document.createElement('p');empty.textContent='Nenhuma alteração registrada.';modal.append(empty);}
   const fechar=btn('Fechar',()=>{modal.close();modal.remove();});
   modal.append(heading,help,tabela,fechar);document.body.append(modal);modal.showModal();
 }));
 const head=document.querySelector('main h1,main h2');head?.parentElement?.append(historicoButton);
 navBack('17-lista-entregas.html');click('Salvar atualização',()=>run(async()=>{
   if(sel.disabled)return aviso('Entrega finalizada; não há transições disponíveis.',true);
   if(sel.value==='CANCELADA'&&!await window.MWModals.confirmar({
     titulo:'Confirmar cancelamento da entrega',
     mensagem:'O cancelamento será registrado no histórico. O administrador poderá reagendar pela lista de entregas. Deseja continuar?',
     detalhes:'Entrega #'+entregaId+' — Pedido #'+e.id_pedido,
     confirmar:'Cancelar entrega',danger:true
   }))return;
   await api('/entregas/'+entregaId+'/status',{method:'PATCH',body:{status:sel.value,observacao:field('notes')}});
   go('17-lista-entregas.html');
 }));
}

})();
