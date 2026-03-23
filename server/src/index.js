const express = require('express');
const cors = require('cors');
const db = require('./db');
const itemRoutes = require('./routes/items');
const bomRoutes = require('./routes/boms');
const productionRoutes = require('./routes/production');
const inventoryRoutes = require('./routes/inventory');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/items', itemRoutes);
app.use('/api/boms', bomRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'MicroBOM API' });
});

// Initialize database (async), then start server
db.initialize().then(() => {
  app.listen(PORT, () => {
    console.log(`MicroBOM API running on http://localhost:${PORT}`);
  });
});
