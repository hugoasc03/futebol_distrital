const fs = require('fs');
const { get } = require('../src/services/sofascore');

const argumentos = process.argv.slice(2);
const saida = argumentos.find((a) => a.startsWith('--saida='))?.split('=')[1];
const [caminho, ...pares] = argumentos.filter((a) => !a.startsWith('--saida='));
const params = Object.fromEntries(pares.map((p) => p.split('=')));

get(caminho, params)
  .then((dados) => {
    const texto = JSON.stringify(dados, null, 2);
    if (saida) fs.writeFileSync(saida, texto, 'utf8');
    else console.log(texto);
  })
  .catch((erro) => console.error('Erro:', erro.message));