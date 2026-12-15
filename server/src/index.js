require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/associacoes', require('./routes/associacoes'));
app.use('/api/competicoes', require('./routes/competicoes'));
app.use('/api/epocas', require('./routes/epocas'));
app.use('/api/clubes', require('./routes/clubes'));

app.listen(process.env.PORT || 3000, () => console.log('API a correr'));
require('./jobs/agendador').iniciar();