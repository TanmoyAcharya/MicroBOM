const express = require('express');
const { all, get, run } = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  res.json(all('SELECT * FROM items ORDER BY name'));
});

router.get('/:id', (req, res) => {
  const item = get('SELECT * FROM items WHERE id = ?', [Number(req.params.id)]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

router.post('/', (req, res) => {
  const { code, name, unit, cost_per_unit, category } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'Code and name are required' });
  try {
    const { lastId } = run(
      'INSERT INTO items (code, name, unit, cost_per_unit, category) VALUES (?, ?, ?, ?, ?)',
      [code, name, unit || 'pcs', cost_per_unit || 0, category || 'Raw Material']
    );
    res.status(201).json(get('SELECT * FROM items WHERE id = ?', [lastId]));
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'Item code already exists' });
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', (req, res) => {
  const { code, name, unit, cost_per_unit, category } = req.body;
  try {
    run("UPDATE items SET code=?, name=?, unit=?, cost_per_unit=?, category=?, updated_at=datetime('now') WHERE id=?",
      [code, name, unit, cost_per_unit, category, Number(req.params.id)]);
    res.json(get('SELECT * FROM items WHERE id = ?', [Number(req.params.id)]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  run('DELETE FROM items WHERE id = ?', [Number(req.params.id)]);
  res.json({ success: true });
});

router.post('/:id/stock', (req, res) => {
  const { qty, notes } = req.body;
  if (!qty || qty <= 0) return res.status(400).json({ error: 'Valid quantity required' });
  run("INSERT INTO inventory_transactions (item_id, type, qty, reference_type, notes) VALUES (?, 'IN', ?, 'PURCHASE', ?)",
    [Number(req.params.id), qty, notes || 'Stock added']);
  res.json({ success: true });
});

module.exports = router;