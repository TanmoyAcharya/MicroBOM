# MicroBOM - Simple BOM Management

A lightweight ERP focused entirely on **Bill of Materials (BOM)** management for small companies.

## Features

- **Items / Materials** - Manage raw materials with codes, units, and costs
- **Bill of Materials** - Create BOMs with materials, quantities, and wastage percentages
- **Production Orders** - Produce finished goods from BOMs (auto-consumes inventory)
- **Inventory** - Auto-calculated stock levels from all transactions
- **Finished Goods** - Track completed production output
- **Wastage Tracking** - Log and monitor material waste per production order
- **Dashboard** - Overview stats, low stock alerts, recent orders

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** SQLite (via sql.js, zero-config)

## Quick Start

```bash
# Install all dependencies
cd server && npm install
cd ../client && npm install

# Start the backend (port 4000)
cd server && npm run dev

# Start the frontend (port 3000) - in another terminal
cd client && npm run dev
```

Open **http://localhost:3000** in your browser.

## Workflow

1. **Add Items** - Create your raw materials in Items page
2. **Add Stock** - Add inventory stock for each item
3. **Create BOM** - Define a Bill of Materials with required materials
4. **Activate BOM** - Mark BOM as Active when ready
5. **Create Production Order** - Select a BOM and quantity to produce
6. **Start Production** - Materials are consumed from inventory
7. **Complete Production** - Finished goods are recorded, wastage is logged

## Project Structure

```
MicroBOM/
├── server/             # Express API
│   └── src/
│       ├── index.js    # Server entry
│       ├── db.js       # SQLite database
│       └── routes/     # API routes
├── client/             # React frontend
│   └── src/
│       ├── pages/      # Page components
│       ├── components/ # Shared components
│       └── api.js      # Axios instance
└── README.md
```
