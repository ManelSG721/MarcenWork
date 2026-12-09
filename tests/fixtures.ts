import { expect, test as base, type Page } from '@playwright/test';

export type Profile = 'admin' | 'employee';

type AuthWindow = Window & {
  MWAuth?: {
    usuario: () => { perfil: string } | null;
  };
};

const credentials: Record<Profile, { email?: string; password?: string; expected: string }> = {
  admin: {
    email: process.env.MW_TEST_ADMIN_EMAIL,
    password: process.env.MW_TEST_ADMIN_PASSWORD,
    expected: 'ADMINISTRADOR',
  },
  employee: {
    email: process.env.MW_TEST_EMPLOYEE_EMAIL,
    password: process.env.MW_TEST_EMPLOYEE_PASSWORD,
    expected: 'FUNCIONARIO',
  },
};

export async function loginAs(page: Page, profile: Profile): Promise<void> {
  const account = credentials[profile];
  if (!account.email || !account.password) {
    base.skip(true, `Configure MW_TEST_${profile === 'admin' ? 'ADMIN' : 'EMPLOYEE'}_EMAIL e _PASSWORD.`);
  }

  await page.goto('/01-login.html');
  await page.getByLabel('E-mail').fill(account.email!);
  await page.getByLabel('Senha').fill(account.password!);
  await Promise.all([
    page.waitForURL(profile === 'admin' ? /02-painel-administrador\.html/ : /03-painel-funcionario\.html/),
    page.getByRole('button', { name: 'Entrar' }).click(),
  ]);
  await expect(page.locator('body')).toHaveAttribute('data-mw-screen', profile === 'admin' ? '02' : '03');
  await expect.poll(() => page.evaluate(() => (window as AuthWindow).MWAuth?.usuario()?.perfil))
    .toBe(account.expected);
}

type Fixtures = {
  readOnlyPage: Page;
};

export const test = base.extend<Fixtures>({
  readOnlyPage: async ({ page }, use) => {
    const blockedWrites: string[] = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      const method = request.method().toUpperCase();
      const pathname = new URL(request.url()).pathname;
      const safeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(method);
      const loginRequest = method === 'POST' && pathname === '/api/auth/login';

      if (safeMethod || loginRequest) {
        await route.continue();
        return;
      }

      blockedWrites.push(`${method} ${pathname}`);
      await route.abort('blockedbyclient');
    });

    await use(page);
    expect(blockedWrites, 'Read-only tests must not send mutating API requests').toEqual([]);
  },
});

export { expect };
