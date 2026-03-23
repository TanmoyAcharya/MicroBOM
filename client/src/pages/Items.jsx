import { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { HiPlus, HiPencil, HiTrash, HiX } from 'react-icons/hi';

const emptyItem = { code: '', name: '', unit: 'pcs', cost_per_unit: 0, category: 'Raw Material' };
const categories = ['Raw Material', 'Component', 'Packaging', 'Consumable', 'Other'];

export default function Items() {
  const [items, setItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyItem);
  const [stockModal, setStockModal] = useState(null);
  const [stockQty, setStockQty] = useState('');
  const [stockNotes, setStockNotes] = useState('');

  const load = () => api.get('/items').then(r => setItems(r.data));
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditId(null); setForm(emptyItem); setShowModal(true); };
  const openEdit = (item) => { setEditId(item.id); setForm(item); setShowModal(true); };

  const save = async () => {
    try {
      if (editId) {
        await api.put(`/items/${editId}`, form);
        toast.success('Item updated');
      } else {
        await api.post('/items', form);
        toast.success('Item created');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error saving item');
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this item?')) return;
    await api.delete(`/items/${id}`);
    toast.success('Item deleted');
    load();
  };

  const addStock = async () => {
    if (!stockQty || Number(stockQty) <= 0) { toast.error('Enter valid quantity'); return; }
    try {
      await api.post(`/items/${stockModal.id}/stock`, { qty: Number(stockQty), notes: stockNotes });
      toast.success('Stock added');
      setStockModal(null);
      setStockQty('');
      setStockNotes('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error adding stock');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Items / Materials</h2>
        <button onClick={openNew} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <HiPlus className="w-4 h-4" /> Add Item
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Code</th>
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-4 py-3 font-medium">Category</th>
              <th className="text-left px-4 py-3 font-medium">Unit</th>
              <th className="text-right px-4 py-3 font-medium">Cost/Unit</th>
              <th className="text-right px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{item.code}</td>
                <td className="px-4 py-3 font-medium text-gray-800">{item.name}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-1 bg-gray-100 rounded-full">{item.category}</span></td>
                <td className="px-4 py-3 text-gray-500">{item.unit}</td>
                <td className="px-4 py-3 text-right text-gray-600">{Number(item.cost_per_unit).toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setStockModal(item)} className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600" title="Add Stock">
                      <HiPlus className="w-4 h-4" />
                    </button>
                    <button onClick={() => openEdit(item)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600" title="Edit">
                      <HiPencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove(item.id)} className="p-1.5 rounded hover:bg-red-50 text-red-600" title="Delete">
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-400">No items yet. Click "Add Item" to get started.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Item Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{editId ? 'Edit Item' : 'New Item'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><HiX className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Code *</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.code} onChange={e => setForm({...form, code: e.target.value})} placeholder="e.g. RM-001" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Name *</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. Steel Rod" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Unit</label>
                  <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Cost per Unit</label>
                  <input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.cost_per_unit} onChange={e => setForm({...form, cost_per_unit: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Category</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  {categories.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={save} className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Modal */}
      {stockModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Add Stock: {stockModal.name}</h3>
              <button onClick={() => setStockModal(null)} className="text-gray-400 hover:text-gray-600"><HiX className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Quantity ({stockModal.unit})</label>
                <input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={stockQty} onChange={e => setStockQty(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Notes</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={stockNotes} onChange={e => setStockNotes(e.target.value)} placeholder="Purchase reference..." />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setStockModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={addStock} className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">Add Stock</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
