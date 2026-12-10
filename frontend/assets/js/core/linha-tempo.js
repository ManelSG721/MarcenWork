(() => {
  'use strict';
  const {el,date,labels}=MW6;
  const etapas=['CORTE','MONTAGEM','ACABAMENTO'];
  const avancados=['CONCLUIDO','EM_TRANSPORTE','ENTREGUE'];
  function render(p){
    const root=el('section'); root.className='mw-timeline';
    root.append(el('h3','Linha do tempo do pedido'));
    const list=el('ol'); list.className='mw-timeline-list'; root.append(list);
    function add(parent,titulo,estado,detalhe){
      const li=el('li');li.className='mw-timeline-step';li.dataset.state=estado;
      li.append(el('strong',titulo));const txt=el('span',detalhe);txt.className='mw-timeline-detail';li.append(txt);parent.append(li);return li;
    }
    const dt=(prefix,value)=>{const iso=Array.isArray(value)?value.map((v,i)=>String(v).padStart(i===0?4:2,'0')).join('-'):String(value??'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(iso)&&iso>='2000-01-01'?' • '+prefix+' '+date(iso):' • Data não registrada ou inválida';};
    add(list,'Pedido recebido','done','Registrado'+dt('em',p.dataPedido));
    const grupos=new Map();
    for(const item of (p.itens||[])){if(!grupos.has(item.idItem))grupos.set(item.idItem,{nome:item.movel,etapas:new Map()});if(item.etapa)grupos.get(item.idItem).etapas.set(item.etapa,item);}
    const todos=grupos.size>0&&[...grupos.values()].every(g=>etapas.every(e=>g.etapas.get(e)?.statusEtapa==='CONCLUIDA'));
    const cancelado=p.status==='CANCELADO';
    const producao=add(list,'Produção',todos?'done':cancelado?'stopped':p.status==='EM_PRODUCAO'||[...grupos.values()].some(g=>[...g.etapas.values()].some(e=>['EM_ANDAMENTO','CONCLUIDA'].includes(e.statusEtapa)))?'active':'pending',todos?'Etapas concluídas':cancelado?'Pedido cancelado':grupos.size?'Consulte o andamento de cada móvel':'Aguardando cadastro dos móveis');
    for(const g of grupos.values()){
      const group=el('div');group.className='mw-timeline-item';group.append(el('strong',g.nome));const sub=el('ol');sub.className='mw-timeline-list';group.append(sub);producao.append(group);
      for(const nome of etapas){const e=g.etapas.get(nome);const s=e?.statusEtapa;add(sub,labels[nome],s==='CONCLUIDA'?'done':cancelado?'stopped':s==='EM_ANDAMENTO'?'active':'pending',s==='CONCLUIDA'?'Concluída'+dt('em',e.dataConclusao):cancelado?'Interrompida pelo cancelamento':s==='EM_ANDAMENTO'?'Em andamento'+dt('desde',e.dataInicio):e?'Pendente':'Aguardando planejamento');}
    }
    const pronto=avancados.includes(p.status);
    add(list,'Pronto para entrega',pronto?'done':cancelado?'stopped':'pending',pronto?'Produção liberada para entrega':cancelado?'Pedido cancelado':'Aguardando conclusão da produção');
    const entrega=p.statusEntrega;
    add(list,'Entrega agendada',['AGENDADA','EM_TRANSPORTE','ENTREGUE','PROBLEMA_NA_ENTREGA'].includes(entrega)?'done':cancelado||entrega==='CANCELADA'?'stopped':'pending',entrega==='CANCELADA'?'Entrega cancelada':cancelado?'Pedido cancelado':(['AGENDADA','EM_TRANSPORTE','ENTREGUE','PROBLEMA_NA_ENTREGA'].includes(entrega)?'Agendamento registrado':'Aguardando agendamento')+(p.dataPrevista?dt('Previsão:',p.dataPrevista):''));
    add(list,'Em transporte',entrega==='ENTREGUE'||p.status==='ENTREGUE'?'done':entrega==='PROBLEMA_NA_ENTREGA'?'stopped':entrega==='EM_TRANSPORTE'||p.status==='EM_TRANSPORTE'?'active':cancelado||entrega==='CANCELADA'?'stopped':'pending',entrega==='PROBLEMA_NA_ENTREGA'?'Problema na entrega — aguarde contato da marcenaria':entrega==='EM_TRANSPORTE'||p.status==='EM_TRANSPORTE'?'Em transporte':entrega==='ENTREGUE'||p.status==='ENTREGUE'?'Transporte concluído':cancelado||entrega==='CANCELADA'?'Cancelado':'Aguardando envio');
    const entregue=entrega==='ENTREGUE'||p.status==='ENTREGUE';
    add(list,'Entregue',entregue?'done':cancelado||entrega==='CANCELADA'?'stopped':'pending',entregue?'Entrega confirmada'+dt('em',p.dataEntrega):cancelado||entrega==='CANCELADA'?'Cancelado':'Aguardando confirmação');
    if(!cancelado&&entrega!=='CANCELADA'&&p.modalidadeTransporte==='TERCEIRIZADO'){
      if(p.transportadora)root.append(el('p','Transportadora: '+p.transportadora));
      if(p.codigoRastreio)root.append(el('p','Código de rastreio: '+p.codigoRastreio));
    }
    if(cancelado)root.append(el('p','Pedido cancelado. Entre em contato com a marcenaria para mais informações.'));
    return root;
  }
  window.MWTimeline={render};
})();
