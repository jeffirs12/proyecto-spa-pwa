require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error('Origen no permitido por CORS'));
    },
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept']
  })
);

app.use(express.json({ limit: '100kb' }));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isProduction ? { rejectUnauthorized: false } : false
});

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: duration
      })
    );
  });
  next();
});

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status: 'ok',
      service: 'api',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error en /health:', err.message);
    res.status(503).json({
      status: 'error',
      service: 'api',
      database: 'disconnected'
    });
  }
});

app.get('/api/items', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, title, body, created_at FROM items ORDER BY id DESC LIMIT 50'
    );
    res.status(200).json(result.rows);
  } catch (err) {
    console.error('Error en GET /api/items:', err.message);
    res.status(500).json({ error: 'Error al consultar los registros' });
  }
});

app.post('/api/items', async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const body = typeof req.body.body === 'string' ? req.body.body.trim() : '';

  if (!title || !body) {
    return res.status(400).json({ error: 'Los campos title y body son obligatorios' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO items (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at',
      [title, body]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error en POST /api/items:', err.message);
    res.status(500).json({ error: 'Error al crear el registro' });
  }
});

app.delete('/api/items/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  try {
    const result = await pool.query('DELETE FROM items WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Registro no encontrado' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Error en DELETE /api/items/:id:', err.message);
    res.status(500).json({ error: 'Error al eliminar el registro' });
  }
});

app.use((err, req, res, next) => {
  console.error('Error middleware:', err.message);
  if (err.message === 'Origen no permitido por CORS') {
    return res.status(403).json({ error: err.message });
  }
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`Back-end escuchando en el puerto ${PORT}`);
});