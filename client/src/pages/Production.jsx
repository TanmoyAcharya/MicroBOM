import { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { HiPlus, HiPlay, HiCheck, HiX } from 'react-icons/hi';

export default function Production() {
  const [orders, setOrders] = useState([]);
  const [boms, setBoms] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showComplete, setShowComplete] = useState(null);
  const [form, setForm] = useState({ bom_id: '', qty_to_produce: 1, notes: '' });
  const [completeForm, setCompleteForm] = useState({ qty_produced: 0, wastage: [] });
  const [bomItems, setBomItems] = useState([]);

  const load = () => api.get('/production').then(r => setOrders(r.data));
  useEffect(() => {
    load();
    api.get('/boms').then(r => setBoms(r.data.filter(b => b.status === 'Active')));
  }, []);

  const createOrder = async () => {
    if (!form.bom_id) { toast.error('Select a BOM'); return; }
    try {
      await api.post('/production', { ...form, bom_id: Number(form.bom_id) });
      toast.success('Production order created');
      setShowCreate(false);
      setForm({ bom_id: '', qty_to_produce: 1, notes: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const startOrder = async (id) => {
    try {
      await api.post(`/production/${id}/start`);
      toast.success('Production started — materials consumed from inventory');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error starting production');
    }
  };

  const openComplete = async (order) => {
    const res = await api.get(`/production/${order.id}`);
    const items = res.data.bom_items || [];
    setBomItems(items);
    setCompleteForm({
      qty_produced: order.qty_to_produce,
      wastage: items.map(i => ({ item_id: i.item_id, item_name: i.item_name, qty_wasted: 0, reason: '' }))
    });
    setShowComplete(order);
  };

  const completeOrder = async () => {
    const wastage = completeForm.wastage.filter(w => w.qty_wasted > 0);
    try {
      await api.post(`/production/${showComplete.id}/complete`, {
        qty_produced: completeForm.qty_produced,
        wastage
      });
      toast.success('Production completed — finished goods recorded');
      setShowComplete(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const updateWastage = (idx, field, value) => {
    const w = [...completeForm.wastage];
    w[idx] = { ...w[idx], [field]: value };
    setCompleteForm({ ...completeForm, wastage: w });
  };

  const statusColor = (s) => {
    if (s === 'Completed') return 'bg-emerald-100 text-emerald-700';
    if (s === 'In Progress') return 'bg-amber-100 text-amber-700';
    if (s === 'Cancelled') return 'bg-red-100 text-red-700';
    return 'bg-gray-100 text-gray-600';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Production Orders</h2>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <HiPlus className="w-4 h-4" /> New Order
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Order No</th>
              <th className="text-left px-4 py-3 font-medium">BOM</th>
              <th className="text-right px-4 py-3 font-medium">Qty to Produce</th>
              <th className="text-right px-4 py-3 font-medium">Qty Produced</th>
              <th className="text-center px-4 py-3 font-medium">Status</th>
              <th className="text-right px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {orders.map(o => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{o.order_no}</td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-800">{o.bom_name}</span>
                  <span className="text-xs text-gray-400 ml-2">{o.bom_code}</span>
                </td>
                <td className="px-4 py-3 text-right">{o.qty_to_produce}</td>
                <td className="px-4 py-3 text-right">{o.qty_produced}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(o.status)}`}>{o.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    {o.status === 'Planned' && (
                      <button onClick={() => startOrder(o.id)} className="flex items-center gap-1 text-xs bg-amber-50 text-amber-700 hover:bg-amber-100 px-2.5 py-1.5 rounded-lg font-medium">
                        <HiPlay className="w-3.5 h-3.5" /> Start
                      </button>
                    )}
                    {o.status === 'In Progress' && (
                      <button onClick={() => openComplete(o)} className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg font-medium">
                        <HiCheck className="w-3.5 h-3.5" /> Complete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-400">No production orders yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create Order Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">New Production Order</h3>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600"><HiX className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Select BOM (Active only)</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" value={form.bom_id} onChange={e => setForm({...form, bom_id: e.target.value})}>
                  <option value="">-- Select BOM --</option>
                  {boms.map(b => <option key={b.id} value={b.id}>{b.code} - {b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Quantity to Produce</label>
                <input type="number" step="1" min="1" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" value={form.qty_to_produce} onChange={e => setForm({...form, qty_to_produce: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Notes</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={createOrder} className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">Create Order</button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Order Modal */}
      {showComplete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Complete: {showComplete.order_no}</h3>
              <button onClick={() => setShowComplete(null)} className="text-gray-400 hover:text-gray-600"><HiX className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Quantity Produced</label>
                <input type="number" step="1" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" value={completeForm.qty_produced} onChange={e => setCompleteForm({...completeForm, qty_produced: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Wastage per Material (optional)</label>
                <div className="space-y-2">
                  {completeForm.wastage.map((w, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg">
                      <span className="flex-1 text-sm text-gray-700">{w.item_name}</span>
                      <input type="number" step="0.01" placeholder="Qty wasted" className="w-28 border border-gray-200 rounded px-2 py-1.5 text-sm outline-none" value={w.qty_wasted} onChange={e => updateWastage(idx, 'qty_wasted', Number(e.target.value))} />
                      <input placeholder="Reason" className="w-40 border border-gray-200 rounded px-2 py-1.5 text-sm outline-none" value={w.reason} onChange={e => updateWastage(idx, 'reason', e.target.value)} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowComplete(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={completeOrder} className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">Complete Production</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
