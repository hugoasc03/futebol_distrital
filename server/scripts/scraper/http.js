const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const robotsParser = require('robots-parser');

const USER_AGENT = 'FutebolDistritalBot/0.1 (contacto: o-teu-email@exemplo.pt)';
const DELAY_MS = 3000;
const CACHE_DIR = path.join(__dirname, '.cache');

let ultimoPedido = 0;
const robotsPorOrigem = new Map();
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function permitido(url) {
  const { origin } = new URL(url);
  if (!robotsPorOrigem.has(origin)) {
    const res = await fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': USER_AGENT } });
    if (res.status === 403 || res.status === 429) throw new Error(`Bloqueado em robots.txt (${res.status})`);
    const txt = res.ok ? await res.text() : '';
    robotsPorOrigem.set(origin, robotsParser(`${origin}/robots.txt`, txt));
  }
  return robotsPorOrigem.get(origin).isAllowed(url, USER_AGENT) !== false;
}

async function obterHtml(url) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const ficheiro = path.join(CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex') + '.html');
  if (fs.existsSync(ficheiro)) return fs.readFileSync(ficheiro, 'utf8');

  if (!(await permitido(url))) throw new Error(`robots.txt não permite: ${url}`);

  const espera = ultimoPedido + DELAY_MS - Date.now();
  if (espera > 0) await esperar(espera);
  ultimoPedido = Date.now();

  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'pt-PT,pt;q=0.9' } });
  if (res.status === 403 || res.status === 429) throw new Error(`Pedido bloqueado (${res.status}). Parar aqui.`);
  if (!res.ok) throw new Error(`Erro ${res.status} em ${url}`);

  const html = await res.text();
  fs.writeFileSync(ficheiro, html);
  return html;
}

module.exports = { obterHtml };