import './style.css';
const resultado = document.querySelector('#resultado');
const url = import.meta.env.VITE_SUPABASE_URL;
const chavePublica = import.meta.env.VITE_SUPABASE_ANON_KEY;
// Erro intencional: valores VITE_ usados no front entram no bundle.
// O comando build:vazamento fornece somente marcadores SEM validade.
const segredoExposto = import.meta.env.VITE_SERVICE_ROLE;
const chaveIAExposta = import.meta.env.VITE_AI_KEY;
document.querySelector('#chaves').textContent = segredoExposto || chaveIAExposta
  ? `Vazamento didático (falso): ${segredoExposto ?? ''} ${chaveIAExposta ?? ''}`
  : 'Build sem os marcadores de segredo. Use o build de vazamento para demonstrar o erro.';
async function executar(acao) {
  try {
    const resposta = await acao();
    resultado.textContent = `HTTP ${resposta.status}\n${await resposta.text()}`;
  } catch (erro) { resultado.textContent = `Erro: ${erro.message}`; }
}
document.querySelector('#listar').onclick = () => executar(() => {
  if (!url || !chavePublica || url.includes('SEU-PROJETO')) {
    throw new Error('Configure a URL e a chave pública do laboratório em .env.local e reinicie o Vite.');
  }
  const token = document.querySelector('#token').value.trim();
  const headers = { apikey: chavePublica };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${url.replace(/\/$/, '')}/rest/v1/pacientes?select=*&order=id`, { headers });
});
for (const rota of ['sem-limite', 'com-limite']) {
  document.querySelector(`#${rota}`).onclick = () => executar(() => fetch(`/api/ia/${rota}`, { method: 'POST' }));
}
