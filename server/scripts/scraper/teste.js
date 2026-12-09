const { obterHtml } = require('./http');

obterHtml('https://www.zerozero.pt/competicao/af-lisboa-1-divisao')
  .then((html) => console.log('OK:', html.length, 'caracteres'))
  .catch((err) => console.error('Falhou:', err.message));