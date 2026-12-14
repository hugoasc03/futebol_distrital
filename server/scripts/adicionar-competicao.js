require('dotenv').config();
const sofascore = require('../src/services/sofascore');
const db = require('../src/config/db');

const [associacaoId, tournamentId, divisao] = process.argv.slice(2);

async function main() {
  if (!associacaoId || !tournamentId) {
    throw new Error('Uso: node scripts/adicionar-competicao.js <associacaoId> <tournamentId> [divisao]');
  }

  const { seasons } = await sofascore.get('tournaments/get-seasons', { tournamentId });
  const atual = seasons[0]; // a época mais recente vem primeiro
  const m = /^(\d{2})\/(\d{2})$/.exec(atual.year);
  if (!m) throw new Error(`Formato de época não suportado: ${atual.year}`);
  const epoca = `20${m[1]}/20${m[2]}`;
  const nome = atual.name.replace(/\s*\d{2}\/\d{2}$/, '').trim() || `Competição ${tournamentId}`;

  await db.query('INSERT INTO epoca (designacao) VALUES (?) ON DUPLICATE KEY UPDATE designacao = designacao', [epoca]);
  const [[ep]] = await db.query('SELECT id FROM epoca WHERE designacao = ?', [epoca]);

  await db.query(
    `INSERT INTO competicao (associacao_id, epoca_id, nome, divisao, tipo, sofascore_tournament_id, sofascore_season_id, sincronizar)
     VALUES (?, ?, ?, ?, 'liga', ?, ?, TRUE)
     ON DUPLICATE KEY UPDATE nome = VALUES(nome), sincronizar = TRUE`,
    [associacaoId, ep.id, nome, divisao ?? null, tournamentId, atual.id]
  );
  console.log(`Adicionada: ${nome} (${epoca}), época ${atual.id}`);
}

main()
  .catch((err) => { console.error('Erro:', err.message); process.exitCode = 1; })
  .finally(() => db.end());