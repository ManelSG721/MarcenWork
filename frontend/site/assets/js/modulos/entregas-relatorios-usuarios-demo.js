/* MarcenWork — Lote 04 (19–22). SOMENTE demonstração local.
   Sem API, banco, autenticação, autorização ou armazenamento de senhas.
   Exemplos de usuários são fictícios; não insira dados ou senhas reais. */
(() => {
  'use strict';
  const page = document.body.dataset.mwScreen;
  if (!['17','19','20'].includes(page)) return; // Telas 21 e 22 usam usuários reais na Etapa 5
  const route = {
    deliveryList:'17-lista-entregas.html', deliveryForm:'18-cadastro-agendamento-entrega.html',
    deliveryUpdate:'19-atualizacao-entrega.html', reports:'20-relatorios.html',
    users:'21-lista-usuarios.html', userForm:'22-cadastro-edicao-usuario.html'
  };
  const deliveryKey='mw_demo_delivery_status_0016';
  const usersKey='mw_demo_usuarios_lote04';
  const go=(name,q='')=>{window.location.href=(route[name]||name)+q;};
  const norm=s=>String(s||'').trim().toLocaleLowerCase('pt-BR');
  const label=b=>norm(b.textContent).replace(/^\s*(?:logout|arrow_back|save)\s+/,'');
  const safeRead=(key,fallback)=>{try {const s=localStorage.getItem(key);return s?JSON.parse(s):fallback;}catch{return fallback;}};
  const save=(key,obj)=>{try{localStorage.setItem(key,JSON.stringify(obj));return true;}catch{return false;}};
  function toast(message){
    let t=document.getElementById('mw-toast-04');
    if(!t){t=document.createElement('div');t.id='mw-toast-04';t.setAttribute('role','status');
      Object.assign(t.style,{position:'fixed',right:'20px',bottom:'20px',zIndex:'9999',maxWidth:'420px',padding:'14px 18px',
        background:'#fff',color:'#54341e',border:'1px solid #d6c3b8',borderRadius:'10px',
        boxShadow:'0 10px 30px #3b221b30',font:'14px Inter, sans-serif'});document.body.appendChild(t);}
    t.textContent=message;
  }
  const buttons=text=>[...document.querySelectorAll('button')].filter(b=>label(b)===norm(text));
  const displayDate=new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
  const officialStatuses={pendente:'Pendente',agendada:'Agendada',em_transporte:'Em transporte',entregue:'Entregue',problema_na_entrega:'Problema na entrega',cancelada:'Cancelada'};
  const colors={green:['#edf7ed','#2e7d32'], orange:['#fcf3e6','#b26a15'],red:['#fdecec','#a62d2d']};
  const badgeColor=s=>['Entregue','Agendada'].includes(s)?colors.green:
    ['Problema na entrega','Cancelada'].includes(s)?colors.red:colors.orange;
  // This changes only the one sample delivery explicitly identified across the mockups.
  if(page==='17'){
    const status=safeRead(deliveryKey,null);
    if(status){
      const row=[...document.querySelectorAll('table tbody tr')].find(tr=>(tr.querySelector('td')?.textContent||'').trim()==='#0016');
      const badge=row?.querySelectorAll('td')[4]?.querySelector('span');
      if(badge){badge.textContent='● '+status.status;const [bg,fg]=badgeColor(status.status);
        badge.style.backgroundColor=bg;badge.style.color=fg;}
    }
  }
  if(page==='19'){
    const stored=safeRead(deliveryKey,null),select=document.getElementById('status'),
      date=document.getElementById('delivery-date'),notes=document.getElementById('notes');
    const badge=[...document.querySelectorAll('section[data-purpose="resumo-entrega"] span')]
      .find(el=>norm(el.textContent)==='em transporte');
    if(notes){notes.style.opacity='1'; notes.value=stored?.notes||'';}
    if(date){date.readOnly=true;date.value=stored?.date||'';}
    if(stored){
      if(select){select.value=Object.keys(officialStatuses).find(k=>officialStatuses[k]===stored.status)||'em_transporte';}
      if(badge){badge.textContent=stored.status;const [bg,fg]=badgeColor(stored.status);
        badge.style.backgroundColor=bg;badge.style.color=fg;}
    }
    document.querySelectorAll('a').forEach(a=>{if(norm(a.textContent)==='voltar')a.href=route.deliveryList;});
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go('deliveryList')));
    buttons('Salvar atualização').forEach(b=>b.addEventListener('click',()=>{
      if(!select?.value||!officialStatuses[select.value]){toast('Selecione um status oficial de entrega.');return;}
      const status=officialStatuses[select.value];
      if(!window.confirm('Confirmar a atualização demonstrativa da entrega #0016 para "'+status+'"?'))return;
      // On first confirmed delivery, save today's actual date. Never use a future date.
      const actualDate=status==='Entregue'?(stored?.date||displayDate):'';
      const record={id:'0016',pedido:'1041',cliente:'Bruna Lima',status,date:actualDate,
        notes:notes?.value.trim()||'',updatedAt:new Date().toISOString()};
      if(!save(deliveryKey,record)){toast('Não foi possível salvar os dados locais neste navegador.');return;}
      go('deliveryList');
    }));
  }
  if(page==='20'){
    const cards=[...document.querySelectorAll('article[data-purpose]')];
    const plan=safeRead('mw_demo_planejamento_1024',null);
    const done=safeRead('mw_demo_montagem_status_1024',null);
    const escapeHtml=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const reportData=[
      {title:'Pedidos por Status',headers:['Status','Quantidade de pedidos visíveis'],rows:[['Em produção','3'],['Concluído','1'],['Pendente','1'],['Cancelado','1']],source:'Resumo apenas dos seis pedidos demonstrados na Tela 06; não corresponde ao total da marcenaria.'},
      {title:'Etapas por Responsável',headers:['Responsável','Etapa','Status'],rows:[
        ['Hugo','Corte','Concluída'],[(plan?.montagem?.responsavel||'Batista'),'Montagem',done?.status||'Em andamento'],
        [(plan?.acabamento?.responsavel||'Batista'),'Acabamento','Pendente'] ],source:'Exemplo do item Armário Aéreo, pedido #1024. Não representa todas as etapas da marcenaria.'},
      {title:'Materiais Estimados por Pedido',headers:['Pedido','Material','Quantidade estimada'],rows:[
        ['#1024','MDF 18 mm','2,40 m²'],['#1024','Fita de borda','7,50 m'],['#1024','Dobradiça','4 un'],['#1024','Puxador','2 un']],source:'Quantidades ilustrativas da Tela 10, sem cálculo automático validado.'}
    ];
    const dlg=document.createElement('dialog');dlg.id='mw-report-dialog';
    Object.assign(dlg.style,{maxWidth:'780px',width:'min(92vw,780px)',border:'1px solid #e8e2dc',borderRadius:'16px',padding:'0',background:'#fff',color:'#28231f',boxShadow:'0 20px 70px #0003'});
    document.body.appendChild(dlg);
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
    cards.forEach((card,i)=>card.querySelector('button')?.addEventListener('click',()=>{
      const data=reportData[i];if(!data)return;
      dlg.innerHTML='<div style="padding:26px;font:14px Inter, sans-serif">'
        +'<div style="display:flex;justify-content:space-between;gap:16px;align-items:center;margin-bottom:18px">'
        +'<h2 style="font-size:21px;font-weight:700;margin:0">'+escapeHtml(data.title)+'</h2>'
        +'<button type="button" data-close="1" aria-label="Fechar relatório" style="padding:8px 14px;border:1px solid #ded8d2;border-radius:8px;background:#fff;cursor:pointer">Fechar</button></div>'
        +'<p style="margin:0 0 16px;color:#806e60">Prévia de relatório — dados demonstrativos.</p>'
        +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;text-align:left">'
        +'<thead><tr>'+data.headers.map(h=>'<th style="padding:10px;border-bottom:1px solid #ddd;background:#fbf9f6">'+escapeHtml(h)+'</th>').join('')+'</tr></thead>'
        +'<tbody>'+data.rows.map(row=>'<tr>'+row.map(v=>'<td style="padding:10px;border-bottom:1px solid #eee">'+escapeHtml(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
        +'<p style="color:#7c4e2d;font-size:12px;margin-top:18px">'+escapeHtml(data.source)+'</p></div>';
      dlg.querySelector('[data-close]')?.addEventListener('click',()=>dlg.close());
      if(typeof dlg.showModal==='function')dlg.showModal();else{dlg.setAttribute('open','');}
    }));
  }
  const defaults=[
    {id:'001',nome:'João Silva',email:'joao@marcenwork.com',perfil:'Administrador',ativo:true},
    {id:'002',nome:'Carlos Mendes',email:'carlos@marcenwork.com',perfil:'Funcionário',ativo:true},
    {id:'003',nome:'Mariana Souza',email:'mariana@marcenwork.com',perfil:'Funcionário',ativo:false},
    {id:'004',nome:'Ricardo Alves',email:'ricardo@marcenwork.com',perfil:'Funcionário',ativo:true},
    {id:'005',nome:'Hugo',email:'hugo@marcenwork.com',perfil:'Funcionário',ativo:true},
    {id:'006',nome:'Batista',email:'batista@marcenwork.com',perfil:'Funcionário',ativo:true}
  ];
  function getUsers(){
    const saved=safeRead(usersKey,null);return Array.isArray(saved)?saved:defaults.map(u=>({...u}));
  }
  if(['21','22'].includes(page)){
    // Navigation guard for the demonstration only. This is NOT authentication/security.
    if(sessionStorage.getItem('mw_role_demo')==='funcionario'){
      window.location.replace('03-painel-funcionario.html');return;
    }
  }
  if(page==='21'){
    const table=document.querySelector('table'),tbody=table?.querySelector('tbody');
    const template=tbody?.querySelector('tr')?.cloneNode(true);
    const search=document.getElementById('search-user'),filterProfile=document.getElementById('filter-profile'),
      filterStatus=document.getElementById('filter-status');
    let users=getUsers();
    const counter=document.querySelector('[data-purpose="users-table-card"] footer');
    function render(){if(!tbody||!template)return;
      const term=norm(search?.value),role=filterProfile?.value||'todos',status=filterStatus?.value||'todas';
      const visible=users.filter(u=>
        (role==='todos'||norm(u.perfil)===(role==='administrador'?'administrador':'funcionário')) &&
        (status==='todas'||(u.ativo?'ativo':'inativo')===status) &&
        norm(u.nome+' '+u.email).includes(term));
      tbody.replaceChildren();
      visible.forEach(u=>{
        const tr=template.cloneNode(true);tr.dataset.userId=u.id;
        const cells=tr.querySelectorAll('td');
        if(cells.length!==6)return;
        cells[0].textContent='#'+u.id;cells[1].textContent=u.nome;cells[2].textContent=u.email;
        const roleBadge=cells[3].querySelector('span');if(roleBadge)roleBadge.textContent=u.perfil;
        const statusBadge=cells[4].querySelector('span');if(statusBadge){statusBadge.textContent=u.ativo?'Ativo':'Inativo';
          statusBadge.style.backgroundColor=u.ativo?'#edf7ed':'#f3f4f6';statusBadge.style.color=u.ativo?'#2e7d32':'#6b7280';}
        const bs=cells[5].querySelectorAll('button');if(bs[0])bs[0].textContent='Editar';if(bs[1])bs[1].textContent=u.ativo?'Inativar':'Ativar';
        tbody.appendChild(tr);
      });
      if(counter)counter.textContent=`Mostrando ${visible.length} de ${users.length} registros`;
    }
    render();
    [search,filterProfile,filterStatus].forEach(el=>el?.addEventListener(el===search?'input':'change',render));
    buttons('+ Novo usuário').forEach(b=>b.addEventListener('click',()=>go('userForm')));
    tbody?.addEventListener('click',e=>{
      const button=e.target.closest('button');if(!button)return;
      const row=button.closest('tr'),id=row?.dataset.userId,record=users.find(u=>u.id===id),act=label(button);
      if(!record)return;
      if(act==='editar'){go('userForm','?id='+encodeURIComponent(id));return;}
      if(act==='inativar'||act==='ativar'){
        const next=act==='ativar';
        if(!window.confirm(`${next?'Ativar':'Inativar'} o usuário ${record.nome} nesta demonstração?`))return;
        users=users.map(u=>u.id===id?{...u,ativo:next}:u);
        if(save(usersKey,users)){render();toast('Situação alterada apenas nos dados locais. O histórico permanece vinculado ao usuário.');}
        else toast('Não foi possível salvar esta alteração no navegador.');
      }
    });
  }
  if(page==='22'){
    const params=new URLSearchParams(location.search),id=params.get('id'),users=getUsers(),record=users.find(u=>u.id===id);
    const name=document.getElementById('nome'),email=document.getElementById('email'),profile=document.getElementById('perfil'),
      status=document.getElementById('situacao'),password=document.getElementById('senha');
    if(record){
      if(name)name.value=record.nome;if(email)email.value=record.email;
      if(profile)profile.value=record.perfil==='Administrador'?'admin':'funcionario';
      if(status)status.value=record.ativo?'ativo':'inativo';
      const header=document.querySelector('h1');if(header)header.textContent='Editar usuário';
    }
    // Never prefill, log, or persist passwords in this client-side demo.
    if(password){password.autocomplete='new-password';password.value='';}
    let tip=document.createElement('p');tip.textContent='Demonstração local: não use senhas reais. Senhas não são armazenadas nem verificadas nesta versão.';
    tip.style.cssText='font-size:12px;color:#805b42;margin:12px 0;';
    password?.closest('.space-y-2')?.append(tip);
    document.querySelectorAll('a').forEach(a=>{if(label(a)==='voltar')a.href=route.users;});
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go('users')));
    buttons('Salvar').forEach(b=>b.addEventListener('click',()=>{
      const n=name?.value.trim()||'',em=norm(email?.value),p=profile?.value,st=status?.value;
      if(!n||!em||!email?.checkValidity()||!['admin','funcionario'].includes(p)||!['ativo','inativo'].includes(st)){
        toast('Preencha corretamente nome, e-mail, perfil e situação.');return;
      }
      if(users.some(u=>norm(u.email)===em&&u.id!==id)){toast('Já existe um usuário demonstrativo com esse e-mail.');return;}
      if(!record&&!password?.value){toast('Para cadastrar, preencha o campo de senha de exemplo (não será armazenada).');return;}
      const user={id:record?.id||String(users.reduce((max,u)=>Math.max(max,parseInt(u.id,10)||0),0)+1).padStart(3,'0'),
        nome:n,email:em,perfil:p==='admin'?'Administrador':'Funcionário',ativo:st==='ativo'};
      const next=record?users.map(u=>u.id===id?user:u):[...users,user];
      // No password appears in the saved object.
      if(!save(usersKey,next)){toast('Não foi possível salvar no armazenamento local.');return;}
      if(password)password.value='';
      go('users');
    }));
  }
})();
