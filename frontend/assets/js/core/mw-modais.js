/* MarcenWork — modais de operações reais; preservam contratos da API da Etapa 5.
   Sem bibliotecas externas, sem dados fictícios e sem gravação automática. */
(() => {
  'use strict';
  const el = (tag, className='', value) => {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(value!==undefined)node.textContent=String(value);
    return node;
  };
  const numero = n => Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:3});
  const descricaoStatus={PENDENTE:'Pendente',EM_ANDAMENTO:'Em andamento',CONCLUIDA:'Concluída'};
  const unidadeArea = m => ['m²','m2','metro quadrado','metros quadrados'].includes(String(m.unidadeMedida||'').toLowerCase().trim());
  function criar({titulo,subtitulo=''}) {
    const dialog=el('dialog','mw-dialog');dialog.setAttribute('aria-modal','true');
    const head=el('header','mw-dialog__header');
    const t=el('div');const h=el('h2','mw-dialog__title',titulo);const sub=el('p','mw-dialog__subtitle',subtitulo);
    h.id='mw-dialog-titulo-'+Math.random().toString(36).slice(2);dialog.setAttribute('aria-labelledby',h.id);
    t.append(h,sub);const closeBtn=el('button','mw-dialog__close','×');closeBtn.type='button';closeBtn.setAttribute('aria-label','Fechar janela');
    const body=el('div','mw-dialog__body');const footer=el('footer','mw-dialog__footer');head.append(t,closeBtn);dialog.append(head,body,footer);
    document.body.append(dialog);
    const fechar=()=>{if(dialog.open)dialog.close();dialog.remove();};
    closeBtn.addEventListener('click',fechar);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.showModal();return {dialog,body,footer,fechar,closeBtn};
  }
  function button(label,{primary=false,danger=false,action=null}={}){
    const b=el('button','mw-dialog__button'+(primary?' mw-dialog__button--primary':'')+(danger?' mw-dialog__button--danger':''),label);
    b.type='button';if(action)b.addEventListener('click',action);return b;
  }
  function field(label,input){const box=el('label','mw-dialog__field');box.append(el('span','',label),input);return box;}
  function input(type='text',value=''){const x=el('input');x.type=type;x.value=value;return x;}
  function select(options,defaultValue=''){const x=el('select');options.forEach(([value,label])=>x.add(new Option(label,String(value))));x.value=String(defaultValue);return x;}
  function showError(node,error){node.hidden=false;node.textContent=error?.message||String(error);}
  function row(a,b){const r=el('div','mw-dialog__grid');r.append(a,b);return r;}
  function metric(label,value,emphasis=false){const m=el('div','mw-dialog__metric'+(emphasis?' mw-dialog__metric--main':''));m.append(el('small','',label),el('strong','',value));return m;}
  function setBusy(buttons,flag){buttons.forEach(b=>b.disabled=flag);}

  /** Confirmações sem window.confirm, com escolha explícita. */
  function confirmar({titulo='Confirmar ação',mensagem,detalhes='',confirmar='Confirmar',danger=false}){
    return new Promise(resolve=>{
      const m=criar({titulo,subtitulo:'Confira as informações antes de prosseguir.'});
      let decidido=false;
      const concluir=value=>{if(decidido)return;decidido=true;m.fechar();resolve(value);};
      m.closeBtn.addEventListener('click',()=>concluir(false));m.dialog.addEventListener('close',()=>concluir(false),{once:true});
      m.dialog.addEventListener('cancel',event=>{event.preventDefault();concluir(false);});
      m.body.append(el('p','',mensagem));if(detalhes)m.body.append(el('div','mw-dialog__summary',detalhes));
      m.footer.append(button('Voltar',{action:()=>concluir(false)}),button(confirmar,{primary:!danger,danger,action:()=>concluir(true)}));
    });
  }

  /** Tela 10: utiliza os endpoints originais /estimativa e /estimativa/aplicar. */
  async function estimativa({api,itemId,item,medidas=[],materiais=[],records=[],onSaved=async()=>{}}){
    const m=criar({titulo:'Gerar estimativa de materiais',subtitulo:'Cálculo simplificado a partir das medidas do móvel. Não é plano de corte.'});
    const nome=item?.nome||('Item #'+itemId);
    m.body.append(el('div','mw-dialog__summary',nome+' — Pedido #'+(item?.idPedido||'—')));
    const modeloInicial=/mesa/i.test(nome+' '+(item?.tipoMovel||''))?'TAMPO_MESA':/painel/i.test(item?.tipoMovel||'')?'PAINEL':'CAIXA_SEM_PORTAS';
    const modelo=select([['TAMPO_MESA','Tampo de mesa'],['PAINEL','Painel'],['CAIXA_SEM_PORTAS','Caixa sem portas']],modeloInicial);
    const margem=input('number','10');margem.min='0';margem.max='30';margem.step='0.5';
    m.body.append(row(field('Modelo de cálculo *',modelo),field('Margem de perda (%) *',margem)));
    const comp=materiais.filter(unidadeArea);
    const material=select([['','Selecione um material em m²'],...comp.map(o=>[o.idMaterial,o.nome+' — '+o.unidadeMedida])]);
    m.body.append(field('Material para o cálculo *',material));
    const detalhes=medidas.length ? medidas.map((md,i)=>`${i+1}: ${numero(md.largura)} × ${numero(md.altura)} × ${numero(md.profundidade)} cm`).join('  |  ') : 'Nenhuma medida cadastrada';
    m.body.append(el('p','mw-dialog__muted','Medidas cadastradas: '+detalhes));
    const results=el('section','mw-dialog__results');results.hidden=true;results.append(el('h3','','Resultado da estimativa'));
    const metrics=el('div','mw-dialog__metrics');const info=el('p','mw-dialog__muted');results.append(metrics,info);m.body.append(results);
    const err=el('div','mw-dialog__alert');err.hidden=true;m.body.append(err);
    if(!comp.length)showError(err,'Cadastre primeiro um material com unidade m² na Tela 12. O cálculo pode ser visualizado, mas não salvo.');
    let preview=null,signature='';
    const chave=()=>[modelo.value,margem.value,material.value].join('|');
    const salvar=button('Salvar e reservar',{primary:true});salvar.disabled=true;
    const calcular=button('Calcular');
    const cancelar=button('Cancelar',{action:m.fechar});
    m.footer.append(cancelar,calcular,salvar);
    const limpar=()=>{preview=null;signature='';results.hidden=true;salvar.disabled=true;};
    material.addEventListener('change',limpar);modelo.addEventListener('change',limpar);margem.addEventListener('input',limpar);
    calcular.addEventListener('click',async()=>{
      const perda=Number(margem.value.replace(',','.'));
      if(!Number.isFinite(perda)||perda<0||perda>30){showError(err,'Informe uma margem de perda entre 0% e 30%.');return;}
      err.hidden=true;setBusy([calcular,salvar],true);
      try{
        preview=await api('/itens/'+itemId+'/estimativa?modelo='+encodeURIComponent(modelo.value)+'&perdaPercentual='+encodeURIComponent(perda));
        signature=chave();metrics.replaceChildren();
        metrics.append(metric('Área líquida',numero(preview.areaLiquidaM2)+' m²'),metric('Perda aplicada',numero(perda)+'%'),
          metric('Total estimado',numero(preview.areaComPerdaM2)+' m²',true),metric('Fita de borda (referência)',numero(preview.bordaLinearMetros)+' m'));
        info.textContent=`Cálculo exibido pelo backend para ${modelo.options[modelo.selectedIndex].text}. A fita de borda é informativa e não será registrada automaticamente.`;
        if(material.value){const estoque=(await api('/estoque')).find(x=>x.idMaterial===Number(material.value));const reservas=await api('/estoque/itens/'+itemId+'/reservas');const atual=reservas.find(x=>x.idMaterial===estoque?.idMaterial);info.textContent+=` Disponível: ${numero(Number(estoque?.disponivel||0)+Number(atual?.quantidade||0))} m² (incluindo a reserva atual deste item). A reserva integral será verificada ao salvar.`;}results.hidden=false;
      }catch(e){preview=null;showError(err,e);}
      finally{calcular.disabled=false;salvar.disabled=!preview||!comp.length;}
    });
    let salvando=false;
    salvar.addEventListener('click',async()=>{
      if(salvando)return;
      if(!preview||signature!==chave())return showError(err,'Clique em Calcular novamente antes de salvar.');
      const idMaterial=Number(material.value);if(!idMaterial)return showError(err,'Escolha o material em m² antes de salvar.');
      const existe=records.some(it=>it.idMaterial===idMaterial);
      salvando=true;
      if(existe && !await confirmar({titulo:'Substituir estimativa?',mensagem:'Já existe uma quantidade cadastrada para esse material. Deseja substituir pelo novo cálculo?',detalhes:material.options[material.selectedIndex].text,confirmar:'Substituir estimativa'})){salvando=false;return;}
      err.hidden=true;setBusy([calcular,salvar],true);
      try{
        const resultado=await api('/itens/'+itemId+'/estimativa/aplicar',{method:'POST',body:{modelo:modelo.value,perdaPercentual:Number(margem.value.replace(',','.')),idMaterial,sobrescrever:existe}});
        await onSaved();m.fechar();if(!resultado.reservado)window.MW6.message('Estimativa salva','Reserva integral pendente. Confira as estimativas que precisam de revisão ou reponha os materiais e confirme a reserva na tela de estimativa.');
      }catch(e){showError(err,e);setBusy([calcular,salvar],false);}finally{salvando=false;}
    });
    return m.dialog;
  }

  /** Confirmação independente: somente a API de atualização efetua a baixa. */
  async function confirmarRetirada({api,itemId}){
    if(!itemId)throw Error('Móvel não encontrado.');
    const reservas=await api('/estoque/itens/'+itemId+'/reservas');
    return new Promise(resolve=>{
      const m=criar({titulo:'Confirmar retirada de materiais',subtitulo:'Confira os materiais reservados antes de iniciar o corte.'});
      m.dialog.classList.add('mw-dialog--retirada');
      let decidido=false;
      const concluir=value=>{if(decidido)return;decidido=true;m.fechar();resolve(value);};
      m.closeBtn.addEventListener('click',()=>concluir(false));
      m.dialog.addEventListener('close',()=>concluir(false),{once:true});
      m.dialog.addEventListener('cancel',event=>{event.preventDefault();concluir(false);});
      if(!Array.isArray(reservas)||!reservas.length){
        m.body.append(el('p','mw-dialog__alert','Nenhum material reservado. Solicite a reserva ao administrador antes de iniciar o corte.'));
        m.footer.append(button('Voltar',{action:()=>concluir(false)}));return;
      }
      const lista=el('ul','mw-dialog__reservas');
      reservas.forEach(r=>{const li=el('li');li.append(el('span','',r.nome),el('strong','',numero(r.quantidade)+' '+r.unidade));lista.append(li);});
      m.body.append(lista,el('p','','Confirme somente após retirar fisicamente todos os materiais listados. A baixa será realizada automaticamente ao iniciar o corte.'));
      const voltar=button('Voltar',{action:()=>concluir(false)});
      m.footer.append(voltar,button('Confirmar retirada',{primary:true,action:()=>concluir(true)}));voltar.focus();
    });
  }

  /** Tela 14: atualizar a etapa sem sair da tela de acompanhamento. */
  async function atualizarEtapa({api,etapa,item,onSaved=()=>location.reload()}){
    const id=etapa?.idEtapa;if(!id)throw Error('Etapa não encontrada.');
    const estados=etapa.status==='PENDENTE'?[['EM_ANDAMENTO','Em andamento'],['CONCLUIDA','Concluída']]:etapa.status==='EM_ANDAMENTO'?[['CONCLUIDA','Concluída']]:[];
    if(!estados.length)throw Error('Esta etapa já está concluída. Consulte seu histórico.');
    const m=criar({titulo:'Atualizar etapa da produção',subtitulo:'A ordem Corte → Montagem → Acabamento será validada pelo backend.'});
    m.body.append(el('div','mw-dialog__summary',(item?.nome||'Móvel')+' — Pedido #'+(item?.idPedido||'—')));
    const a=el('p','mw-dialog__step','Etapa: '+etapa.nomeEtapa+' | Status atual: '+(descricaoStatus[etapa.status]||etapa.status));m.body.append(a);
    const novo=select(estados,estados[0][0]);const responsavel=input('text',window.MWAuth?.usuario()?.nome||'Usuário autenticado');responsavel.readOnly=true;
    m.body.append(row(field('Novo status *',novo),field('Responsável',responsavel)));
    const retirar=etapa.nomeEtapa==='CORTE'&&etapa.status==='PENDENTE';
    const obs=el('textarea');obs.rows=3;obs.maxLength=1000;obs.placeholder=etapa.atrasada?'Informe a justificativa do atraso ao concluir.':'Descreva o que foi realizado (opcional)';m.body.append(field('Observações',obs));
    const err=el('div','mw-dialog__alert');err.hidden=true;err.setAttribute('role','alert');m.body.append(err);
    const salvar=button('Salvar alteração',{primary:true}),cancelar=button('Cancelar',{action:m.fechar});m.footer.append(cancelar,salvar);
    let ocupado=false;
    m.dialog.addEventListener('cancel',event=>{if(ocupado)event.preventDefault();});
    salvar.addEventListener('click',async()=>{
      if(ocupado)return;
      ocupado=true;err.hidden=true;setBusy([salvar,cancelar,m.closeBtn,novo,obs],true);
      try{
        if(retirar&&!await confirmarRetirada({api,itemId:item?.idItem}))return;
        await api('/etapas/'+id+'/status',{method:'PATCH',body:{status:novo.value,idUsuario:window.MWAuth?.usuario()?.idUsuario,observacao:obs.value.trim(),retiradaConfirmada:retirar}});
        m.fechar();onSaved();
      }catch(e){showError(err,e);}
      finally{ocupado=false;setBusy([salvar,cancelar,m.closeBtn,novo,obs],false);if(m.dialog.open)salvar.focus();}
    });
    return m.dialog;
  }

  /** Tela 17: agendamento guiado no lugar da navegação obrigatória à Tela 18. */
  async function agendarEntrega({api,pedidos=[],clientes=[],entregas=[],onSaved=()=>location.reload()}){
    const livres=pedidos.filter(p=>p.status==='CONCLUIDO'&&!entregas.some(e=>e.idPedido===p.idPedido&&e.status!=='CANCELADA'));
    const m=criar({titulo:'Agendamento de entrega',subtitulo:'Cadastre uma entrega ou reagende uma entrega cancelada. O histórico será preservado.'});
    const clientesMap=new Map(clientes.map(c=>[c.idCliente,c]));
    const pedido=select([['','Selecione um pedido concluído'],...livres.map(p=>[p.idPedido,'Pedido #'+p.idPedido+' — '+(clientesMap.get(p.idCliente)?.nome||'Cliente #'+p.idCliente)+(entregas.some(e=>e.idPedido===p.idPedido&&e.status==='CANCELADA')?' (reagendar)':'')])]);
    m.body.append(field('Pedido pronto para entrega *',pedido));
    const cliente=input();cliente.readOnly=true;const endereco=input();endereco.placeholder='Rua, número, bairro e cidade';
    m.body.append(row(field('Cliente',cliente),field('Endereço da entrega *',endereco)));
    const data=input('date');data.required=true;data.min=window.MW.hojeISO();data.max=window.MW.limiteData();
    const responsavel=input();responsavel.placeholder='Nome do responsável pelo transporte';
    m.body.append(field('Data prevista *',data));
    const modalidade=select([['PROPRIO','Transporte próprio'],['TERCEIRIZADO','Transportadora terceirizada']],'PROPRIO');
    m.body.append(field('Modalidade de transporte *',modalidade));
    const veiculo=input();veiculo.placeholder='Ex.: caminhão pequeno (opcional)';const obs=el('textarea');obs.rows=2;obs.placeholder='Instruções de entrega (opcional)';
    const proprio=row(field('Responsável pelo transporte *',responsavel),field('Veículo (opcional)',veiculo));
    const empresa=input(),contato=input(),rastreio=input();empresa.maxLength=150;contato.maxLength=150;rastreio.maxLength=100;responsavel.maxLength=120;veiculo.maxLength=100;
    const terceiro=el('div');terceiro.append(field('Transportadora *',empresa),row(field('Contato (opcional)',contato),field('Código de rastreio (opcional)',rastreio)));
    const alternar=()=>{const t=modalidade.value==='TERCEIRIZADO';proprio.style.display=t?'none':'';terceiro.style.display=t?'':'none';};
    modalidade.addEventListener('change',alternar);alternar();m.body.append(proprio,terceiro,field('Observações',obs));
    const hint=el('p','mw-dialog__muted','Salvar como pendente registra a entrega. Agendar entrega também altera o status para Agendada.');m.body.append(hint);
    const err=el('div','mw-dialog__alert');err.hidden=true;m.body.append(err);
    pedido.addEventListener('change',()=>{const p=livres.find(x=>x.idPedido===Number(pedido.value)),c=clientesMap.get(p?.idCliente);cliente.value=c?.nome||'';endereco.value=c?.endereco||'';});
    const cancelar=button('Cancelar',{action:m.fechar}),pendente=button('Salvar pendente'),agendar=button('Agendar entrega',{primary:true});
    m.footer.append(cancelar,pendente,agendar);
    if(!livres.length){showError(err,'Nenhum pedido disponível para agendamento ou reagendamento. Conclua a produção antes de agendar.');pendente.disabled=true;agendar.disabled=true;}
    async function gravar(agendada){
      const idPedido=Number(pedido.value);
      if(!livres.some(p=>p.idPedido===idPedido))return showError(err,'Escolha um pedido concluído sem entrega ativa.');
      const t=modalidade.value==='TERCEIRIZADO';
      if(!endereco.value.trim()||!data.value||!(t?empresa.value.trim():responsavel.value.trim()))return showError(err,'Preencha o endereço, a data prevista e '+(t?'a transportadora.':'o responsável.'));
      if(!window.MW.dataValida(data.value,window.MW.hojeISO()))return showError(err,'Data prevista deve ser hoje ou futura, até cinco anos.');
      err.hidden=true;setBusy([pendente,agendar],true);let criada=null;
      try{
        criada=await api('/pedidos/'+idPedido+'/entrega',{method:'POST',body:{enderecoEntrega:endereco.value.trim(),dataPrevista:data.value,modalidadeTransporte:modalidade.value,responsavelTransporte:t?null:responsavel.value.trim(),veiculo:t?null:veiculo.value.trim(),transportadora:t?empresa.value.trim():null,contatoTransportadora:t?contato.value.trim():null,codigoRastreio:t?rastreio.value.trim():null,observacao:obs.value.trim()}});
        if(agendada)await api('/entregas/'+criada.id_entrega+'/status',{method:'PATCH',body:{status:'AGENDADA',observacao:obs.value.trim()}});
        m.fechar();onSaved();
      }catch(e){
        if(criada){showError(err,'A entrega foi cadastrada, mas não foi possível atualizar o status. Volte à lista e abra a entrega para corrigir. '+(e?.message||''));pendente.disabled=true;agendar.disabled=true;}
        else{showError(err,e);setBusy([pendente,agendar],false);}
      }
    }
    pendente.addEventListener('click',()=>gravar(false));agendar.addEventListener('click',()=>gravar(true));return m.dialog;
  }
  window.MWModals={confirmar,confirmarRetirada,estimativa,atualizarEtapa,agendarEntrega};
})();
