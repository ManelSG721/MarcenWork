/* MarcenWork — ponte de navegação DEMONSTRATIVA — lotes 01–03/04.
   Não implementa autenticação, autorização real, backend ou persistência remota.
   Novos módulos serão integrados quando os próximos arquivos forem recebidos. */
(() => {
  'use strict';
  const page = document.body.dataset.mwScreen;
  const routes = {
    login:'01-login.html', admin:'02-painel-administrador.html', employee:'03-painel-funcionario.html',
    clients:'04-lista-clientes.html', clientForm:'05-cadastro-cliente.html', orders:'06-lista-pedidos.html',
    orderForm:'07-cadastro-edicao-pedido.html', orderDetail:'08-detalhes-pedido.html', itemForm:'09-item-medidas.html', estimate:'10-estimativa-materiais.html', materials:'11-lista-materiais.html', materialForm:'12-cadastro-edicao-material.html',
    production:'13-planejamento-producao.html', tracking:'14-acompanhamento-producao.html', stageForm:'15-atualizacao-etapa.html', history:'16-historico-producao.html', deliveries:'17-lista-entregas.html', deliveryForm:'18-cadastro-agendamento-entrega.html', deliveryUpdate:'19-atualizacao-entrega.html', reports:'20-relatorios.html', users:'21-lista-usuarios.html', userForm:'22-cadastro-edicao-usuario.html'
  };
  function go(target, query='') { window.location.href = target+query; }
  function notify(message) {
    let toast=document.getElementById('mw-demo-notification');
    if (!toast) {
      toast=document.createElement('div');toast.id='mw-demo-notification';
      toast.setAttribute('role','status');
      Object.assign(toast.style, {position:'fixed',right:'20px',bottom:'20px',zIndex:'9999',
        maxWidth:'360px',padding:'12px 16px',background:'#ffffff',color:'#4d3326',
        border:'1px solid #d6c3b8',borderRadius:'10px',boxShadow:'0 8px 30px #3b221b20',
        font:'14px Inter, sans-serif'});
      document.body.appendChild(toast);
    }
    toast.textContent=message;
  }
  const routeMenu={
    'Início': ()=>sessionStorage.getItem('mw_role_demo')==='funcionario'?routes.employee:routes.admin,
    'Clientes':()=>routes.clients, 'Pedidos':()=>routes.orders, 'Materiais':()=>routes.materials,
    'Produção':()=>sessionStorage.getItem('mw_role_demo')==='funcionario'?routes.tracking:routes.production, 'Entregas':()=>routes.deliveries,
    'Relatórios':()=>routes.reports, 'Usuários':()=>routes.users, 'Sair':()=>routes.login
  };
  // Link only to actual screens received in these two lots.
  document.querySelectorAll('aside a[href="#"], nav a[href="#"]').forEach(a=>{
    let label=a.textContent.trim();
    // Material Symbols can appear as literal ligature names. Use final visible label.
    for (const key of Object.keys(routeMenu)) if(label===key||label.endsWith(' '+key)) {label=key;break;}
    if(routeMenu[label]) {
      const blocked=sessionStorage.getItem('mw_role_demo')==='funcionario' && ['Clientes','Materiais','Relatórios','Usuários'].includes(label);
      if(blocked){a.removeAttribute('href'); a.setAttribute('aria-disabled','true');a.style.opacity='0.5';}
      else a.setAttribute('href',routeMenu[label]());
    }
    else a.addEventListener('click',e=>{e.preventDefault();notify('O módulo '+label+' será integrado ao recebermos o próximo lote.');});
  });
  document.querySelectorAll('button').forEach(b=>{
    if(b.textContent.trim().endsWith('Sair')) b.addEventListener('click',()=>{sessionStorage.removeItem('mw_role_demo');go(routes.login);});
  });
  document.querySelectorAll('a[href="01-login.html"]').forEach(a=>a.addEventListener('click',()=>sessionStorage.removeItem('mw_role_demo')));
  if(page==='01') {
    const loginForm=document.querySelector('form');
    if(loginForm) loginForm.addEventListener('submit',e=>{
      e.preventDefault();
      if(!loginForm.reportValidity())return;
      const email=(document.getElementById('email')?.value||'').trim().toLowerCase();
      const role=email==='funcionario@demo.marcenwork.local'?'funcionario':'administrador';
      sessionStorage.setItem('mw_role_demo',role);
      // Demo navigation ONLY. It accepts any non-empty password; never use as authentication.
      go(role==='funcionario'?routes.employee:routes.admin);
    });
  }
  if(page==='03') {
    document.querySelectorAll('button').forEach(b=>{
      const label=b.textContent.trim();
      if(label.endsWith('Atualizar')) b.addEventListener('click',()=>go(routes.stageForm));
      if(label.endsWith('Ver')) b.addEventListener('click',()=>go(routes.tracking));
    });
  }
  const storageKey='marcenwork_demo_clientes_lote01';
  function initialClients(table) {
    return [...table.querySelectorAll('tbody tr')].map(row=>{
      const c=[...row.querySelectorAll('td')];
      return {id:(c[0]?.textContent||'').trim().replace('#',''),
        nome:(c[1]?.textContent||'').trim(),
        telefone:(c[2]?.textContent||'').trim(),
        email:(c[3]?.textContent||'').trim(),cpf:'',endereco:''};
    }).filter(x=>x.id);
  }
  function clients() { try {return JSON.parse(localStorage.getItem(storageKey)||'[]');}catch{return [];} }
  function saveClients(data){localStorage.setItem(storageKey,JSON.stringify(data));}
  if(page==='04' && !window.MW_REAL) {
    const table=document.querySelector('table');const tbody=table?.querySelector('tbody');
    if(table&&tbody) {
      let records=clients();
      if(!localStorage.getItem(storageKey)) {records=initialClients(table);saveClients(records);}
      const template=tbody.querySelector('tr')?.cloneNode(true);
      const search=document.querySelector('input[placeholder*="Pesquisar"]');
      function render(){
        const query=(search?.value||'').trim().toLocaleLowerCase('pt-BR');
        tbody.innerHTML='';
        records.filter(c=>(c.nome+' '+c.telefone+' '+c.email).toLocaleLowerCase('pt-BR').includes(query)).forEach(c=>{
          if(!template)return;
          const row=template.cloneNode(true);row.dataset.clientId=c.id;
          const cells=row.querySelectorAll('td');
          [('#'+c.id),c.nome,c.telefone,c.email].forEach((v,i)=>{if(cells[i])cells[i].textContent=v;});
          row.querySelectorAll('[aria-label]').forEach(b=>{
            const old=b.getAttribute('aria-label')||'';
            const act=old.split(' ')[0];b.setAttribute('aria-label',act+' '+c.nome);
          });
          tbody.appendChild(row);
        });
      }
      render(); search?.addEventListener('input',render);
      document.querySelectorAll('button').forEach(b=>{
        if(b.textContent.includes('Novo Cliente'))b.addEventListener('click',()=>go(routes.clientForm));
      });
      tbody.addEventListener('click',e=>{
        const button=e.target.closest('button');if(!button)return;
        const id=button.closest('tr')?.dataset.clientId;
        const label=button.getAttribute('aria-label')||'';
        if(label.startsWith('Editar '))go(routes.clientForm+'?id='+encodeURIComponent(id));
        if(label.startsWith('Visualizar '))go(routes.clientForm+'?id='+encodeURIComponent(id)+'&modo=visualizar');
        if(label.startsWith('Excluir '))notify('Exclusão indisponível neste protótipo: exige verificar pedidos vinculados no backend.');
      });
    }
  }
  if(page==='05' && !window.MW_REAL) {
    const form=document.querySelector('form');
    const params=new URLSearchParams(location.search);
    const id=params.get('id');const isView=params.get('modo')==='visualizar';
    const records=clients();const selected=id?records.find(c=>c.id===id):null;
    const fieldmap={nome:'nome-completo',cpf:'cpf',telefone:'telefone',email:'email',endereco:'endereco'};
    if(selected) Object.entries(fieldmap).forEach(([k,field])=>{const el=document.getElementById(field);if(el)el.value=selected[k]||'';});
    const heading=[...document.querySelectorAll('h1,h2')].find(e=>e.textContent.includes('Novo Cliente'));
    if(heading&&selected)heading.textContent=isView?'Visualizar Cliente':'Editar Cliente';
    if(isView) {
      Object.values(fieldmap).forEach(field=>{const el=document.getElementById(field);if(el)el.readOnly=true;});
    }
    document.querySelectorAll('button').forEach(b=>{
      const label=b.textContent.trim();
      if(label==='Voltar'||label==='Cancelar')b.addEventListener('click',()=>go(routes.clients));
      if(label==='Salvar'){
        if(isView){b.style.display='none';return;}
        b.addEventListener('click',()=>{
          if(!form?.reportValidity())return;
          const newRecord={...selected};
          for(const [k,field] of Object.entries(fieldmap))newRecord[k]=(document.getElementById(field)?.value||'').trim();
          if(!newRecord.nome){notify('Informe o nome do cliente.');return;}
          let all=clients();
          if(selected) all=all.map(c=>c.id===id?{...c,...newRecord}:c);
          else {const largest=all.reduce((v,c)=>Math.max(v,parseInt(c.id,10)||0),0);newRecord.id=String(largest+1).padStart(3,'0');all.push(newRecord);}
          saveClients(all);go(routes.clients);
        });
      }
    });
  }
  if(page==='06' && !window.MW_REAL) {
    const search=document.getElementById('search-input');
    const status=document.getElementById('status-filter');
    const rows=[...document.querySelectorAll('table tbody tr')];
    const pageSize=5;
    let pageIndex=0;
    const filter=()=>{
      const q=(search?.value||'').toLocaleLowerCase('pt-BR').trim();
      const s=(status?.selectedOptions?.[0]?.textContent||'Todos').trim();
      const matches=rows.filter(row=>{
        const cells=row.querySelectorAll('td');
        const matchText=[cells[0]?.textContent,cells[1]?.textContent].join(' ').toLocaleLowerCase('pt-BR').includes(q);
        const matchesStatus=s==='Todos'||(cells[4]?.textContent||'').trim()===s;
        return matchText&&matchesStatus;
      });
      const pages=Math.max(1,Math.ceil(matches.length/pageSize));
      pageIndex=Math.max(0,Math.min(pageIndex,pages-1));
      const start=pageIndex*pageSize;
      const visible=matches.slice(start,start+pageSize);
      rows.forEach(row=>{row.style.display=visible.includes(row)?'':'none';});
      const count=document.getElementById('orders-count');
      if(count)count.textContent=matches.length
        ?`Exibindo ${start+1}–${start+visible.length} de ${matches.length} pedidos`
        :'Nenhum pedido encontrado';
      const pagination=document.querySelector('[data-purpose="orders-pagination"]');
      pagination?.querySelectorAll('[data-page]').forEach(button=>{
        const pageNumber=Number(button.dataset.page);
        button.hidden=pageNumber>pages;
        const active=pageNumber===pageIndex+1;
        button.style.backgroundColor=active?'#7c4e2d':'';
        button.style.color=active?'#ffffff':'';
        button.style.border=active?'0':'';
      });
    };
    document.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();filter();});
    document.querySelectorAll('button').forEach(b=>{
      if(b.textContent.trim()==='Buscar')b.addEventListener('click',filter);
      if(b.textContent.trim().toLowerCase().includes('novo pedido'))b.addEventListener('click',()=>go(routes.orderForm));
      if(['Ver','Editar'].includes(b.textContent.trim()))b.addEventListener('click',()=>{ const row=b.closest('tr');const id=(row?.querySelector('td')?.textContent||'').trim();if(b.textContent.trim()==='Ver')go(routes.orderDetail+(id==='#1024'?'':'?demo=exemplo'));else go(routes.orderForm+(id==='#1024'?'?id=1024':'?demo=exemplo')); });
    });
    status?.addEventListener('change',()=>{pageIndex=0;filter();});
    search?.addEventListener('input',()=>{pageIndex=0;filter();});
    document.querySelectorAll('[data-purpose="orders-pagination"] [data-page]').forEach(button=>{
      button.addEventListener('click',()=>{pageIndex=Number(button.dataset.page)-1;filter();});
    });
    filter();
  }
})();
