const express = require('express');
const { getDb, query, queryOne, execute } = require('./_db');

const app = express();
app.use(express.json());

// ── Dashboard ─────────────────────────────────────────
app.get('/api/dashboard', async (req, res) => {
  const db = await getDb();
  const stats = {
    totalItems: queryOne(db, 'SELECT COUNT(*) as c FROM items').c,
    totalBoms: queryOne(db, 'SELECT COUNT(*) as c FROM boms').c,
    activeBoms: queryOne(db, "SELECT COUNT(*) as c FROM boms WHERE status='Active'").c,
    totalOrders: queryOne(db, 'SELECT COUNT(*) as c FROM production_orders').c,
    activeOrders: queryOne(db, "SELECT COUNT(*) as c FROM production_orders WHERE status IN ('Planned','In Progress')").c,
    completedOrders: queryOne(db, "SELECT COUNT(*) as c FROM production_orders WHERE status='Completed'").c,
    totalFinishedGoods: queryOne(db, 'SELECT COALESCE(SUM(qty),0) as t FROM finished_goods').t,
    totalWastage: queryOne(db, 'SELECT COALESCE(SUM(qty_wasted),0) as t FROM wastage_log').t,
  };
  const lowStockItems = query(db, `SELECT i.id,i.code,i.name,i.unit,
    COALESCE(SUM(CASE WHEN it.type='IN' THEN it.qty WHEN it.type IN('OUT','WASTAGE') THEN -it.qty ELSE 0 END),0) as balance
    FROM items i LEFT JOIN inventory_transactions it ON i.id=it.item_id GROUP BY i.id HAVING balance<=0 ORDER BY balance LIMIT 10`);
  const recentOrders = query(db, `SELECT po.*,b.name as bom_name FROM production_orders po JOIN boms b ON po.bom_id=b.id ORDER BY po.created_at DESC LIMIT 5`);
  res.json({ stats, lowStockItems, recentOrders });
});

// ── Items ─────────────────────────────────────────────
app.get('/api/items', async (req, res) => {
  const db = await getDb();
  res.json(query(db, 'SELECT * FROM items ORDER BY name'));
});

app.get('/api/items/:id', async (req, res) => {
  const db = await getDb();
  const item = queryOne(db, 'SELECT * FROM items WHERE id=?', [Number(req.params.id)]);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
});

app.post('/api/items', async (req, res) => {
  const db = await getDb();
  const { code, name, unit, cost_per_unit, category } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'Code and name required' });
  try {
    const { lastId } = execute(db, 'INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES (?,?,?,?,?)',
      [code, name, unit || 'pcs', cost_per_unit || 0, category || 'Raw Material']);
    res.status(201).json(queryOne(db, 'SELECT * FROM items WHERE id=?', [lastId]));
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Code exists' });
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/items/:id', async (req, res) => {
  const db = await getDb();
  const { code, name, unit, cost_per_unit, category } = req.body;
  execute(db, "UPDATE items SET code=?,name=?,unit=?,cost_per_unit=?,category=?,updated_at=datetime('now') WHERE id=?",
    [code, name, unit, cost_per_unit, category, Number(req.params.id)]);
  res.json(queryOne(db, 'SELECT * FROM items WHERE id=?', [Number(req.params.id)]));
});

app.delete('/api/items/:id', async (req, res) => {
  const db = await getDb();
  execute(db, 'DELETE FROM items WHERE id=?', [Number(req.params.id)]);
  res.json({ success: true });
});

app.post('/api/items/:id/stock', async (req, res) => {
  const db = await getDb();
  const { qty, notes } = req.body;
  if (!qty || qty <= 0) return res.status(400).json({ error: 'Valid qty required' });
  execute(db, "INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (?,'IN',?,'PURCHASE',?)",
    [Number(req.params.id), qty, notes || 'Stock added']);
  res.json({ success: true });
});

// ── BOMs ──────────────────────────────────────────────
app.get('/api/boms', async (req, res) => {
  const db = await getDb();
  res.json(query(db, `SELECT b.*,COUNT(bi.id) as item_count FROM boms b LEFT JOIN bom_items bi ON b.id=bi.bom_id GROUP BY b.id ORDER BY b.created_at DESC`));
});

app.get('/api/boms/:id', async (req, res) => {
  const db = await getDb();
  const bom = queryOne(db, 'SELECT * FROM boms WHERE id=?', [Number(req.params.id)]);
  if (!bom) return res.status(404).json({ error: 'Not found' });
  const items = query(db, `SELECT bi.*,i.code as item_code,i.name as item_name,i.unit as item_unit,i.cost_per_unit
    FROM bom_items bi JOIN items i ON bi.item_id=i.id WHERE bi.bom_id=?`, [Number(req.params.id)]);
  const total_cost = items.reduce((s, i) => s + i.qty_required * (1 + i.wastage_pct / 100) * i.cost_per_unit, 0);
  res.json({ ...bom, items, total_cost });
});

app.post('/api/boms', async (req, res) => {
  const db = await getDb();
  const { code, name, description, output_qty, output_unit, items } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'Code and name required' });
  try {
    const { lastId } = execute(db, 'INSERT INTO boms (code,name,description,output_qty,output_unit) VALUES (?,?,?,?,?)',
      [code, name, description || '', output_qty || 1, output_unit || 'pcs']);
    if (items?.length) {
      for (const i of items) {
        execute(db, 'INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct,notes) VALUES (?,?,?,?,?)',
          [lastId, i.item_id, i.qty_required, i.wastage_pct || 0, i.notes || '']);
      }
    }
    res.status(201).json(queryOne(db, 'SELECT * FROM boms WHERE id=?', [lastId]));
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Code exists' });
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/boms/:id', async (req, res) => {
  const db = await getDb();
  const { code, name, description, output_qty, output_unit, status, items } = req.body;
  execute(db, "UPDATE boms SET code=?,name=?,description=?,output_qty=?,output_unit=?,status=?,updated_at=datetime('now') WHERE id=?",
    [code, name, description, output_qty, output_unit, status, Number(req.params.id)]);
  if (items) {
    execute(db, 'DELETE FROM bom_items WHERE bom_id=?', [Number(req.params.id)]);
    for (const i of items) {
      execute(db, 'INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct,notes) VALUES (?,?,?,?,?)',
        [Number(req.params.id), i.item_id, i.qty_required, i.wastage_pct || 0, i.notes || '']);
    }
  }
  res.json(queryOne(db, 'SELECT * FROM boms WHERE id=?', [Number(req.params.id)]));
});

app.delete('/api/boms/:id', async (req, res) => {
  const db = await getDb();
  execute(db, 'DELETE FROM boms WHERE id=?', [Number(req.params.id)]);
  res.json({ success: true });
});

// ── Production ────────────────────────────────────────
app.get('/api/production', async (req, res) => {
  const db = await getDb();
  res.json(query(db, `SELECT po.*,b.code as bom_code,b.name as bom_name FROM production_orders po JOIN boms b ON po.bom_id=b.id ORDER BY po.created_at DESC`));
});

app.get('/api/production/:id', async (req, res) => {
  const db = await getDb();
  const order = queryOne(db, `SELECT po.*,b.code as bom_code,b.name as bom_name FROM production_orders po JOIN boms b ON po.bom_id=b.id WHERE po.id=?`, [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Not found' });
  const bom_items = query(db, `SELECT bi.*,i.code as item_code,i.name as item_name,i.unit as item_unit,i.cost_per_unit
    FROM bom_items bi JOIN items i ON bi.item_id=i.id WHERE bi.bom_id=?`, [order.bom_id]);
  const wastage = query(db, `SELECT wl.*,i.name as item_name,i.unit as item_unit FROM wastage_log wl JOIN items i ON wl.item_id=i.id WHERE wl.production_order_id=?`, [Number(req.params.id)]);
  res.json({ ...order, bom_items, wastage });
});

app.post('/api/production', async (req, res) => {
  const db = await getDb();
  const { bom_id, qty_to_produce, notes } = req.body;
  if (!bom_id || !qty_to_produce) return res.status(400).json({ error: 'BOM and qty required' });
  const count = queryOne(db, 'SELECT COUNT(*) as c FROM production_orders').c;
  const orderNo = `PO-${String(count + 1).padStart(5, '0')}`;
  const { lastId } = execute(db, 'INSERT INTO production_orders (order_no,bom_id,qty_to_produce,notes) VALUES (?,?,?,?)',
    [orderNo, bom_id, qty_to_produce, notes || '']);
  res.status(201).json(queryOne(db, `SELECT po.*,b.code as bom_code,b.name as bom_name FROM production_orders po JOIN boms b ON po.bom_id=b.id WHERE po.id=?`, [lastId]));
});

app.post('/api/production/:id/start', async (req, res) => {
  const db = await getDb();
  const order = queryOne(db, 'SELECT * FROM production_orders WHERE id=?', [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Not found' });
  if (order.status !== 'Planned') return res.status(400).json({ error: 'Must be Planned' });
  const bomItems = query(db, 'SELECT * FROM bom_items WHERE bom_id=?', [order.bom_id]);
  for (const bi of bomItems) {
    const stock = queryOne(db, `SELECT COALESCE(SUM(CASE WHEN type='IN' THEN qty ELSE -qty END),0) as balance FROM inventory_transactions WHERE item_id=?`, [bi.item_id]);
    const needed = bi.qty_required * order.qty_to_produce;
    if (stock.balance < needed) {
      const item = queryOne(db, 'SELECT name FROM items WHERE id=?', [bi.item_id]);
      return res.status(400).json({ error: `Insufficient stock for ${item.name}. Need ${needed}, have ${stock.balance}` });
    }
  }
  for (const bi of bomItems) {
    const needed = bi.qty_required * order.qty_to_produce;
    execute(db, "INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (?,'OUT',?,'PRODUCTION',?,?)",
      [bi.item_id, needed, order.id, `Production ${order.order_no}`]);
  }
  execute(db, "UPDATE production_orders SET status='In Progress',started_at=datetime('now'),updated_at=datetime('now') WHERE id=?", [Number(req.params.id)]);
  res.json(queryOne(db, `SELECT po.*,b.code as bom_code,b.name as bom_name FROM production_orders po JOIN boms b ON po.bom_id=b.id WHERE po.id=?`, [Number(req.params.id)]));
});

app.post('/api/production/:id/complete', async (req, res) => {
  const db = await getDb();
  const { qty_produced, wastage } = req.body;
  const order = queryOne(db, 'SELECT * FROM production_orders WHERE id=?', [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Not found' });
  if (order.status !== 'In Progress') return res.status(400).json({ error: 'Must be In Progress' });
  const actualQty = qty_produced || order.qty_to_produce;
  execute(db, 'INSERT INTO finished_goods (production_order_id,bom_id,qty) VALUES (?,?,?)', [order.id, order.bom_id, actualQty]);
  if (wastage?.length) {
    for (const w of wastage) {
      execute(db, 'INSERT INTO wastage_log (production_order_id,item_id,qty_wasted,reason) VALUES (?,?,?,?)', [order.id, w.item_id, w.qty_wasted, w.reason || '']);
      execute(db, "INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (?,'WASTAGE',?,'PRODUCTION',?,?)",
        [w.item_id, w.qty_wasted, order.id, `Wastage from ${order.order_no}`]);
    }
  }
  execute(db, "UPDATE production_orders SET status='Completed',qty_produced=?,completed_at=datetime('now'),updated_at=datetime('now') WHERE id=?", [actualQty, order.id]);
  res.json(queryOne(db, `SELECT po.*,b.code as bom_code,b.name as bom_name FROM production_orders po JOIN boms b ON po.bom_id=b.id WHERE po.id=?`, [Number(req.params.id)]));
});

// ── Inventory ─────────────────────────────────────────
app.get('/api/inventory', async (req, res) => {
  const db = await getDb();
  res.json(query(db, `SELECT i.id,i.code,i.name,i.unit,i.cost_per_unit,i.category,
    COALESCE(SUM(CASE WHEN it.type='IN' THEN it.qty ELSE 0 END),0) as total_in,
    COALESCE(SUM(CASE WHEN it.type='OUT' THEN it.qty ELSE 0 END),0) as total_out,
    COALESCE(SUM(CASE WHEN it.type='WASTAGE' THEN it.qty ELSE 0 END),0) as total_wastage,
    COALESCE(SUM(CASE WHEN it.type='IN' THEN it.qty WHEN it.type IN('OUT','WASTAGE') THEN -it.qty ELSE 0 END),0) as balance
    FROM items i LEFT JOIN inventory_transactions it ON i.id=it.item_id GROUP BY i.id ORDER BY i.name`));
});

app.get('/api/inventory/finished-goods', async (req, res) => {
  const db = await getDb();
  res.json(query(db, `SELECT fg.id,fg.qty,fg.created_at,b.code as bom_code,b.name as bom_name,b.output_unit,po.order_no
    FROM finished_goods fg JOIN boms b ON fg.bom_id=b.id JOIN production_orders po ON fg.production_order_id=po.id ORDER BY fg.created_at DESC`));
});

app.get('/api/inventory/wastage', async (req, res) => {
  const db = await getDb();
  res.json(query(db, `SELECT wl.id,wl.qty_wasted,wl.reason,wl.created_at,i.code as item_code,i.name as item_name,i.unit as item_unit,po.order_no
    FROM wastage_log wl JOIN items i ON wl.item_id=i.id LEFT JOIN production_orders po ON wl.production_order_id=po.id ORDER BY wl.created_at DESC`));
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', name: 'MicroBOM API' }));

module.exports = app;
