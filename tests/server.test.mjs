import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { criarServidor } from '../server.mjs';
test('200 chamadas livres; 20 aceitas, 180 bloqueadas; janela renova', async (t) => {
  let tempo = 0;
  const servidor = criarServidor({ agora: () => tempo });
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  t.after(() => new Promise(resolve => servidor.close(resolve)));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const chamar = (rota, headers = {}) => fetch(`${base}/api/ia/${rota}`, { method: 'POST', headers });
  for (let i = 0; i < 200; i++) {
    const resposta = await chamar('sem-limite');
    assert.equal(resposta.status, 200);
    assert.equal((await resposta.json()).custo, 0);
  }
  for (let i = 1; i <= 200; i++) {
    const resposta = await chamar('com-limite', { 'X-Forwarded-For': `192.0.2.${i}` });
    assert.equal(resposta.status, i <= 20 ? 200 : 429);
    if (i > 20) assert.equal(resposta.headers.get('retry-after'), '60');
    await resposta.text();
  }
  tempo = 60_000;
  const renovada = await chamar('com-limite');
  assert.equal(renovada.status, 200);
  await renovada.text();
  assert.equal((await fetch(`${base}/api/ia/com-limite`)).status, 405);
  assert.equal((await fetch(`${base}/inexistente`)).status, 404);
});
