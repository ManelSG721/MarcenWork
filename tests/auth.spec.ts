import { loginAs, test } from './fixtures';

test('login de administrador leva ao painel administrativo', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'admin');
});

test('login de funcionário leva ao painel do funcionário', async ({ readOnlyPage }) => {
  await loginAs(readOnlyPage, 'employee');
});
