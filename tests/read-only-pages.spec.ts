import { expect, loginAs, test } from './fixtures';

test('administrador consulta clientes, pedidos e materiais pela API', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'admin');

  const pages = [
    { path: '/04-lista-clientes.html', heading: 'Clientes', endpoint: '/api/clientes' },
    { path: '/06-lista-pedidos.html', heading: 'Lista de Pedidos', endpoint: '/api/pedidos' },
    { path: '/11-lista-materiais.html', heading: 'Materiais', endpoint: '/api/materiais' },
  ];

  for (const item of pages) {
    const responsePromise = readOnlyPage.waitForResponse(response =>
      new URL(response.url()).pathname === item.endpoint && response.request().method() === 'GET');
    await readOnlyPage.goto(item.path);
    const response = await responsePromise;
    expect(response.ok(), item.endpoint).toBeTruthy();
    await expect(readOnlyPage.getByRole('heading', { name: item.heading, exact: true })).toBeVisible();
    await expect(readOnlyPage.locator('main table tbody')).toBeVisible();
  }
});

test('relatórios consultam status de pedidos, produção e materiais sem gravar', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'admin');
  await readOnlyPage.goto('/20-relatorios.html');
  await expect(readOnlyPage.getByRole('heading', { name: 'Relatórios', exact: true })).toBeVisible();

  const reports = [
    {
      card: 'report-card-orders',
      endpoint: '/api/relatorios/resumo',
      dialog: 'Pedidos por status',
    },
    {
      card: 'report-card-stages',
      endpoint: '/api/relatorios/producao',
      dialog: 'Etapas por status',
    },
    {
      card: 'report-card-materials',
      endpoint: '/api/pedidos',
      dialog: 'Materiais estimados por pedido',
    },
  ];

  for (const report of reports) {
    const responsePromise = readOnlyPage.waitForResponse(response =>
      new URL(response.url()).pathname === report.endpoint && response.request().method() === 'GET');
    await readOnlyPage.locator(`[data-purpose="${report.card}"]`)
      .getByRole('button', { name: 'Visualizar' }).click();
    const response = await responsePromise;
    expect(response.ok(), report.endpoint).toBeTruthy();
    const dialog = readOnlyPage.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: report.dialog })).toBeVisible();
    await dialog.getByRole('button', { name: 'Fechar' }).click();
  }
});

test('janela de estimativa apresenta opções sem salvar', async ({ readOnlyPage }) => {
  const itemId = process.env.MW_TEST_ITEM_ID;
  test.skip(!itemId, 'Configure MW_TEST_ITEM_ID com um item existente no banco isolado.');
  await loginAs(readOnlyPage, 'admin');
  await readOnlyPage.goto(`/10-estimativa-materiais.html?itemId=${encodeURIComponent(itemId!)}`);
  await readOnlyPage.getByRole('button', { name: 'Gerar estimativa', exact: true }).click();

  const dialog = readOnlyPage.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Gerar estimativa de materiais' })).toBeVisible();
  await expect(dialog.getByLabel('Modelo de cálculo *')).toBeVisible();
  await expect(dialog.getByLabel('Margem de perda (%) *')).toBeVisible();
  await expect(dialog.getByLabel('Material para o cálculo *')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
});

test('janela de atualização da produção aparece sem confirmar mudança', async ({ readOnlyPage }) => {
  const itemId = process.env.MW_TEST_ITEM_ID;
  test.skip(!itemId, 'Configure MW_TEST_ITEM_ID com um item que tenha etapa pendente ou em andamento.');
  await loginAs(readOnlyPage, 'admin');
  await readOnlyPage.goto(`/14-acompanhamento-producao.html?itemId=${encodeURIComponent(itemId!)}`);

  const update = readOnlyPage.getByRole('button', { name: 'Atualizar', exact: true }).first();
  test.skip(await update.count() === 0, 'O item configurado não possui etapa atualizável.');
  await update.click();
  const dialog = readOnlyPage.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Atualizar etapa da produção' })).toBeVisible();
  await expect(dialog.getByLabel('Novo status *')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
});

test('janela de agendamento apresenta pedidos disponíveis sem criar entrega', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'admin');
  await readOnlyPage.goto('/17-lista-entregas.html');
  await readOnlyPage.getByRole('button', { name: 'Nova entrega', exact: true }).click();

  const dialog = readOnlyPage.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Agendamento de entrega' })).toBeVisible();
  await expect(dialog.getByLabel('Pedido pronto para entrega *')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
});
