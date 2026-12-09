require('dotenv').config();
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const db = require('../src/config/db');

const [modo, idArg, ficheiro] = process.argv.slice(2);

const nulo = (v) => (v === undefined || v === '' ? null : v);

function ler(caminho) {
  return parse(fs.readFileSync(caminho, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  });
}

async function importarClubes(associacaoId, linhas) {
  for (const l of linhas) {
    await db.query(
      `INSERT INTO clube (associacao_id, nome, sigla, localidade, nome_estadio, capacidade_estadio, ano_fundacao)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE sigla = VALUES(sigla), localidade = VALUES(localidade),
         nome_estadio = VALUES(nome_estadio), capacidade_estadio = VALUES(capacidade_estadio),
         ano_fundacao = VALUES(ano_fundacao)`,
      [associacaoId, l.nome, nulo(l.sigla), nulo(l.localidade), nulo(l.nome_estadio),
       nulo(l.capacidade_estadio), nulo(l.ano_fundacao)]
    );
  }
  console.log(`${linhas.length} clubes importados`);
}

async function obterInscricao(conn, competicaoId, associacaoId, nomeClube) {
  const [clubes] = await conn.query(
    'SELECT id FROM clube WHERE associacao_id = ? AND nome = ?',
    [associacaoId, nomeClube]
  );
  if (!clubes.length) throw new Error(`Clube não encontrado: "${nomeClube}"`);

  await conn.query(
    'INSERT IGNORE INTO inscricao (competicao_id, clube_id) VALUES (?, ?)',
    [competicaoId, clubes[0].id]
  );
  const [insc] = await conn.query(
    'SELECT id FROM inscricao WHERE competicao_id = ? AND clube_id = ?',
    [competicaoId, clubes[0].id]
  );
  return insc[0].id;
}

async function importarJogos(competicaoId, linhas) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [comp] = await conn.query('SELECT associacao_id FROM competicao WHERE id = ?', [competicaoId]);
    if (!comp.length) throw new Error(`Competição ${competicaoId} não existe`);
    const associacaoId = comp[0].associacao_id;

    for (const l of linhas) {
      const casa = await obterInscricao(conn, competicaoId, associacaoId, l.casa);
      const fora = await obterInscricao(conn, competicaoId, associacaoId, l.fora);
      const golosCasa = nulo(l.golos_casa);
      const golosFora = nulo(l.golos_fora);
      const estado = nulo(l.estado) ?? (golosCasa !== null && golosFora !== null ? 'terminado' : 'agendado');

      await conn.query(
        `INSERT INTO jogo (competicao_id, jornada, data_hora, equipa_casa_id, equipa_fora_id, golos_casa, golos_fora, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [competicaoId, nulo(l.jornada), nulo(l.data_hora), casa, fora, golosCasa, golosFora, estado]
      );
    }

    await conn.commit();
    console.log(`${linhas.length} jogos importados`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

(async () => {
  try {
    if (!modo || !idArg || !ficheiro) {
      throw new Error('Uso: node scripts/importar.js <clubes|jogos> <id> <ficheiro.csv>');
    }
    const linhas = ler(ficheiro);
    if (modo === 'clubes') await importarClubes(Number(idArg), linhas);
    else if (modo === 'jogos') await importarJogos(Number(idArg), linhas);
    else throw new Error(`Modo inválido: ${modo}`);
  } catch (err) {
    console.error('Erro:', err.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();