export default async function globalSetup() {
  const response = await fetch('http://localhost:8080/api/health', { cache: 'no-store' });
  if (!response.ok) throw new Error('Backend de teste indisponível.');
  const health = await response.json();
  if (health.nomeBanco !== 'marcenwork_test') throw new Error('Execução bloqueada: o backend não confirmou marcenwork_test.');
}
