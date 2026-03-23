import { useState, useEffect } from 'react';
import api from '../api';

export default function Wastage() {
  const [wastage, setWastage] = useState([]);

  useEffect(() => {
    api.get('/inventory/wastage').then(r => setWastage(r.data));
  }, []);

  const totalWasted = wastage.reduce((s, w) => s + w.qty_wasted, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Wastage Log</h2>
        <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm font-medium">
          Total Wasted: {totalWasted.toFixed(2)} units
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Production Order</th>
              <th className="text-left px-4 py-3 font-medium">Item</th>
              <th className="text-right px-4 py-3 font-medium">Qty Wasted</th>
              <th className="text-left px-4 py-3 font-medium">Unit</th>
              <th className="text-left px-4 py-3 font-medium">Reason</th>
              <th className="text-left px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {wastage.map(w => (
              <tr key={w.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{w.order_no || '-'}</td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-800">{w.item_name}</span>
                  <span className="text-xs text-gray-400 ml-2">{w.item_code}</span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-red-600">{w.qty_wasted}</td>
                <td className="px-4 py-3 text-gray-500">{w.item_unit}</td>
                <td className="px-4 py-3 text-gray-500">{w.reason || '-'}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{new Date(w.created_at).toLocaleString()}</td>
              </tr>
            ))}
            {wastage.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-400">No wastage recorded yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
