const express = require('express');
const { all, get, run } = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  res.json(all(`
    SELECT b.*, COUNT(bi.id) as item_count 
    FROM boms b LEFT JOIN bom_items bi ON b.id = bi.bom_id 
    GROUP BY b.id ORDER BY b.created_at DESC
  `));
});

router.get('/:id', (req, res) => {
  const bom = get('SELECT * FROM boms WHERE id = ?', [Number(req.params.id)]);
  if (!bom) return res.status(404).json({ error: 'BOM not found' });

  const items = all(`
    SELECT bi.*, i.code as item_code, i.name as item_name, i.unit as item_unit, i.cost_per_unit
    FROM bom_items bi JOIN items i ON bi.item_id = i.id WHERE bi.bom_id = ?
  `, [Number(req.params.id)]);

  const totalCost = items.reduce((sum, item) => {
    const effectiveQty = item.qty_required * (1 + item.wastage_pct / 100);
    return sum + effectiveQty * item.cost_per_unit;
  }, 0);

  res.json({ ...bom, items, total_cost: totalCost });
});

router.post('/', (req, res) => {
  const { code, name, description, output_qty, output_unit, items } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'Code and name are required' });

  try {
    const { lastId: bomId } = run(
      'INSERT INTO boms (code, name, description, output_qty, output_unit) VALUES (?, ?, ?, ?, ?)',
      [code, name, description || '', output_qty || 1, output_unit || 'pcs']
    );

    if (items && items.length > 0) {
      for (const item of items) {
        run('INSERT INTO bom_items (bom_id, item_id, qty_required, wastage_pct, notes) VALUES (?, ?, ?, ?, ?)',
          [bomId, item.item_id, item.qty_required, item.wastage_pct || 0, item.notes || '']);
      }
    }

    res.status(201).json(get('SELECT * FROM boms WHERE id = ?', [bomId]));
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'BOM code already exists' });
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', (req, res) => {
  const { code, name, description, output_qty, output_unit, status, items } = req.body;
  try {
    run("UPDATE boms SET code=?, name=?, description=?, output_qty=?, output_unit=?, status=?, updated_at=datetime('now') WHERE id=?",
      [code, name, description, output_qty, output_unit, status, Number(req.params.id)]);

    if (items) {
      run('DELETE FROM bom_items WHERE bom_id = ?', [Number(req.params.id)]);
      for (const item of items) {
        run('INSERT INTO bom_items (bom_id, item_id, qty_required, wastage_pct, notes) VALUES (?, ?, ?, ?, ?)',
          [Number(req.params.id), item.item_id, item.qty_required, item.wastage_pct || 0, item.notes || '']);
      }
    }

    res.json(get('SELECT * FROM boms WHERE id = ?', [Number(req.params.id)]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  run('DELETE FROM boms WHERE id = ?', [Number(req.params.id)]);
  res.json({ success: true });
});

module.exports = router;