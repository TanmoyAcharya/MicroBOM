const express = require('express');
const { all, get, run } = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  res.json(all(`
    SELECT po.*, b.code as bom_code, b.name as bom_name
    FROM production_orders po JOIN boms b ON po.bom_id = b.id
    ORDER BY po.created_at DESC
  `));
});

router.get('/:id', (req, res) => {
  const order = get(`
    SELECT po.*, b.code as bom_code, b.name as bom_name
    FROM production_orders po JOIN boms b ON po.bom_id = b.id WHERE po.id = ?
  `, [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Production order not found' });

  const bom_items = all(`
    SELECT bi.*, i.code as item_code, i.name as item_name, i.unit as item_unit, i.cost_per_unit
    FROM bom_items bi JOIN items i ON bi.item_id = i.id WHERE bi.bom_id = ?
  `, [order.bom_id]);

  const wastage = all(`
    SELECT wl.*, i.name as item_name, i.unit as item_unit
    FROM wastage_log wl JOIN items i ON wl.item_id = i.id WHERE wl.production_order_id = ?
  `, [Number(req.params.id)]);

  res.json({ ...order, bom_items, wastage });
});

router.post('/', (req, res) => {
  const { bom_id, qty_to_produce, notes } = req.body;
  if (!bom_id || !qty_to_produce) return res.status(400).json({ error: 'BOM and quantity required' });

  const countRow = get('SELECT COUNT(*) as c FROM production_orders');
  const orderNo = `PO-${String((countRow?.c || 0) + 1).padStart(5, '0')}`;

  try {
    const { lastId } = run(
      'INSERT INTO production_orders (order_no, bom_id, qty_to_produce, notes) VALUES (?, ?, ?, ?)',
      [orderNo, bom_id, qty_to_produce, notes || '']
    );
    res.status(201).json(get(`
      SELECT po.*, b.code as bom_code, b.name as bom_name
      FROM production_orders po JOIN boms b ON po.bom_id = b.id WHERE po.id = ?
    `, [lastId]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/start', (req, res) => {
  const order = get('SELECT * FROM production_orders WHERE id = ?', [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'Planned') return res.status(400).json({ error: 'Order must be in Planned status' });

  const bomItems = all('SELECT * FROM bom_items WHERE bom_id = ?', [order.bom_id]);

  // Check stock
  for (const bi of bomItems) {
    const stock = get(`
      SELECT COALESCE(SUM(CASE WHEN type='IN' THEN qty ELSE -qty END), 0) as balance
      FROM inventory_transactions WHERE item_id = ?
    `, [bi.item_id]);
    const needed = bi.qty_required * order.qty_to_produce;
    if (stock.balance < needed) {
      const item = get('SELECT name FROM items WHERE id = ?', [bi.item_id]);
      return res.status(400).json({ error: `Insufficient stock for ${item.name}. Need ${needed}, have ${stock.balance}` });
    }
  }

  // Consume materials
  for (const bi of bomItems) {
    const needed = bi.qty_required * order.qty_to_produce;
    run("INSERT INTO inventory_transactions (item_id, type, qty, reference_type, reference_id, notes) VALUES (?, 'OUT', ?, 'PRODUCTION', ?, ?)",
      [bi.item_id, needed, order.id, `Production ${order.order_no}`]);
  }

  run("UPDATE production_orders SET status='In Progress', started_at=datetime('now'), updated_at=datetime('now') WHERE id=?",
    [Number(req.params.id)]);

  res.json(get(`
    SELECT po.*, b.code as bom_code, b.name as bom_name
    FROM production_orders po JOIN boms b ON po.bom_id = b.id WHERE po.id = ?
  `, [Number(req.params.id)]));
});

router.post('/:id/complete', (req, res) => {
  const { qty_produced, wastage } = req.body;
  const order = get('SELECT * FROM production_orders WHERE id = ?', [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'In Progress') return res.status(400).json({ error: 'Order must be In Progress' });

  const actualQty = qty_produced || order.qty_to_produce;

  // Record finished goods
  run('INSERT INTO finished_goods (production_order_id, bom_id, qty) VALUES (?, ?, ?)',
    [order.id, order.bom_id, actualQty]);

  // Log wastage
  if (wastage && wastage.length > 0) {
    for (const w of wastage) {
      run('INSERT INTO wastage_log (production_order_id, item_id, qty_wasted, reason) VALUES (?, ?, ?, ?)',
        [order.id, w.item_id, w.qty_wasted, w.reason || '']);
      run("INSERT INTO inventory_transactions (item_id, type, qty, reference_type, reference_id, notes) VALUES (?, 'WASTAGE', ?, 'PRODUCTION', ?, ?)",
        [w.item_id, w.qty_wasted, order.id, `Wastage from ${order.order_no}`]);
    }
  }

  run("UPDATE production_orders SET status='Completed', qty_produced=?, completed_at=datetime('now'), updated_at=datetime('now') WHERE id=?",
    [actualQty, order.id]);

  res.json(get(`
    SELECT po.*, b.code as bom_code, b.name as bom_name
    FROM production_orders po JOIN boms b ON po.bom_id = b.id WHERE po.id = ?
  `, [Number(req.params.id)]));
});

module.exports = router;