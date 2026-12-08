import { expect, loginAs, test } from './fixtures';

const screens = [
  '01-login.html',
  '02-painel-administrador.html',
  '03-painel-funcionario.html',
  '04-lista-clientes.html',
  '05-cadastro-cliente.html',
  '06-lista-pedidos.html',
  '07-cadastro-edicao-pedido.html',
  '08-detalhes-pedido.html',
  '09-item-medidas.html',
  '10-estimativa-materiais.html',
  '11-lista-materiais.html',
  '12-cadastro-edicao-material.html',
  '13-planejamento-producao.html',
  '14-acompanhamento-producao.html',
  '15-atualizacao-etapa.html',
  '16-historico-producao.html',
  '17-lista-entregas.html',
  '18-cadastro-agendamento-entrega.html',
  '19-atualizacao-entrega.html',
  '20-relatorios.html',
  '21-lista-usuarios.html',
  '22-cadastro-edicao-usuario.html',
];

test('as 22 telas oficiais estão disponíveis no frontend', async ({ request }) => {
  for (const [index, path] of screens.entries()) {
    const response = await request.get(`/${path}`);
    expect(response.ok(), path).toBeTruthy();
    const html = await response.text();
    expect(html, path).toMatch(new RegExp(`data-mw-screen=["']0?${index + 1}["']`));
  }
});

test('administrador navega pelos principais módulos pelo menu', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'admin');

  const destinations = [
    { label: 'Clientes', path: '04-lista-clientes.html', screen: '4' },
    { label: 'Pedidos', path: '06-lista-pedidos.html', screen: '6' },
    { label: 'Materiais', path: '11-lista-materiais.html', screen: '11' },
    { label: 'Produção', path: '13-planejamento-producao.html', screen: '13' },
    { label: 'Entregas', path: '17-lista-entregas.html', screen: '17' },
    { label: 'Relatórios', path: '20-relatorios.html', screen: '20' },
    { label: 'Usuários', path: '21-lista-usuarios.html', screen: '21' },
  ];

  for (const destination of destinations) {
    await readOnlyPage.getByRole('link', { name: destination.label, exact: true }).click();
    await expect(readOnlyPage).toHaveURL(new RegExp(`${destination.path.replaceAll('.', '\\.')}(?:$|\\?)`));
    await expect(readOnlyPage.locator('body')).toHaveAttribute('data-mw-screen', destination.screen.padStart(2, '0'));
  }
});

test('funcionário navega pelos módulos permitidos e não pode cadastrar entrega', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'employee');

  const destinations = [
    { label: 'Clientes', path: '04-lista-clientes.html', screen: '04' },
    { label: 'Pedidos', path: '06-lista-pedidos.html', screen: '06' },
    { label: 'Materiais', path: '11-lista-materiais.html', screen: '11' },
    { label: 'Produção', path: '14-acompanhamento-producao.html', screen: '14' },
    { label: 'Entregas', path: '17-lista-entregas.html', screen: '17' },
    { label: 'Relatórios', path: '20-relatorios.html', screen: '20' },
  ];

  for (const destination of destinations) {
    await readOnlyPage.getByRole('link', { name: destination.label, exact: true }).click();
    await expect(readOnlyPage).toHaveURL(new RegExp(`${destination.path.replaceAll('.', '\\.')}(?:$|\\?)`));
    await expect(readOnlyPage.locator('body')).toHaveAttribute('data-mw-screen', destination.screen);
    if (destination.screen === '17') {
      await expect(readOnlyPage.getByRole('button', { name: 'Nova entrega', exact: true })).toBeHidden();
    }
  }
});

test('funcionário é redirecionado ao tentar abrir telas restritas', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'employee');

  const restricted = [
    '02-painel-administrador.html',
    '05-cadastro-cliente.html',
    '07-cadastro-edicao-pedido.html',
    '09-item-medidas.html',
    '10-estimativa-materiais.html',
    '12-cadastro-edicao-material.html',
    '13-planejamento-producao.html',
    '18-cadastro-agendamento-entrega.html',
    '21-lista-usuarios.html',
    '22-cadastro-edicao-usuario.html',
  ];

  for (const path of restricted) {
    await readOnlyPage.goto(`/${path}`);
    await expect(readOnlyPage).toHaveURL(/03-painel-funcionario\.html/);
    await expect(readOnlyPage.locator('body')).toHaveAttribute('data-mw-screen', '03');
  }
});

test('funcionário pode consultar cliente em modo visualização, mas não editar', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'employee');
  await readOnlyPage.goto('/05-cadastro-cliente.html?modo=visualizar');
  await expect(readOnlyPage.locator('body')).toHaveAttribute('data-mw-screen', '05');
  await expect(readOnlyPage.getByRole('button', { name: 'Salvar' })).toBeHidden();
  await expect(readOnlyPage.getByRole('heading', { name: 'Visualizar Cliente' })).toBeVisible();
});

test('menu do funcionário não oferece acesso ao módulo de usuários', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'employee');
  await expect(readOnlyPage.locator('nav a[aria-disabled="true"]')).toContainText('Usuários');
});
