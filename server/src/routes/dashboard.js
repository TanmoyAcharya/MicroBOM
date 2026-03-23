const express = require('express');
const { get, all } = require('../db');
const router = express.Router();

router.get('/', (req, res) => {
  const totalItems = get('SELECT COUNT(*) as count FROM items')?.count || 0;
  const totalBoms = get('SELECT COUNT(*) as count FROM boms')?.count || 0;
  const activeBoms = get("SELECT COUNT(*) as count FROM boms WHERE status = 'Active'")?.count || 0;
  const totalOrders = get('SELECT COUNT(*) as count FROM production_orders')?.count || 0;
  const activeOrders = get("SELECT COUNT(*) as count FROM production_orders WHERE status IN ('Planned','In Progress')")?.count || 0;
  const completedOrders = get("SELECT COUNT(*) as count FROM production_orders WHERE status = 'Completed'")?.count || 0;
  const totalFinishedGoods = get('SELECT COALESCE(SUM(qty), 0) as total FROM finished_goods')?.total || 0;
  const totalWastage = get('SELECT COALESCE(SUM(qty_wasted), 0) as total FROM wastage_log')?.total || 0;

  const lowStockItems = all(`
    SELECT i.id, i.code, i.name, i.unit,
      COALESCE(SUM(CASE WHEN it.type = 'IN' THEN it.qty WHEN it.type IN ('OUT','WASTAGE') THEN -it.qty ELSE 0 END), 0) as balance
    FROM items i LEFT JOIN inventory_transactions it ON i.id = it.item_id
    GROUP BY i.id HAVING balance <= 0 ORDER BY balance ASC LIMIT 10
  `);

  const recentOrders = all(`
    SELECT po.*, b.name as bom_name FROM production_orders po 
    JOIN boms b ON po.bom_id = b.id ORDER BY po.created_at DESC LIMIT 5
  `);

  res.json({
    stats: { totalItems, totalBoms, activeBoms, totalOrders, activeOrders, completedOrders, totalFinishedGoods, totalWastage },
    lowStockItems,
    recentOrders
  });
});

module.exports = router;