const initSqlJs = require('sql.js/dist/sql-asm.js');

let db = null;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();
  db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');

  db.run(`CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    unit TEXT NOT NULL DEFAULT 'pcs', cost_per_unit REAL NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT 'Raw Material',
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS boms (
    id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    description TEXT, output_qty REAL NOT NULL DEFAULT 1, output_unit TEXT NOT NULL DEFAULT 'pcs',
    status TEXT NOT NULL DEFAULT 'Draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS bom_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, bom_id INTEGER NOT NULL, item_id INTEGER NOT NULL,
    qty_required REAL NOT NULL, wastage_pct REAL NOT NULL DEFAULT 0, notes TEXT,
    FOREIGN KEY (bom_id) REFERENCES boms(id) ON DELETE CASCADE, FOREIGN KEY (item_id) REFERENCES items(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS inventory_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER NOT NULL, type TEXT NOT NULL,
    qty REAL NOT NULL, reference_type TEXT, reference_id INTEGER, notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (item_id) REFERENCES items(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS production_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT NOT NULL UNIQUE, bom_id INTEGER NOT NULL,
    qty_to_produce REAL NOT NULL, qty_produced REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Planned', started_at TEXT, completed_at TEXT, notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (bom_id) REFERENCES boms(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS finished_goods (
    id INTEGER PRIMARY KEY AUTOINCREMENT, production_order_id INTEGER NOT NULL,
    bom_id INTEGER NOT NULL, qty REAL NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (production_order_id) REFERENCES production_orders(id), FOREIGN KEY (bom_id) REFERENCES boms(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS wastage_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, production_order_id INTEGER, item_id INTEGER NOT NULL,
    qty_wasted REAL NOT NULL, reason TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (production_order_id) REFERENCES production_orders(id), FOREIGN KEY (item_id) REFERENCES items(id)
  )`);

  // Seed demo data
  seedDemoData(db);

  return db;
}

function seedDemoData(db) {
  const hasItems = query(db, 'SELECT COUNT(*) as c FROM items')[0].c;
  if (hasItems > 0) return;

  // Items
  db.run("INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES ('RM-001','Steel Rod','kg',2.50,'Raw Material')");
  db.run("INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES ('RM-002','Wood Plank','pcs',8.00,'Raw Material')");
  db.run("INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES ('RM-003','Screws (Box)','box',3.50,'Component')");
  db.run("INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES ('RM-004','Paint (Ltr)','ltr',12.00,'Consumable')");
  db.run("INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES ('RM-005','Varnish','ltr',15.00,'Consumable')");
  db.run("INSERT INTO items (code,name,unit,cost_per_unit,category) VALUES ('RM-006','Foam Padding','pcs',6.00,'Component')");

  // Inventory stock
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (1,'IN',500,'PURCHASE','Initial stock')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (2,'IN',200,'PURCHASE','Initial stock')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (3,'IN',100,'PURCHASE','Initial stock')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (4,'IN',50,'PURCHASE','Initial stock')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (5,'IN',30,'PURCHASE','Initial stock')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,notes) VALUES (6,'IN',80,'PURCHASE','Initial stock')");

  // BOMs
  db.run("INSERT INTO boms (code,name,description,output_qty,output_unit,status) VALUES ('BOM-001','Wooden Chair','Standard wooden chair with padding',1,'pcs','Active')");
  db.run("INSERT INTO boms (code,name,description,output_qty,output_unit,status) VALUES ('BOM-002','Steel Shelf','Small steel storage shelf',1,'pcs','Active')");
  db.run("INSERT INTO boms (code,name,description,output_qty,output_unit,status) VALUES ('BOM-003','Painted Table','Painted wooden table',1,'pcs','Draft')");

  // BOM Items
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (1,2,4,5)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (1,3,1,0)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (1,5,0.5,10)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (1,6,1,0)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (2,1,10,3)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (2,3,2,0)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (3,2,6,5)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (3,3,2,0)");
  db.run("INSERT INTO bom_items (bom_id,item_id,qty_required,wastage_pct) VALUES (3,4,1,15)");

  // Production orders
  db.run("INSERT INTO production_orders (order_no,bom_id,qty_to_produce,qty_produced,status,started_at,completed_at) VALUES ('PO-00001',1,10,10,'Completed',datetime('now'),datetime('now'))");
  db.run("INSERT INTO production_orders (order_no,bom_id,qty_to_produce,status,started_at) VALUES ('PO-00002',2,5,'In Progress',datetime('now'))");
  db.run("INSERT INTO production_orders (order_no,bom_id,qty_to_produce,status) VALUES ('PO-00003',1,20,'Planned')");

  // Consume materials for PO-00001 (10 chairs)
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (2,'OUT',40,'PRODUCTION',1,'Production PO-00001')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (3,'OUT',10,'PRODUCTION',1,'Production PO-00001')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (5,'OUT',5,'PRODUCTION',1,'Production PO-00001')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (6,'OUT',10,'PRODUCTION',1,'Production PO-00001')");

  // Consume materials for PO-00002 (5 shelves, in progress)
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (1,'OUT',50,'PRODUCTION',2,'Production PO-00002')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (3,'OUT',10,'PRODUCTION',2,'Production PO-00002')");

  // Finished goods for PO-00001
  db.run("INSERT INTO finished_goods (production_order_id,bom_id,qty) VALUES (1,1,10)");

  // Wastage
  db.run("INSERT INTO wastage_log (production_order_id,item_id,qty_wasted,reason) VALUES (1,2,3,'Cracked planks')");
  db.run("INSERT INTO wastage_log (production_order_id,item_id,qty_wasted,reason) VALUES (1,5,0.2,'Spill during varnish')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (2,'WASTAGE',3,'PRODUCTION',1,'Wastage from PO-00001')");
  db.run("INSERT INTO inventory_transactions (item_id,type,qty,reference_type,reference_id,notes) VALUES (5,'WASTAGE',0.2,'PRODUCTION',1,'Wastage from PO-00001')");
}

function query(database, sql, params = []) {
  const stmt = database.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function queryOne(database, sql, params = []) {
  const rows = query(database, sql, params);
  return rows[0] || null;
}

function execute(database, sql, params = []) {
  database.run(sql, params);
  const lastId = database.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0] || 0;
  return { lastId, changes: database.getRowsModified() };
}

module.exports = { getDb, query, queryOne, execute };
