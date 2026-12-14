require('dotenv').config();
const sofascore = require('../src/services/sofascore');
const db = require('../src/config/db');

const CATEGORIA_PORTUGAL_AMATEUR = 1583;

const ASSOCIACOES = [
  { nome: 'Associação de Futebol do Algarve', re: /\balgarve\b/ },
  { nome: 'Associação de Futebol de Angra do Heroísmo', re: /\bangra\b/ },
  { nome: 'Associação de Futebol de Aveiro', re: /\baveiro\b/ },
  { nome: 'Associação de Futebol de Beja', re: /\bbeja\b/ },
  { nome: 'Associação de Futebol de Braga', re: /\bbraga\b/ },
  { nome: 'Associação de Futebol de Bragança', re: /\bbraganca\b/ },
  { nome: 'Associação de Futebol de Castelo Branco', re: /castelo branco|a\.?f\.? castelo/ },
  { nome: 'Associação de Futebol de Coimbra', re: /\bcoimbra\b/ },
  { nome: 'Associação de Futebol de Évora', re: /\bevora\b/ },
  { nome: 'Associação de Futebol da Guarda', re: /\bguarda\b/ },
  { nome: 'Associação de Futebol da Horta', re: /\bhorta\b/ },
  { nome: 'Associação de Futebol de Leiria', re: /\bleiria\b/ },
  { nome: 'Associação de Futebol de Lisboa', re: /\blisboa\b/ },
  { nome: 'Associação de Futebol da Madeira', re: /\bmadeira\b/ },
  { nome: 'Associação de Futebol de Ponta Delgada', re: /ponta delgada|a\.?f\.? ponta/ },
  { nome: 'Associação de Futebol de Portalegre', re: /\bportalegre\b/ },
  { nome: 'Associação de Futebol do Porto', re: /\bporto\b/ },
  { nome: 'Associação de Futebol de Santarém', re: /\bsantarem\b/ },
  { nome: 'Associação de Futebol de Setúbal', re: /\bsetubal\b/ },
  { nome: 'Associação de Futebol de Viana do Castelo', re: /\bviana\b/ },
  { nome: 'Associação de Futebol de Vila Real', re: /vila real|a\.?f\.? vila\b(?! do)/ },
  { nome: 'Associação de Futebol de Viseu', re: /\bviseu\b/ },
];

const EXCLUIR = /inatel|footmania|friendly|legends|liga a portugal/;
const FORMACAO = /\b(u-?\d{2}|sub-?\d{2}|juniores|juvenis|iniciados|infantis|benjamins|traquinas)\b/;
const TACAS = /\b(taca|supertaca)\b/;

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const valor = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];

const DRY_RUN = flag('dry-run');
const ATIVAR = flag('ativar');
const SEM_FORMACAO = flag('sem-formacao');
const SEM_TACAS = flag('sem-tacas');
const EPOCA_ALVO = valor('epoca') ?? '26/27';
const FILTRO = valor('associacao') ? normalizar(valor('associacao')) : null;

function normalizar(s) {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function idDe(sqlInsert, paramsInsert, sqlSelect, paramsSelect) {
  await db.query(sqlInsert, paramsInsert);
  const [[linha]] = await db.query(sqlSelect, paramsSelect);
  return linha.id;
}

async function main() {
  const dados = await sofascore.get('tournaments/list', { categoryId: CATEGORIA_PORTUGAL_AMATEUR });
  const todos = dados.groups.flatMap((g) => g.uniqueTournaments);

  const escolhidas = [];
  const semAssociacao = [];
  for (const t of todos) {
    const nome = t.name.trim();
    const n = normalizar(nome);
    const hits = EXCLUIR.test(n) ? [] : ASSOCIACOES.filter((a) => a.re.test(n));
    if (hits.length !== 1) { semAssociacao.push(nome); continue; }

    const assoc = hits[0];
    if (FILTRO && !normalizar(assoc.nome).includes(FILTRO)) continue;
    if (SEM_FORMACAO && FORMACAO.test(n)) continue;
    if (SEM_TACAS && TACAS.test(n)) continue;
    escolhidas.push({ id: t.id, nome, assoc, tipo: TACAS.test(n) ? 'taca' : 'liga' });
  }

  console.log(`${escolhidas.length} competições selecionadas, ${semAssociacao.length} sem associação (ignoradas)`);

  if (DRY_RUN) {
    const porAssoc = {};
    escolhidas.forEach((c) => { porAssoc[c.assoc.nome] = (porAssoc[c.assoc.nome] ?? 0) + 1; });
    console.table(porAssoc);
    console.log(`Gastaria ${escolhidas.length + 1} pedidos à API (1 lista + 1 por competição).`);
    console.log('Ignoradas:', semAssociacao.join(' | '));
    return;
  }

  const [anoIni, anoFim] = EPOCA_ALVO.split('/');
  const designacao = `20${anoIni}/20${anoFim}`;
  const epocaId = await idDe(
    'INSERT INTO epoca (designacao) VALUES (?) ON DUPLICATE KEY UPDATE designacao = designacao',
    [designacao],
    'SELECT id FROM epoca WHERE designacao = ?',
    [designacao]
  );

  const associacoes = new Map();
  let criadas = 0;
  let semEpoca = 0;

  for (const c of escolhidas) {
    const { seasons } = await sofascore.get('tournaments/get-seasons', { tournamentId: c.id });
    const atual = seasons?.[0];
    if (!atual || atual.year !== EPOCA_ALVO) { semEpoca++; await esperar(300); continue; }

    if (!associacoes.has(c.assoc.nome)) {
      associacoes.set(c.assoc.nome, await idDe(
        'INSERT INTO associacao (nome) VALUES (?) ON DUPLICATE KEY UPDATE nome = nome',
        [c.assoc.nome],
        'SELECT id FROM associacao WHERE nome = ?',
        [c.assoc.nome]
      ));
    }

    const divisao = /(\d)a?\s*divisao/.exec(normalizar(c.nome))?.[1] ?? null;
    await db.query(
      `INSERT INTO competicao (associacao_id, epoca_id, nome, divisao, tipo,
                               sofascore_tournament_id, sofascore_season_id, sincronizar)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE nome = VALUES(nome), sincronizar = sincronizar OR VALUES(sincronizar)`,
      [associacoes.get(c.assoc.nome), epocaId, c.nome, divisao, c.tipo, c.id, atual.id, ATIVAR]
    );
    criadas++;
    await esperar(300);
  }

  console.log(`Criadas/atualizadas: ${criadas}. Sem época ${EPOCA_ALVO}: ${semEpoca}.`);
  console.log(`Sincronização ${ATIVAR ? 'ATIVADA' : 'desligada'} nas novas competições.`);
}

main()
  .catch((err) => { console.error('Erro:', err.message); process.exitCode = 1; })
  .finally(() => db.end());