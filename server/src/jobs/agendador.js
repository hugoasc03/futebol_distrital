const cron = require('node-cron');
const { sincronizar } = require('../../scripts/sincronizar');

let aCorrer = false;

async function correr(opcoes) {
  if (aCorrer) return;
  aCorrer = true;
  try {
    await sincronizar(opcoes);
  } catch (err) {
    console.error('Sincronização falhou:', err.message);
  } finally {
    aCorrer = false;
  }
}

function iniciar() {
  if (process.env.SYNC_ENABLED !== 'true') return;
  const opcoes = { timezone: 'Europe/Lisbon' };

  // Fins de semana, das 14h às 22h, de 30 em 30 minutos: só as páginas recentes
  cron.schedule('*/30 14-22 * * 0,6', () => correr({ maxPaginas: 2 }), opcoes);

  // Todos os dias às 06h: sincronização completa (apanha jogos adiados e remarcados)
  cron.schedule('0 6 * * *', () => correr({}), opcoes);
}

module.exports = { iniciar };