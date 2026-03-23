import { useState, useEffect } from 'react';
import api from '../api';

export default function FinishedGoods() {
  const [goods, setGoods] = useState([]);

  useEffect(() => {
    api.get('/inventory/finished-goods').then(r => setGoods(r.data));
  }, []);

  const totalQty = goods.reduce((s, g) => s + g.qty, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Finished Goods</h2>
        <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-lg text-sm font-medium">
          Total: {totalQty} units
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Production Order</th>
              <th className="text-left px-4 py-3 font-medium">BOM</th>
              <th className="text-right px-4 py-3 font-medium">Quantity</th>
              <th className="text-left px-4 py-3 font-medium">Unit</th>
              <th className="text-left px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {goods.map(g => (
              <tr key={g.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{g.order_no}</td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-800">{g.bom_name}</span>
                  <span className="text-xs text-gray-400 ml-2">{g.bom_code}</span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-700">{g.qty}</td>
                <td className="px-4 py-3 text-gray-500">{g.output_unit}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{new Date(g.created_at).toLocaleString()}</td>
              </tr>
            ))}
            {goods.length === 0 && (
              <tr><td colSpan={5} className="text-center py-10 text-gray-400">No finished goods yet. Complete a production order to see results.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
