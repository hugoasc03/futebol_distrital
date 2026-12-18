# Futebol Distrital

Website que reúne competições, classificações e jogos do futebol distrital português, de várias associações distritais.

> Projeto pessoal de portefólio. Não está publicado online.

## Funcionalidades

- Lista de competições agrupada por associação, com filtros por associação e época
- Classificação calculada a partir dos jogos (pontos, diferença de golos e desempates)
- Calendário e resultados por jornada
- Página de clube com o histórico de jogos
- Pesquisa de clubes
- Sincronização agendada de jogos e resultados a partir de uma API externa
- Importação de clubes e jogos por CSV

## Stack

Angular · Node.js (Express) · MySQL · Docker (opcional, para a base de dados)

## Arquitetura

```mermaid
flowchart LR
  API["API Sofascore (RapidAPI)"] -->|sincronização agendada| N["Node / Express"]
  CSV["Ficheiros CSV"] -->|importação| N
  N <--> DB[("MySQL")]
  N -->|REST /api| A["Angular"]
```

### Modelo de dados

```mermaid
erDiagram
  associacao ||--o{ clube : tem
  associacao ||--o{ competicao : organiza
  epoca ||--o{ competicao : tem
  competicao ||--o{ inscricao : tem
  clube ||--o{ inscricao : participa
  competicao ||--o{ jogo : tem
  inscricao ||--o{ jogo : "joga em casa"
  inscricao ||--o{ jogo : "joga fora"
```

A classificação não é guardada: é calculada na hora a partir dos jogos terminados, para nunca ficar desatualizada.

## Como correr

Pré-requisitos: Node 20+ e MySQL 8 (ou Docker).

```bash
git clone <url-do-repositorio>
cd futebol-distrital

# 1. Base de dados (cria o esquema e dados de exemplo)
npm install
npm run db:up

# 2. Configuração do servidor
cp server/.env.example server/.env

# 3. Dependências
npm --prefix server install
npm --prefix client install

# 4. Arrancar API e frontend
npm run dev
```

- Frontend: http://localhost:4200
- API: http://localhost:3000/api/health

Sem Docker, cria a base de dados `futebol_distrital` no teu MySQL e executa por ordem os ficheiros de `server/sql`.

## Dados

Os dados de exemplo em `server/sql/002_seed.sql` são fictícios.

Para dados reais há duas vias:

**Sincronização com a API** (requer uma subscrição no RapidAPI e a chave em `server/.env`):

```bash
cd server
node scripts/importar-competicoes.js --dry-run              # ver o que seria criado
node scripts/importar-competicoes.js --sem-formacao --sem-tacas
# ativar a sincronização das competições pretendidas (coluna `sincronizar`)
npm run sync                                                 # sincronização manual
```

Com `SYNC_ENABLED=true`, o servidor sincroniza sozinho (ver `server/src/jobs/agendador.js`).

**Importação por CSV** (clubes e jogos):

```bash
node scripts/importar.js clubes <associacaoId> data/clubes.csv
node scripts/importar.js jogos <competicaoId> data/jogos.csv
```

## Estrutura

```
client/   Angular (páginas, serviços)
server/
  src/    API Express (rotas, ligação à BD, agendador)
  scripts/ importação e sincronização de dados
  sql/    esquema e dados de exemplo
```

## Notas

- A chave da API fica só em `server/.env`, que está no `.gitignore`.
- Os dados reais vêm de uma API de terceiros e não fazem parte deste repositório.

## Próximos passos

- Testes automáticos e integração contínua
- Painel de administração para editar resultados
- Documentação da API (OpenAPI)