/* MarcenWork — funcionalidades locais DEMONSTRATIVAS — lote 02.
   Não há backend, autenticação segura, autorização nem persistência no PostgreSQL.
   Conexões entre telas preexistentes, formulários e filtros são apenas protótipos. */
(() => {
  'use strict';
  const page=document.body.dataset.mwScreen;
  const routes={orders:'06-lista-pedidos.html',orderForm:'07-cadastro-edicao-pedido.html',
    orderDetail:'08-detalhes-pedido.html',item:'09-item-medidas.html',estimate:'10-estimativa-materiais.html',
    production:'13-planejamento-producao.html', tracking:'14-acompanhamento-producao.html', history:'16-historico-producao.html', deliveries:'17-lista-entregas.html', materials:'11-lista-materiais.html',materialForm:'12-cadastro-edicao-material.html',
    production:'13-planejamento-producao.html'};
  function go(href){window.location.href=href;}
  function message(s){
    let n=document.getElementById('mw-lote02-toast');
    if(!n){n=document.createElement('div');n.id='mw-lote02-toast';n.setAttribute('role','status');
      Object.assign(n.style,{position:'fixed',right:'20px',bottom:'20px',zIndex:'9999',padding:'12px 18px',
        maxWidth:'390px',border:'1px solid #d6c3b8',borderRadius:'10px',background:'#fff',
        boxShadow:'0 8px 30px #3b221b30',color:'#4d3326',font:'14px Inter, sans-serif'});document.body.appendChild(n);}
    n.textContent=s;
  }
  function buttons(label){return [...document.querySelectorAll('button')].filter(b=>b.textContent.trim().toLowerCase()===label.toLowerCase());}
  const storage={get:(key,fallback)=>{try{const d=JSON.parse(localStorage.getItem(key));return Array.isArray(d)?d:fallback;}catch{return fallback;}},
    put:(key,data)=>localStorage.setItem(key,JSON.stringify(data))};
  // Shared fallback navigation: no phantom pages are created.
  document.querySelectorAll('button').forEach(b=>{
    if(b.textContent.trim()==='Sair')b.addEventListener('click',()=>{sessionStorage.removeItem('mw_role_demo');go('01-login.html')});
  });
  if(page==='07'){
    const cliente=document.getElementById('cliente');
    if(cliente?.options.length)cliente.options[0].value='';
    const clients=storage.get('marcenwork_demo_clientes_lote01',[]);
    const seeds=[{id:'01',nome:'João Pereira'},{id:'02',nome:'Maria Lima'},{id:'03',nome:'Carlos Mendes'}];
    (clients.length?clients:seeds).forEach(c=>{
      const option=document.createElement('option');option.value=c.id;option.textContent=c.nome;cliente?.appendChild(option);
    });
    const data=document.getElementById('data-cadastro');if(data&&!data.value)data.value=new Date().toLocaleDateString('pt-BR');
    const status=document.getElementById('status-inicial');if(status){status.value='Pendente';status.readOnly=true;}
    buttons('Voltar').concat(buttons('Cancelar')).forEach(b=>b.addEventListener('click',()=>go(routes.orders)));
    buttons('Salvar pedido').forEach(b=>b.addEventListener('click',()=>{
      const descricao=document.getElementById('descricao')?.value.trim();
      const prazo=document.getElementById('prazo-entrega')?.value.trim();
      if(!cliente?.value || !descricao || !/^\d{2}\/\d{2}\/\d{4}$/.test(prazo||'')){
        message('Preencha cliente, descrição e prazo no formato dd/mm/aaaa.');return;
      }
      // Creation is intentionally NOT persisted: demo order summary/details are still static.
      message('Formulário validado. O cadastro real será integrado ao serviço de pedidos do Spring Boot.');
    }));
    if(new URLSearchParams(location.search).has('demo')||new URLSearchParams(location.search).has('id'))message('A edição completa depende de carregar os dados do pedido; este formulário ainda é uma demonstração.');
  }
  if(page==='08'){
    if(new URLSearchParams(location.search).has('demo'))message('Esta tela é um exemplo fixo do pedido #1024. A consulta dinâmica será integrada ao backend.');
    buttons('Voltar').forEach(b=>b.addEventListener('click',()=>go(routes.orders)));
    buttons('Adicionar Item').forEach(b=>b.addEventListener('click',()=>go(routes.item)));
    buttons('Editar Pedido').forEach(b=>b.addEventListener('click',()=>go(routes.orderForm+'?id=1024')));
    document.querySelectorAll('[aria-label^="Editar Armário"]').forEach(b=>b.addEventListener('click',()=>go(routes.item)));
    document.querySelectorAll('[aria-label^="Excluir Armário"]').forEach(b=>b.addEventListener('click',()=>message('Exclusão bloqueada no protótipo: depende de validar os vínculos do item.')));
    buttons('Materiais').forEach(b=>b.addEventListener('click',()=>go(routes.estimate)));
    buttons('Itens do Pedido').forEach(b=>b.addEventListener('click',()=>document.querySelector('table')?.scrollIntoView({behavior:'smooth',block:'center'})));
    buttons('Produção').forEach(b=>b.addEventListener('click',()=>go(routes.tracking)));
    buttons('Histórico').forEach(b=>b.addEventListener('click',()=>go(routes.history)));
    buttons('Entrega').forEach(b=>b.addEventListener('click',()=>message('Pedido #1024 ainda está em produção. O agendamento de entrega exige concluir todas as etapas.')));
  }
  if(page==='09'){
    const tbody=document.querySelector('table tbody');const template=tbody?.querySelector('tr')?.cloneNode(true);
    const renumber=()=>{tbody?.querySelectorAll('tr').forEach((tr,i)=>{if(tr.firstElementChild)tr.firstElementChild.textContent=String(i+1);});};
    buttons('Adicionar medida').forEach(b=>b.addEventListener('click',()=>{
      if(!tbody||!template)return;const row=template.cloneNode(true);row.querySelectorAll('input').forEach(x=>{x.value='';x.min='0.01';x.step='any';});tbody.appendChild(row);renumber();
    }));
    tbody?.addEventListener('click',e=>{if(e.target.closest('button')?.textContent.trim()==='Excluir'){
      if(tbody.children.length<=1){message('O item deve possuir pelo menos uma medida.');return;}
      e.target.closest('tr')?.remove();renumber();}});
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go(routes.orderDetail)));
    buttons('Salvar item').forEach(b=>b.addEventListener('click',()=>{
      const nome=document.getElementById('item-name')?.value.trim();
      const tipo=document.getElementById('item-type')?.value;
      const medidas=[...tbody?.querySelectorAll('tr')||[]].map(tr=>[...tr.querySelectorAll('input')].map(x=>Number(x.value)));
      if(!nome||!tipo||!medidas.length||medidas.some(m=>m.length!==3||m.some(v=>!Number.isFinite(v)||v<=0))){
        message('Informe nome, tipo e medidas positivas (largura, altura e profundidade).');return;}
      message('Dados do item conferidos. A gravação e associação ao pedido serão implementadas no backend.');
    }));
  }
  if(page==='10'){
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go(routes.orderDetail)));
    buttons('Gerar estimativa').forEach(b=>b.addEventListener('click',()=>message('A regra de cálculo ainda não está implementada. Os valores da tabela são ilustrativos.')));
    buttons('Salvar').forEach(b=>b.addEventListener('click',()=>message('Estimativa demonstrativa. A persistência dependerá da API de itens e materiais.')));
    buttons('Adicionar').forEach(b=>b.addEventListener('click',()=>message('Associação de novos materiais será implementada após integração dos dados compartilhados.')));
    document.querySelector('table tbody')?.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.textContent.trim().toLowerCase()==='ajustar')message('Ajuste das quantidades ainda não está disponível nesta versão demonstrativa.');
      if(b.textContent.trim().toLowerCase()==='excluir')message('Exclusão não aplicada: é necessário validar a associação entre item e material.');
    });
  }
  const matKey='marcenwork_demo_materiais_lote02';
  const demoMats=[
    {id:'001',nome:'MDF 18 mm',tipo:'Chapa MDF',unidade:'m²'},
    {id:'002',nome:'MDF 15 mm',tipo:'Chapa MDF',unidade:'m²'},
    {id:'003',nome:'Fita de borda',tipo:'Acabamento',unidade:'m'},
    {id:'004',nome:'Dobradiça',tipo:'Ferragem',unidade:'un'},
    {id:'005',nome:'Corrediça Telescópica',tipo:'Ferragem',unidade:'un'}
  ];
  function materials(){return storage.get(matKey,demoMats);}
  if(page==='11'){
    const table=document.querySelector('table'),tbody=table?.querySelector('tbody');const template=tbody?.querySelector('tr')?.cloneNode(true);
    const search=document.getElementById('search-material');const per=document.getElementById('items-per-page');
    let pageIndex=0;
    function render(){if(!tbody||!template)return;
      const key=search?.value.trim().toLocaleLowerCase('pt-BR')||'';
      const items=materials().filter(m=>(m.nome+' '+m.tipo+' '+m.unidade).toLocaleLowerCase('pt-BR').includes(key));
      const limit=Number(per?.value)||5;const pages=Math.max(1,Math.ceil(items.length/limit));
      pageIndex=Math.max(0,Math.min(pageIndex,pages-1));tbody.innerHTML='';
      items.slice(pageIndex*limit,(pageIndex+1)*limit).forEach(m=>{
        const tr=template.cloneNode(true);tr.dataset.materialId=m.id;const tds=tr.querySelectorAll('td');
        [m.id,m.nome,m.tipo,m.unidade].forEach((v,i)=>{if(tds[i])tds[i].textContent=v;});
        const edit=tr.querySelector('button[aria-label^="Editar"]');if(edit)edit.setAttribute('aria-label','Editar '+m.nome);
        const del=tr.querySelector('button[aria-label^="Excluir"]');if(del)del.setAttribute('aria-label','Excluir '+m.nome);
        tbody.appendChild(tr);
      });
      const stat=document.getElementById('materials-count');
      if(stat)stat.textContent=items.length
        ?`Exibindo ${pageIndex*limit+1}–${Math.min(items.length,(pageIndex+1)*limit)} de ${items.length} registros`
        :'Nenhum material encontrado';
      const pagination=document.querySelector('[data-purpose="table-pagination"]');
      const numeric=[...pagination?.querySelectorAll('button')||[]].filter(b=>!b.title&&/^\d+$/.test(b.textContent.trim()));
      numeric.forEach((b,i)=>{
        const pageNumber=i+1;
        b.hidden=pageNumber>pages;
        b.style.display=pageNumber>pages?'none':'flex';
        const active=pageNumber===pageIndex+1;
        b.style.backgroundColor=active?'':'';
        b.style.color=active?'':'';
        b.classList.toggle('bg-brand-brown-active',active);
        b.classList.toggle('text-white',active);
        b.classList.toggle('border',!active);
        b.onclick=()=>{pageIndex=pageNumber-1;render();};
      });
      document.querySelectorAll('button[title]').forEach(b=>{const name=b.title;
        if(name==='Primeira Página'||name==='Página Anterior')b.disabled=pageIndex===0;
        if(name==='Última Página'||name==='Próxima Página')b.disabled=pageIndex>=pages-1;
      });
    }
    if(!localStorage.getItem(matKey))storage.put(matKey,demoMats);
    render();search?.addEventListener('input',()=>{pageIndex=0;render();});
    per?.addEventListener('change',()=>{pageIndex=0;render();});
    buttons('Buscar').forEach(b=>b.addEventListener('click',render));
    document.querySelector('[data-mw-action="novo-material"]')?.addEventListener('click',()=>go(routes.materialForm));
    tbody?.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      const id=b.closest('tr')?.dataset.materialId;
      if(b.getAttribute('aria-label')?.startsWith('Editar'))go(routes.materialForm+'?id='+encodeURIComponent(id));
      if(b.getAttribute('aria-label')?.startsWith('Excluir'))message('Exclusão indisponível: o vínculo com itens do pedido precisa ser validado.');
    });
    document.querySelectorAll('button[title]').forEach(b=>b.addEventListener('click',()=>{
      const name=b.title;const key=search?.value.trim().toLocaleLowerCase('pt-BR')||'';
      const count=materials().filter(m=>(m.nome+' '+m.tipo).toLocaleLowerCase('pt-BR').includes(key)).length;
      const pages=Math.max(1,Math.ceil(count/(Number(per?.value)||5)));
      if(name==='Primeira Página')pageIndex=0;
      if(name==='Página Anterior')pageIndex=Math.max(0,pageIndex-1);
      if(name==='Próxima Página')pageIndex=Math.min(pages-1,pageIndex+1);
      if(name==='Última Página')pageIndex=pages-1;
      render();
    }));
    // Numeric pagination buttons in Stitch are decorative until a unified pagination component is available.
  }
  if(page==='12'){
    const form=document.querySelector('form');const id=new URLSearchParams(location.search).get('id');
    const record=id?materials().find(m=>m.id===id):null;
    const name=document.getElementById('material-nome');const type=document.getElementById('material-tipo');
    const unit=document.getElementById('material-unidade');
    const typeIds={'Chapa MDF':'chapa_mdf','Acabamento':'acabamento','Ferragem':'ferragem'};
    const unitIds={'m²':'m2','m':'m','un':'un'};
    if(record){if(name)name.value=record.nome;if(type)type.value=typeIds[record.tipo]||'';
      if(unit)unit.value=unitIds[record.unidade]||'';
      document.querySelector('h1')?.replaceChildren(document.createTextNode('Editar Material'));
    }
    buttons('Cancelar').forEach(b=>b.addEventListener('click',()=>go(routes.materials)));
    form?.addEventListener('submit',e=>{
      e.preventDefault();if(!form.reportValidity())return;
      const item={id:id||'',nome:name.value.trim(),tipo:({'chapa_mdf':'Chapa MDF','acabamento':'Acabamento','ferragem':'Ferragem'})[type.value],
        unidade:({'m2':'m²','m':'m','un':'un'})[unit.value]};
      if(!item.nome||!item.tipo||!item.unidade){message('Preencha os campos obrigatórios.');return;}
      let all=materials();
      if(all.some(m=>m.nome.toLocaleLowerCase('pt-BR')===item.nome.toLocaleLowerCase('pt-BR')&&m.id!==id)){
        message('Já existe um material com esse nome.');return;
      }
      if(record)all=all.map(m=>m.id===id?item:m);
      else{const max=all.reduce((a,m)=>Math.max(a,Number(m.id)||0),0);item.id=String(max+1).padStart(3,'0');all.push(item);}
      storage.put(matKey,all);go(routes.materials);
    });
  }
})();
