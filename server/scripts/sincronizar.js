require('dotenv').config();
const sofascore = require('../src/services/sofascore');
const db = require('../src/config/db');

// Nome do parâmetro de paginação de tournaments/get-matches.
// Confirma-o no separador Endpoints do RapidAPI.
const PARAM_PAGINA = 'pageIndex';
const MAX_PAGINAS = 20;

const ASSOCIACAO = { nome: 'Associação de Futebol de Lisboa', sigla: 'AFL' };

const COMPETICOES = [
  { tournamentId: 16407, seasonId: 81654, nome: 'A.F. Lisboa 1ª Divisão', divisao: 1, epoca: '2025/2026' },
];

const ESTADOS = {
  finished: 'terminado',
  inprogress: 'em_curso',
  postponed: 'adiado',
  canceled: 'cancelado',
};

async function obterJogos(tournamentId, seasonId) {
  const porId = new Map();
  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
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

async function sincronizarCompeticao(conn, associacaoId, cfg) {
  await conn.query(
    'INSERT INTO epoca (designacao) VALUES (?) ON DUPLICATE KEY UPDATE designacao = designacao',
    [cfg.epoca]
  );
  const [[epoca]] = await conn.query('SELECT id FROM epoca WHERE designacao = ?', [cfg.epoca]);

  await conn.query(
    `INSERT INTO competicao (associacao_id, epoca_id, nome, divisao, tipo, sofascore_tournament_id, sofascore_season_id)
     VALUES (?, ?, ?, ?, 'liga', ?, ?)
     ON DUPLICATE KEY UPDATE nome = VALUES(nome), divisao = VALUES(divisao)`,
    [associacaoId, epoca.id, cfg.nome, cfg.divisao, cfg.tournamentId, cfg.seasonId]
  );
  const [[competicao]] = await conn.query(
    'SELECT id FROM competicao WHERE sofascore_tournament_id = ? AND sofascore_season_id = ?',
    [cfg.tournamentId, cfg.seasonId]
  );

  const jogos = await obterJogos(cfg.tournamentId, cfg.seasonId);
  const inscricoes = new Map(); // id da equipa na API -> id da inscrição

  async function inscricaoDe(equipa) {
    if (inscricoes.has(equipa.id)) return inscricoes.get(equipa.id);

    await conn.query(
      `INSERT INTO clube (associacao_id, nome, sigla, sofascore_id) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE sigla = VALUES(sigla), sofascore_id = VALUES(sofascore_id)`,
      [associacaoId, equipa.name, equipa.nameCode ?? null, equipa.id]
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

(async () => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      'INSERT INTO associacao (nome, sigla) VALUES (?, ?) ON DUPLICATE KEY UPDATE sigla = VALUES(sigla)',
      [ASSOCIACAO.nome, ASSOCIACAO.sigla]
    );
    const [[assoc]] = await conn.query('SELECT id FROM associacao WHERE nome = ?', [ASSOCIACAO.nome]);

    for (const cfg of COMPETICOES) {
      const total = await sincronizarCompeticao(conn, assoc.id, cfg);
      console.log(`${cfg.nome} ${cfg.epoca}: ${total} jogos sincronizados`);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    console.error('Erro:', err.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await db.end();
  }
})();