const express = require('express');
const { all } = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  res.json(all(`
    SELECT 
      i.id, i.code, i.name, i.unit, i.cost_per_unit, i.category,
      COALESCE(SUM(CASE WHEN it.type = 'IN' THEN it.qty ELSE 0 END), 0) as total_in,
      COALESCE(SUM(CASE WHEN it.type = 'OUT' THEN it.qty ELSE 0 END), 0) as total_out,
      COALESCE(SUM(CASE WHEN it.type = 'WASTAGE' THEN it.qty ELSE 0 END), 0) as total_wastage,
      COALESCE(SUM(CASE WHEN it.type = 'IN' THEN it.qty WHEN it.type IN ('OUT','WASTAGE') THEN -it.qty ELSE 0 END), 0) as balance
    FROM items i
    LEFT JOIN inventory_transactions it ON i.id = it.item_id
    GROUP BY i.id ORDER BY i.name
  `));
});

router.get('/finished-goods', (req, res) => {
  res.json(all(`
    SELECT fg.id, fg.qty, fg.created_at, b.code as bom_code, b.name as bom_name, b.output_unit, po.order_no
    FROM finished_goods fg
    JOIN boms b ON fg.bom_id = b.id
    JOIN production_orders po ON fg.production_order_id = po.id
    ORDER BY fg.created_at DESC
  `));
});

router.get('/wastage', (req, res) => {
  res.json(all(`
    SELECT wl.id, wl.qty_wasted, wl.reason, wl.created_at,
      i.code as item_code, i.name as item_name, i.unit as item_unit, po.order_no
    FROM wastage_log wl
    JOIN items i ON wl.item_id = i.id
    LEFT JOIN production_orders po ON wl.production_order_id = po.id
    ORDER BY wl.created_at DESC
  `));
});

router.get('/:itemId/transactions', (req, res) => {
  res.json(all('SELECT * FROM inventory_transactions WHERE item_id = ? ORDER BY created_at DESC',
    [Number(req.params.itemId)]));
});
});

module.exports = router;