require('dotenv').config();

const BASE_URL = `https://${process.env.RAPIDAPI_HOST}`;

async function get(caminho, params = {}) {
  const url = new URL(caminho, BASE_URL);
  for (const [chave, valor] of Object.entries(params)) url.searchParams.set(chave, valor);

  const res = await fetch(url, {
    headers: {
      'x-rapidapi-key': process.env.RAPIDAPI_KEY,
      'x-rapidapi-host': process.env.RAPIDAPI_HOST,
    },
  });
  if (!res.ok) throw new Error(`Sofascore API ${res.status}: ${await res.text()}`);
  return res.json();
}

module.exports = { get };