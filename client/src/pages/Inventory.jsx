import { useState, useEffect } from 'react';
import api from '../api';

export default function Inventory() {
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    api.get('/inventory').then(r => setInventory(r.data));
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Inventory</h2>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Code</th>
              <th className="text-left px-4 py-3 font-medium">Item Name</th>
              <th className="text-left px-4 py-3 font-medium">Category</th>
              <th className="text-right px-4 py-3 font-medium">Total In</th>
              <th className="text-right px-4 py-3 font-medium">Total Out</th>
              <th className="text-right px-4 py-3 font-medium">Wastage</th>
              <th className="text-right px-4 py-3 font-medium">Balance</th>
              <th className="text-right px-4 py-3 font-medium">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {inventory.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{item.code}</td>
                <td className="px-4 py-3 font-medium text-gray-800">{item.name}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-1 bg-gray-100 rounded-full">{item.category}</span></td>
                <td className="px-4 py-3 text-right text-emerald-600">{item.total_in} {item.unit}</td>
                <td className="px-4 py-3 text-right text-red-500">{item.total_out} {item.unit}</td>
                <td className="px-4 py-3 text-right text-amber-600">{item.total_wastage} {item.unit}</td>
                <td className="px-4 py-3 text-right">
                  <span className={`font-semibold ${item.balance <= 0 ? 'text-red-600' : 'text-gray-800'}`}>
                    {item.balance} {item.unit}
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-gray-600">${(item.balance * item.cost_per_unit).toFixed(2)}</td>
              </tr>
            ))}
            {inventory.length === 0 && (
              <tr><td colSpan={8} className="text-center py-10 text-gray-400">No inventory data yet. Add items and stock first.</td></tr>
            )}
          </tbody>
          {inventory.length > 0 && (
            <tfoot className="bg-gray-50 font-semibold">
              <tr>
                <td colSpan={7} className="px-4 py-3 text-right text-gray-600">Total Inventory Value:</td>
                <td className="px-4 py-3 text-right text-emerald-700">
                  ${inventory.reduce((s, i) => s + Math.max(0, i.balance) * i.cost_per_unit, 0).toFixed(2)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
