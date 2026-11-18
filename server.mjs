import http from 'node:http';
import { pathToFileURL } from 'node:url';
export function criarServidor({ janelaMs = 60_000, agora = Date.now } = {}) {
  const consumo = new Map();
  return http.createServer((req, res) => {
    req.resume();
    const responder = (status, dados, headers = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
      res.end(JSON.stringify(dados));
    };
    if (!['/api/ia/sem-limite', '/api/ia/com-limite'].includes(req.url)) {
      return responder(404, { erro: 'Rota não encontrada.' });
    }
    if (req.method !== 'POST') return responder(405, { erro: 'Use POST.' }, { Allow: 'POST' });
    if (req.url === '/api/ia/com-limite') {
      const tempo = agora();
      for (const [ip, uso] of consumo) if (tempo >= uso.expira) consumo.delete(ip);
      // Não confiar em X-Forwarded-For enviado pelo cliente.
      const ip = req.socket.remoteAddress;
      const uso = consumo.get(ip) ?? { chamadas: 0, expira: tempo + janelaMs };
      consumo.set(ip, uso);
      if (uso.chamadas >= 20) {
        return responder(429, { erro: 'Limite de 20 chamadas por IP atingido.', simulado: true }, {
          'Retry-After': String(Math.max(1, Math.ceil((uso.expira - tempo) / 1000))),
        });
      }
      uso.chamadas++;
    }
    responder(200, { resposta: 'Resposta fictícia do laboratório.', simulado: true, custo: 0 });
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  criarServidor().listen(3001, '127.0.0.1', () => console.log('IA simulada em http://127.0.0.1:3001'));
}
