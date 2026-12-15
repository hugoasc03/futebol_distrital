const router = require('express').Router();
const db = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (q.length < 2) return res.json([]);

    const padrao = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    const [rows] = await db.query(
      `SELECT c.id, c.nome, c.sigla, c.localidade, a.nome AS associacao
       FROM clube c
       JOIN associacao a ON a.id = c.associacao_id
       WHERE c.nome LIKE ? OR c.localidade LIKE ?
       ORDER BY c.nome
       LIMIT 50`,
      [padrao, padrao]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro na pesquisa' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    const [clubes] = await db.query(
      `SELECT c.id, c.nome, c.sigla, c.localidade, c.nome_estadio, c.ano_fundacao,
              a.nome AS associacao
       FROM clube c
       JOIN associacao a ON a.id = c.associacao_id
       WHERE c.id = ?`,
      [id]
    );
    if (!clubes.length) return res.status(404).json({ error: 'Clube não encontrado' });

    const [jogos] = await db.query(
      `SELECT j.id, j.jornada, j.data_hora, j.estado, j.golos_casa, j.golos_fora,
              j.competicao_id, comp.nome AS competicao, e.designacao AS epoca,
              cc.id AS casa_id, cc.nome AS casa,
              cf.id AS fora_id, cf.nome AS fora
       FROM jogo j
       JOIN competicao comp ON comp.id = j.competicao_id
       JOIN epoca e ON e.id = comp.epoca_id
       JOIN inscricao ic ON ic.id = j.equipa_casa_id
       JOIN clube cc ON cc.id = ic.clube_id
       JOIN inscricao ifo ON ifo.id = j.equipa_fora_id
       JOIN clube cf ON cf.id = ifo.clube_id
       WHERE cc.id = ? OR cf.id = ?
       ORDER BY j.data_hora DESC, j.id DESC`,
      [id, id]
    );

    res.json({ clube: clubes[0], jogos });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao obter clube' });
  }
});

module.exports = router;