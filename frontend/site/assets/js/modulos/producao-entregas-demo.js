/* MarcenWork — terceiro lote (13–18): navegação e interações DEMONSTRATIVAS.
   Dados apenas no navegador; não há API, autorização ou banco de dados.
   A validação definitiva das regras deve ocorrer no backend Spring Boot. */
(() => {
  'use strict';
  const page=document.body.dataset.mwScreen;
  if (!['13','14','15','16','17','18'].includes(page)) return;
  const url={production:'13-planejamento-producao.html', tracking:'14-acompanhamento-producao.html',
    update:'15-atualizacao-etapa.html', history:'16-historico-producao.html',
    deliveries:'17-lista-entregas.html', deliveryForm:'18-cadastro-agendamento-entrega.html', deliveryUpdate:'19-atualizacao-entrega.html'};
  const go=key=>{window.location.href=url[key]||key;};
  const norm=s=>(s||'').trim().toLocaleLowerCase('pt-BR');
  const label=b=>norm(b.textContent).replace(/^(logout|arrow_back)\s+/,'');
  const buttons=txt=>[...document.querySelectorAll('button')].filter(b=>label(b)===norm(txt));
  function notice(msg){
    let t=document.getElementById('mw-lote03-toast');
    if (!t){t=document.createElement('div');t.id='mw-lote03-toast';t.setAttribute('role','status');
      Object.assign(t.style,{position:'fixed',bottom:'20px',right:'20px',maxWidth:'410px',zIndex:'9999',
      padding:'13px 16px',background:'#fff',color:'#55341c',border:'1px solid #d6c3b8',borderRadius:'10px',
      boxShadow:'0 8px 28px #372a2a30',font:'14px Inter, sans-serif'});document.body.appendChild(t);}
    t.textContent=msg;
  }
  function read(key,fallback=null){try{const data=localStorage.getItem(key);return data?JSON.parse(data):fallback;}catch{return fallback;}}
  function write(key,value){localStorage.setItem(key,JSON.stringify(value));}
  const planKey='mw_demo_planejamento_1024';
  const stageKey='mw_demo_montagem_status_1024';
  const deliveryKey='mw_demo_entregas_lote03';
  const defaults={montagem:{responsavel:'Batista',prazo:'12/11/2026'},acabamento:{responsavel:'Batista',prazo:'16/11/2026'}};
  const plan=()=>read(planKey,defaults);
  const stage=()=>read(stageKey,null);
  const parsedate=s=>{
    const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec((s||'').trim());
    if(!m)return null;const d=new Date(+m[3],+m[2]-1,+m[1]);
    return d.getDate()===+m[1]&&d.getMonth()===+m[2]-1&&d.getFullYear()===+m[3]?d:null;
  };
  const dateStr=d=>new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}).format(d);
  const timeStr=d=>new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(d).replace(',','');
  // 13: Plan edits are stored locally as a demo, without editing historical status.
  if(page==='13'){
    const rows=[...document.querySelectorAll('table tbody tr')];const p=plan();
    ['montagem','acabamento'].forEach((k,i)=>{
      const row=rows[i+1];const s=row?.querySelector('select');const d=row?.querySelector('input');
      if(s){const matching=[...s.options].find(o=>norm(o.textContent)===norm(p[k].responsavel));if(matching)s.value=matching.value;}
      if(d)d.value=p[k].prazo;
    });
    // Status cannot be modified from the planning screen.
    if(stage()?.status==='Concluída'){
      const badge=rows[1]?.querySelector('td:last-child span');if(badge){badge.textContent='Concluída';badge.style.color='#2e7d32';badge.style.backgroundColor='#edf7ed';}
    }
    document.querySelector('form')?.addEventListener('submit',ev=>{
      ev.preventDefault();const next={};
      for(const [i,k] of ['montagem','acabamento'].entries()){
        const row=rows[i+1],s=row?.querySelector('select'),d=row?.querySelector('input');
        const due=parsedate(d?.value);
        if(!s?.value||!due){notice('Selecione o responsável e informe um prazo válido (dd/mm/aaaa) para '+k+'.');return;}
        next[k]={responsavel:s.selectedOptions[0].textContent.trim(),prazo:d.value.trim()};
      }
      const corte=parsedate('03/11/2026');
      if(parsedate(next.montagem.prazo)<corte||parsedate(next.acabamento.prazo)<parsedate(next.montagem.prazo)){
        notice('Os prazos devem respeitar a ordem Corte → Montagem → Acabamento.');return;
      }
      if(stage()?.status==='Concluída'&& (next.montagem.responsavel!==p.montagem.responsavel||next.montagem.prazo!==p.montagem.prazo)){
        notice('Não altere o planejamento da Montagem já concluída nesta demonstração.');return;
      }
      write(planKey,next);notice('Planejamento salvo somente neste navegador (demonstração).');
    });
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go('tracking')));
    document.querySelectorAll('a').forEach(a=>{if(a.textContent.trim()==='Voltar')a.href=url.tracking;});
  }
  // 14: Track the example order. Proposed stage changes have no effect until Save on 15.
  if(page==='14'){
    const rows=[...document.querySelectorAll('table tbody tr')],p=plan(),done=stage();
    [['montagem',1],['acabamento',2]].forEach(([k,i])=>{
      const tds=rows[i]?.querySelectorAll('td');if(!tds)return;
      if(tds[1])tds[1].textContent=p[k].responsavel;
      if(tds[3])tds[3].textContent=p[k].prazo;
    });
    if(done?.status==='Concluída'&&rows[1]){
      const tds=rows[1].querySelectorAll('td');
      if(tds[4])tds[4].textContent=done.date;
      const badge=tds[5]?.querySelector('span');if(badge){badge.textContent='Concluída';badge.style.color='#2e7d32';badge.style.backgroundColor='#edf7ed';}
      const act=tds[6]?.querySelector('button');if(act){act.textContent='Ver';act.dataset.mwHistory='1';}
    }
    document.querySelectorAll('button').forEach(b=>{
      const lab=label(b);
      if(lab==='atualizar')b.addEventListener('click',()=>go('update'));
      if(lab==='ver')b.addEventListener('click',()=>{if(b.dataset.mwHistory==='1'||b.closest('tr')===rows[0])go('history');else notice('Acabamento ainda não possui alterações registradas.');});
    });
    document.querySelectorAll('a').forEach(a=>{if(a.textContent.trim()==='Voltar')a.href=url.production;});
  }
  // 15: Never accept other statuses. The only allowed transition in this demo is
  // Montagem Em andamento -> Concluída after Corte already finished.
  if(page==='15'){
    const p=plan(),record=stage();
    const owner=document.getElementById('responsavel'),due=document.getElementById('prazo'),sel=document.getElementById('novoStatus'),end=document.getElementById('dataConclusao');
    if(owner){owner.value=p.montagem.responsavel;owner.readOnly=true;}
    if(due){due.value=p.montagem.prazo;due.readOnly=true;}
    if(sel){[...sel.options].forEach(o=>{if(!['Concluída','Em andamento'].includes(o.textContent.trim()))o.remove();});
      sel.value='concluida';}
    if(record?.status==='Concluída'){
      const currentBadge=[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Status atual')?.nextElementSibling;
      const currentText=currentBadge?.querySelectorAll('span')?.[1];
      if(currentText)currentText.textContent='Concluída';
      const currentDot=currentBadge?.querySelector('span');if(currentDot)currentDot.style.backgroundColor='#2e7d32';
      if(end)end.value=record.date;
      sel.disabled=true;
      notice('Montagem já foi concluída nesta demonstração. Consulte o histórico.');
    }
    document.querySelectorAll('[data-mw-action="voltar-producao"]').forEach(b=>b.addEventListener('click',()=>go('tracking')));
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go('tracking')));
    document.querySelector('[data-mw-action="salvar-etapa"]')?.addEventListener('click',()=>{
      if(record?.status==='Concluída'){notice('Esta etapa já está concluída.');return;}
      if(!sel||sel.selectedOptions[0]?.textContent.trim()!=='Concluída'){
        notice('Nenhuma mudança realizada. Escolha Concluída para concluir a Montagem.');return;
      }
      if(!parsedate(due.value)){notice('Prazo inválido: informe a data no formato dd/mm/aaaa.');return;}
      const dt=new Date();write(stageKey,{status:'Concluída',from:'Em andamento',date:dateStr(dt),datetime:timeStr(dt),user:p.montagem.responsavel,order:'1024'});
      go('tracking');
    });
  }
  // 16: Read-only history, filter by stage and time period; add a history row only
  // after Screen 15 saves a local demonstration change.
  if(page==='16'){
    const table=document.getElementById('history-table'),tbody=table?.querySelector('tbody'),record=stage();
    if(record?.status==='Concluída'&&tbody){
      const row=document.createElement('tr');row.className='hover:bg-[#faf8f5] transition-colors';
      const previousBadge='<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#fcf3e6] text-[#b26a15]">Em andamento</span>';
      const currentBadge='<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#edf7ed] text-[#2e7d32]">Concluída</span>';
      const td=(txt)=>{const x=document.createElement('td');x.className='py-4 px-6';x.textContent=txt;return x;};
      row.append(td(record.datetime),td('Montagem'));
      for(const content of [previousBadge,currentBadge]){const x=document.createElement('td');x.className='py-4 px-6';x.innerHTML=content;row.appendChild(x);}
      row.appendChild(td(record.user));tbody.appendChild(row);
      const range=document.getElementById('filter-period');if(range&&range.value.endsWith('10/11/2026'))range.value='01/11/2026 a '+dateStr(new Date());
    }
    const filter=()=>{
      const sel=document.getElementById('filter-stage'),period=document.getElementById('filter-period'),v=sel?.selectedOptions[0]?.textContent.trim()||'Todas as etapas';
      const match=period?.value.match(/(\d{2}\/\d{2}\/\d{4})\s+a\s+(\d{2}\/\d{2}\/\d{4})/);
      if(period?.value&&!match){notice('Informe o período no formato dd/mm/aaaa a dd/mm/aaaa.');return;}
      const a=match?parsedate(match[1]):null,b=match?parsedate(match[2]):null;
      if(match&&(!a||!b||a>b)){notice('Período inválido.');return;}
      [...tbody.querySelectorAll('tr')].forEach(tr=>{
        const c=tr.querySelectorAll('td'),d=parsedate((c[0]?.textContent||'').slice(0,10));
        tr.hidden=!(v==='Todas as etapas'||c[1]?.textContent.trim()===v) || (a&&d&&(d<a||d>b));
      });
    };
    document.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();filter();});
    document.getElementById('filter-stage')?.addEventListener('change',filter);
    document.querySelectorAll('a').forEach(a=>{if(a.textContent.trim()==='Voltar')a.href=url.tracking;});
  }
  // 17–18: Only one delivery per order in local demo. Existing example records
  // remain illustrative and only the extra delivery #1045 is stored in this browser.
  if(page==='17'){
    const table=document.querySelector('table'),tbody=table?.querySelector('tbody');
    const extra=read(deliveryKey,null);
    if(extra?.pedido==='1045'&&tbody){
      const template=tbody.querySelector('tr'),row=template?.cloneNode(true);
      if(row){const c=row.querySelectorAll('td');
        [('#'+extra.id),'#1045',extra.cliente,extra.data].forEach((v,i)=>{if(c[i])c[i].textContent=v;});
        if(c[4]){const span=c[4].querySelector('span');if(span){span.textContent='● '+extra.status;span.style.backgroundColor=extra.status==='Agendada'?'#eaf4ec':'#faeee2';span.style.color=extra.status==='Agendada'?'#2d7a38':'#b45309';}}
        row.dataset.mwAdded='1';tbody.appendChild(row);
      }
    }
    const footer=document.querySelector('[data-purpose="table-footer"]');
    const counter=footer?.querySelector('p');
    const pager=[...footer?.querySelectorAll('button')||[]];
    let pageIndex=0;
    function filter(){
      const q=norm(document.getElementById('search-input')?.value),s=norm(document.getElementById('status-filter')?.selectedOptions[0]?.textContent||'Todos');
      const matches=[...tbody?.querySelectorAll('tr')||[]].filter(row=>{
        const c=row.querySelectorAll('td');
        const ok=norm([c[0]?.textContent,c[1]?.textContent,c[2]?.textContent].join(' ')).includes(q);
        const st=norm(c[4]?.textContent).replace(/^●\s*/, '');
        return ok&&(s==='todos'||st===s);
      });
      const maxPages=Math.max(1,Math.ceil(matches.length/5));pageIndex=Math.min(pageIndex,maxPages-1);
      const start=pageIndex*5, subset=matches.slice(start,start+5);
      tbody?.querySelectorAll('tr').forEach(row=>{row.hidden=!subset.includes(row);});
      if(counter)counter.textContent=matches.length?`Mostrando ${start+1}–${start+subset.length} de ${matches.length} entregas`:'Nenhuma entrega encontrada';
      pager.forEach((b,i)=>{b.hidden=i>=maxPages;b.style.backgroundColor=i===pageIndex?'#7c4e2d':'';
        b.style.color=i===pageIndex?'#ffffff':'';});
    }
    buttons('Buscar').forEach(b=>b.addEventListener('click',filter));
    document.getElementById('search-input')?.addEventListener('input',()=>{pageIndex=0;filter();});
    document.getElementById('status-filter')?.addEventListener('change',()=>{pageIndex=0;filter();});
    pager.forEach((b,i)=>b.addEventListener('click',()=>{pageIndex=i;filter();}));
    filter();
    document.querySelectorAll('button').forEach(b=>{
      if(label(b)==='nova entrega')b.addEventListener('click',()=>go('deliveryForm'));
      if(['ver','editar'].includes(label(b)))b.addEventListener('click',()=>{
        const deliveryId=(b.closest('tr')?.querySelector('td')?.textContent||'').trim();
        if(deliveryId==='#0016')go('deliveryUpdate');
        else notice('Nesta demonstração a atualização completa está disponível para a entrega #0016. Os demais registros são exemplos de consulta.');
      });
    });
  }
  if(page==='18'){
    const form=document.querySelector('form');
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go('deliveries')));
    form?.addEventListener('submit',e=>{
      e.preventDefault();if(!form.reportValidity())return;
      const command=e.submitter?.textContent.trim()||'Salvar cadastro';
      const status=command==='Agendar entrega'?'Agendada':'Pendente';
      // UI references a fixed *completed* order #1045; any real project must
      // verify the production status and single-delivery constraint in backend.
      const fields=form.querySelectorAll('input');const [client,address,due,vehicle]=fields;
      const responsible=form.querySelector('select')?.value;
      if(!parsedate(due?.value)){notice('Informe uma data prevista válida (dd/mm/aaaa).');return;}
      if(!address?.value.trim()||!responsible){notice('Preencha endereço e responsável pelo transporte.');return;}
      if(read(deliveryKey,null)?.pedido==='1045'){
        notice('Já existe uma entrega demonstrativa vinculada ao pedido #1045. Não é permitido duplicá-la.');return;
      }
      const record={id:'0020',pedido:'1045',cliente:client?.value||'Ricardo Nunes',data:due.value.trim(),endereco:address.value.trim(),
        responsavel:responsible,veiculo:vehicle?.value||'',observacoes:form.querySelector('textarea')?.value||'',status};
      write(deliveryKey,record);go('deliveries');
    });
  }
})();
