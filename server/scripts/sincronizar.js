require('dotenv').config();
const sofascore = require('../src/services/sofascore');
const db = require('../src/config/db');

// Nome do parâmetro de paginação de tournaments/get-matches.
// Confirma-o no separador Endpoints do RapidAPI.
const PARAM_PAGINA = 'pageIndex';
const MAX_PAGINAS = 20;

const ESTADOS = {
  finished: 'terminado',
  inprogress: 'em_curso',
  postponed: 'adiado',
  canceled: 'cancelado',
};

async function obterJogos(tournamentId, seasonId, maxPaginas) {
  const porId = new Map();
  for (let pagina = 0; pagina < maxPaginas; pagina++) {
    const dados = await sofascore.get('tournaments/get-matches', {
      tournamentId,
      seasonId,
      [PARAM_PAGINA]: pagina,
    });
    const novos = dados.events.filter((e) => !porId.has(e.id));
    novos.forEach((e) => porId.set(e.id, e));
    if (!dados.hasNextPage || novos.length === 0) break;
  }
  return [...porId.values()];
}

async function sincronizarCompeticao(conn, competicao, maxPaginas) {
  const jogos = await obterJogos(
    competicao.sofascore_tournament_id,
    competicao.sofascore_season_id,
    maxPaginas
  );
  const inscricoes = new Map(); // id da equipa na API -> id da inscrição

  async function inscricaoDe(equipa) {
    if (inscricoes.has(equipa.id)) return inscricoes.get(equipa.id);

    await conn.query(
      `INSERT INTO clube (associacao_id, nome, sigla, sofascore_id) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE sigla = VALUES(sigla), sofascore_id = VALUES(sofascore_id)`,
      [competicao.associacao_id, equipa.name, equipa.nameCode ?? null, equipa.id]
    );
    const [[clube]] = await conn.query('SELECT id FROM clube WHERE sofascore_id = ?', [equipa.id]);

    await conn.query('INSERT IGNORE INTO inscricao (competicao_id, clube_id) VALUES (?, ?)', [
      competicao.id,
      clube.id,
    ]);
    const [[insc]] = await conn.query(
      'SELECT id FROM inscricao WHERE competicao_id = ? AND clube_id = ?',
      [competicao.id, clube.id]
    );
    inscricoes.set(equipa.id, insc.id);
    return insc.id;
  }

  for (const e of jogos) {
    const casa = await inscricaoDe(e.homeTeam);
    const fora = await inscricaoDe(e.awayTeam);
    await conn.query(
      `INSERT INTO jogo (competicao_id, jornada, data_hora, equipa_casa_id, equipa_fora_id,
                         golos_casa, golos_fora, estado, sofascore_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE jornada = VALUES(jornada), data_hora = VALUES(data_hora),
         golos_casa = VALUES(golos_casa), golos_fora = VALUES(golos_fora), estado = VALUES(estado)`,
      [
        competicao.id,
        e.roundInfo?.round ?? null,
        e.startTimestamp ? new Date(e.startTimestamp * 1000) : null,
        casa,
        fora,
        e.homeScore?.current ?? null,
        e.awayScore?.current ?? null,
        ESTADOS[e.status?.type] ?? 'agendado',
        e.id,
      ]
    );
  }
  return jogos.length;
}

async function sincronizar({ maxPaginas = MAX_PAGINAS } = {}) {
  const conn = await db.getConnection();
  try {
    const [competicoes] = await conn.query(
      `SELECT id, associacao_id, nome, sofascore_tournament_id, sofascore_season_id
       FROM competicao
       WHERE sincronizar = TRUE AND sofascore_tournament_id IS NOT NULL`
    );
    for (const competicao of competicoes) {
      try {
        await conn.beginTransaction();
        const total = await sincronizarCompeticao(conn, competicao, maxPaginas);
        await conn.commit();
        console.log(`${competicao.nome}: ${total} jogos sincronizados`);
      } catch (err) {
        await conn.rollback();
        console.error(`${competicao.nome}: falhou (${err.message})`);
      }
    }
  } finally {
    conn.release();
  }
}

module.exports = { sincronizar };

if (require.main === module) {
  const rapido = process.argv.includes('--rapido');
  sincronizar({ maxPaginas: rapido ? 2 : MAX_PAGINAS })
    .catch((err) => {
      console.error('Erro:', err.message);
      process.exitCode = 1;
    })
    .finally(() => db.end());
}