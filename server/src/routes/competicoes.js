const router = require('express').Router();
const db = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const { associacao, epoca } = req.query;
    const filtros = [
      '(c.sincronizar = TRUE OR EXISTS (SELECT 1 FROM jogo j WHERE j.competicao_id = c.id))',
    ];
    const valores = [];
    if (associacao) { filtros.push('c.associacao_id = ?'); valores.push(Number(associacao)); }
    if (epoca) { filtros.push('c.epoca_id = ?'); valores.push(Number(epoca)); }

    const [rows] = await db.query(
      `SELECT c.id, c.nome, c.divisao, c.serie, c.tipo,
              c.associacao_id, a.nome AS associacao,
              c.epoca_id, e.designacao AS epoca
       FROM competicao c
       JOIN associacao a ON a.id = c.associacao_id
       JOIN epoca e ON e.id = c.epoca_id
       WHERE ${filtros.join(' AND ')}
       ORDER BY e.designacao DESC, a.nome, c.tipo, c.divisao, c.nome`,
      valores
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao obter competições' });
  }
});

router.get('/:id/classificacao', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query(
      `SELECT
         cl.id AS clube_id,
         cl.nome,
         COUNT(t.inscricao_id) AS jogos,
         COALESCE(SUM(t.gm > t.gs), 0) AS vitorias,
         COALESCE(SUM(t.gm = t.gs), 0) AS empates,
         COALESCE(SUM(t.gm < t.gs), 0) AS derrotas,
         COALESCE(SUM(t.gm), 0) AS golos_marcados,
         COALESCE(SUM(t.gs), 0) AS golos_sofridos,
         COALESCE(SUM(t.gm) - SUM(t.gs), 0) AS diferenca,
         COALESCE(SUM(CASE WHEN t.gm > t.gs THEN 3 WHEN t.gm = t.gs THEN 1 ELSE 0 END), 0) AS pontos
       FROM inscricao i
       JOIN clube cl ON cl.id = i.clube_id
       LEFT JOIN (
         SELECT equipa_casa_id AS inscricao_id, golos_casa AS gm, golos_fora AS gs
         FROM jogo WHERE competicao_id = ? AND estado = 'terminado'
         UNION ALL
         SELECT equipa_fora_id, golos_fora, golos_casa
         FROM jogo WHERE competicao_id = ? AND estado = 'terminado'
       ) t ON t.inscricao_id = i.id
       WHERE i.competicao_id = ?
       GROUP BY cl.id, cl.nome
       ORDER BY pontos DESC, diferenca DESC, golos_marcados DESC, cl.nome`,
      [id, id, id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao obter classificação' });
  }
});

router.get('/:id/jogos', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query(
      `SELECT j.id, j.jornada, j.data_hora, j.estado, j.golos_casa, j.golos_fora,
        COALESCE(j.estadio, cc.nome_estadio) AS estadio,
        cc.id AS casa_id, cc.nome AS casa,
        cf.id AS fora_id, cf.nome AS fora
       FROM jogo j
       JOIN inscricao ic ON ic.id = j.equipa_casa_id
       JOIN clube cc ON cc.id = ic.clube_id
       JOIN inscricao ifo ON ifo.id = j.equipa_fora_id
       JOIN clube cf ON cf.id = ifo.clube_id
       WHERE j.competicao_id = ?
       ORDER BY j.jornada, j.data_hora, j.id`,
      [id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao obter jogos' });
  }
});

module.exports = router;