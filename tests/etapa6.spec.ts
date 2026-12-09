import { expect, loginAs, test } from './fixtures';

test('administrador consulta estoque e visualiza controles administrativos', async ({readOnlyPage}) => {
  await loginAs(readOnlyPage, 'admin');
  const response = readOnlyPage.waitForResponse(r => new URL(r.url()).pathname === '/api/estoque' && r.request().method()==='GET');
  await readOnlyPage.goto('/23-estoque.html');
  expect((await response).ok()).toBeTruthy();
  await expect(readOnlyPage.getByRole('heading',{name:'Controle de estoque'})).toBeVisible();
  await expect(readOnlyPage.getByRole('link',{name:'Cadastrar material'})).toBeVisible();
});

test('funcionário consulta estoque sem ações de gravação', async ({readOnlyPage}) => {
  await loginAs(readOnlyPage, 'employee');
  const response = readOnlyPage.waitForResponse(r => new URL(r.url()).pathname === '/api/estoque' && r.request().method()==='GET');
  await readOnlyPage.goto('/23-estoque.html');
  expect((await response).ok()).toBeTruthy();
  await expect(readOnlyPage.getByRole('link',{name:'Cadastrar material'})).toBeHidden();
  await expect(readOnlyPage.getByRole('button',{name:'Entrada',exact:true})).toHaveCount(0);
  await expect(readOnlyPage.getByRole('button',{name:'Saída',exact:true})).toHaveCount(0);
});

test('tela do cliente abre sem autenticação interna', async ({readOnlyPage}) => {
  await readOnlyPage.goto('/24-acompanhamento-cliente.html');
  await expect(readOnlyPage.getByRole('heading',{name:'Acompanhe seu pedido'})).toBeVisible();
  await expect(readOnlyPage.getByLabel('Código de acesso')).toBeVisible();
});
