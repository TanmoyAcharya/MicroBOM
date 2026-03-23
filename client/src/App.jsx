import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Items from './pages/Items';
import Boms from './pages/Boms';
import BomDetail from './pages/BomDetail';
import Production from './pages/Production';
import Inventory from './pages/Inventory';
import FinishedGoods from './pages/FinishedGoods';
import Wastage from './pages/Wastage';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/items" element={<Items />} />
        <Route path="/boms" element={<Boms />} />
        <Route path="/boms/:id" element={<BomDetail />} />
        <Route path="/production" element={<Production />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/finished-goods" element={<FinishedGoods />} />
        <Route path="/wastage" element={<Wastage />} />
      </Routes>
    </Layout>
  );
}