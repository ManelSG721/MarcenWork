/* Navegação real; sem dados simulados. */
(()=>{'use strict';
  const routes = {
    login:'01-login.html', admin:'02-painel-administrador.html', employee:'03-painel-funcionario.html',
    clients:'04-lista-clientes.html', clientForm:'05-cadastro-cliente.html', orders:'06-lista-pedidos.html',
    orderForm:'07-cadastro-edicao-pedido.html', orderDetail:'08-detalhes-pedido.html', itemForm:'09-item-medidas.html', estimate:'10-estimativa-materiais.html', materials:'11-lista-materiais.html', materialForm:'12-cadastro-edicao-material.html',
    production:'13-planejamento-producao.html', tracking:'14-acompanhamento-producao.html', stageForm:'15-atualizacao-etapa.html', history:'16-historico-producao.html', deliveries:'17-lista-entregas.html', deliveryForm:'18-cadastro-agendamento-entrega.html', deliveryUpdate:'19-atualizacao-entrega.html', reports:'20-relatorios.html', users:'21-lista-usuarios.html', userForm:'22-cadastro-edicao-usuario.html'
  };
  const routeMenu={
    'Início': ()=>window.MWAuth?.usuario()?.perfil==='FUNCIONARIO'?routes.employee:routes.admin,
    'Clientes':()=>routes.clients, 'Pedidos':()=>routes.orders, 'Materiais':()=>routes.materials,
    'Produção':()=>window.MWAuth?.usuario()?.perfil==='FUNCIONARIO'?routes.tracking:routes.production, 'Entregas':()=>routes.deliveries,
    'Relatórios':()=>routes.reports, 'Usuários':()=>routes.users, 'Sair':()=>routes.login
  };
  // Link only to actual screens received in these two lots.
  document.querySelectorAll('aside a[href="#"], nav a[href="#"]').forEach(a=>{
    let label=a.textContent.trim();
    // Material Symbols can appear as literal ligature names. Use final visible label.
    for (const key of Object.keys(routeMenu)) if(label===key||label.endsWith(' '+key)) {label=key;break;}
    if(routeMenu[label]) {
      const blocked=window.MWAuth?.usuario()?.perfil==='FUNCIONARIO' && label==='Usuários';
      if(blocked){a.removeAttribute('href'); a.setAttribute('aria-disabled','true');a.style.opacity='0.5';}
      else a.setAttribute('href',routeMenu[label]());
    }
    
  });

})();
