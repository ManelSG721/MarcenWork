/* Rotas do menu compartilhado. Os links já existem no HTML desde o carregamento. */
(() => {
  'use strict';
  const tela = Number(document.body.dataset.mwScreen);
  if (tela === 1 || tela === 24) return;
  const funcionario = window.MWAuth?.usuario()?.perfil === 'FUNCIONARIO';
  const rotas = {
    'Início': funcionario ? '03-painel-funcionario.html' : '02-painel-administrador.html',
    'Clientes': '04-lista-clientes.html',
    'Pedidos': '06-lista-pedidos.html',
    'Produção': funcionario ? '14-acompanhamento-producao.html' : '13-planejamento-producao.html',
    'Entregas': '17-lista-entregas.html',
    'Materiais': '11-lista-materiais.html',
    'Estoque': '23-estoque.html',
    'Fornecedores': '25-fornecedores.html',
    'Relatórios': '20-relatorios.html',
    'Usuários': '21-lista-usuarios.html',
    'Sair': '01-login.html'
  };
  document.querySelectorAll('body > aside .mw-sidebar-link').forEach(link => {
    const label = link.querySelector('span')?.textContent.trim();
    if (!Object.hasOwn(rotas, label)) return;
    if (funcionario && label === 'Usuários') {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      return;
    }
    link.removeAttribute('aria-disabled');
    link.setAttribute('href', rotas[label]);
  });
})();
