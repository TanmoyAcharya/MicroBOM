import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import { HiArrowLeft } from 'react-icons/hi';

export default function BomDetail() {
  const { id } = useParams();
  const [bom, setBom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/boms/${id}`).then(r => { setBom(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  const toggleStatus = async () => {
    const newStatus = bom.status === 'Active' ? 'Draft' : 'Active';
    try {
      await api.put(`/boms/${id}`, { ...bom, status: newStatus, items: bom.items.map(i => ({ item_id: i.item_id, qty_required: i.qty_required, wastage_pct: i.wastage_pct, notes: i.notes })) });
      setBom({ ...bom, status: newStatus });
      toast.success(`BOM marked as ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  if (loading) return <div className="text-center py-20 text-gray-400">Loading...</div>;
  if (!bom) return <div className="text-center py-20 text-red-400">BOM not found</div>;

  return (
    <div>
      <Link to="/boms" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <HiArrowLeft className="w-4 h-4" /> Back to BOMs
      </Link>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="font-mono text-sm text-gray-400">{bom.code}</p>
            <h2 className="text-2xl font-bold text-gray-800 mt-1">{bom.name}</h2>
            <p className="text-gray-500 mt-1">{bom.description || 'No description'}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-3 py-1 rounded-full font-medium ${
              bom.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
            }`}>{bom.status}</span>
            <button onClick={toggleStatus} className="text-xs px-3 py-1 border border-gray-200 rounded-full hover:bg-gray-50">
              Mark as {bom.status === 'Active' ? 'Draft' : 'Active'}
            </button>
          </div>
        </div>
        <div className="flex gap-6 text-sm text-gray-500">
          <span>Output: <strong className="text-gray-800">{bom.output_qty} {bom.output_unit}</strong></span>
          <span>Total Cost: <strong className="text-gray-800">${bom.total_cost?.toFixed(2)}</strong></span>
        </div>
      </div>

      {/* Materials Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Materials Required</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Item Code</th>
              <th className="text-left px-4 py-3 font-medium">Item Name</th>
              <th className="text-right px-4 py-3 font-medium">Qty Required</th>
              <th className="text-right px-4 py-3 font-medium">Wastage %</th>
              <th className="text-right px-4 py-3 font-medium">Effective Qty</th>
              <th className="text-right px-4 py-3 font-medium">Unit Cost</th>
              <th className="text-right px-4 py-3 font-medium">Line Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {bom.items?.map(item => {
              const effectiveQty = item.qty_required * (1 + item.wastage_pct / 100);
              const lineCost = effectiveQty * item.cost_per_unit;
              return (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{item.item_code}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{item.item_name}</td>
                  <td className="px-4 py-3 text-right">{item.qty_required} {item.item_unit}</td>
                  <td className="px-4 py-3 text-right text-amber-600">{item.wastage_pct}%</td>
                  <td className="px-4 py-3 text-right font-medium">{effectiveQty.toFixed(2)} {item.item_unit}</td>
                  <td className="px-4 py-3 text-right text-gray-500">${Number(item.cost_per_unit).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-800">${lineCost.toFixed(2)}</td>
                </tr>
              );
            })}
            {(!bom.items || bom.items.length === 0) && (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No materials in this BOM</td></tr>
            )}
          </tbody>
          {bom.items?.length > 0 && (
            <tfoot className="bg-gray-50 font-semibold">
              <tr>
                <td colSpan={6} className="px-4 py-3 text-right text-gray-600">Total Cost:</td>
                <td className="px-4 py-3 text-right text-emerald-700">${bom.total_cost?.toFixed(2)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
