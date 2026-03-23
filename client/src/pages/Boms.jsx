import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import { HiPlus, HiEye, HiTrash, HiX } from 'react-icons/hi';

const emptyBom = { code: '', name: '', description: '', output_qty: 1, output_unit: 'pcs', items: [] };

export default function Boms() {
  const [boms, setBoms] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyBom);

  const load = () => api.get('/boms').then(r => setBoms(r.data));
  useEffect(() => {
    load();
    api.get('/items').then(r => setAllItems(r.data));
  }, []);

  const addBomItem = () => {
    if (allItems.length === 0) { toast.error('Add some items first'); return; }
    setForm({ ...form, items: [...form.items, { item_id: allItems[0].id, qty_required: 1, wastage_pct: 0, notes: '' }] });
  };

  const updateBomItem = (idx, field, value) => {
    const updated = [...form.items];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, items: updated });
  };

  const removeBomItem = (idx) => {
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  };

  const save = async () => {
    try {
      await api.post('/boms', form);
      toast.success('BOM created');
      setShowModal(false);
      setForm(emptyBom);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error creating BOM');
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this BOM?')) return;
    await api.delete(`/boms/${id}`);
    toast.success('BOM deleted');
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Bill of Materials</h2>
        <button onClick={() => { setForm(emptyBom); setShowModal(true); }} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <HiPlus className="w-4 h-4" /> Create BOM
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {boms.map(bom => (
          <div key={bom.id} className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-mono text-xs text-gray-400">{bom.code}</p>
                <h3 className="font-semibold text-gray-800 mt-1">{bom.name}</h3>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                bom.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
              }`}>{bom.status}</span>
            </div>
            <p className="text-sm text-gray-500 mb-3">{bom.description || 'No description'}</p>
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Output: {bom.output_qty} {bom.output_unit}</span>
              <span>{bom.item_count} materials</span>
            </div>
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-50">
              <Link to={`/boms/${bom.id}`} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium">
                <HiEye className="w-3.5 h-3.5" /> View Details
              </Link>
              <button onClick={() => remove(bom.id)} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-medium ml-auto">
                <HiTrash className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
        {boms.length === 0 && (
          <div className="col-span-full text-center py-16 text-gray-400">
            <p>No BOMs yet. Click "Create BOM" to get started.</p>
          </div>
        )}
      </div>

      {/* Create BOM Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Create New BOM</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><HiX className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">BOM Code *</label>
                  <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.code} onChange={e => setForm({...form, code: e.target.value})} placeholder="e.g. BOM-001" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Name *</label>
                  <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. Wooden Chair" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Description</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Output Quantity</label>
                  <input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.output_qty} onChange={e => setForm({...form, output_qty: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Output Unit</label>
                  <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" value={form.output_unit} onChange={e => setForm({...form, output_unit: e.target.value})} />
                </div>
              </div>

              {/* BOM Line Items */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-600">Materials</label>
                  <button type="button" onClick={addBomItem} className="text-xs text-emerald-600 hover:text-emerald-800 font-medium flex items-center gap-1">
                    <HiPlus className="w-3 h-3" /> Add Material
                  </button>
                </div>
                {form.items.length === 0 && <p className="text-xs text-gray-400 py-4 text-center">No materials added yet</p>}
                <div className="space-y-2">
                  {form.items.map((bi, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg">
                      <select className="flex-1 border border-gray-200 rounded px-2 py-1.5 text-sm outline-none" value={bi.item_id} onChange={e => updateBomItem(idx, 'item_id', Number(e.target.value))}>
                        {allItems.map(it => <option key={it.id} value={it.id}>{it.code} - {it.name}</option>)}
                      </select>
                      <input type="number" step="0.01" className="w-20 border border-gray-200 rounded px-2 py-1.5 text-sm outline-none" placeholder="Qty" value={bi.qty_required} onChange={e => updateBomItem(idx, 'qty_required', Number(e.target.value))} />
                      <input type="number" step="0.1" className="w-20 border border-gray-200 rounded px-2 py-1.5 text-sm outline-none" placeholder="Waste%" value={bi.wastage_pct} onChange={e => updateBomItem(idx, 'wastage_pct', Number(e.target.value))} />
                      <button onClick={() => removeBomItem(idx)} className="text-red-400 hover:text-red-600 p-1"><HiX className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={save} className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">Create BOM</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
