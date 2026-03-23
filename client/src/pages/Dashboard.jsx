import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { HiOutlineCube, HiOutlineClipboardList, HiOutlineCog, HiOutlineCheckCircle, HiOutlineExclamationCircle } from 'react-icons/hi';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(res => {
      setData(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-20 text-gray-400">Loading...</div>;
  if (!data) return <div className="text-center py-20 text-red-400">Failed to load dashboard</div>;

  const { stats } = data;
  const cards = [
    { label: 'Total Items', value: stats.totalItems, icon: HiOutlineCube, color: 'bg-blue-500', link: '/items' },
    { label: 'Active BOMs', value: `${stats.activeBoms} / ${stats.totalBoms}`, icon: HiOutlineClipboardList, color: 'bg-purple-500', link: '/boms' },
    { label: 'Active Orders', value: stats.activeOrders, icon: HiOutlineCog, color: 'bg-amber-500', link: '/production' },
    { label: 'Finished Goods', value: stats.totalFinishedGoods, icon: HiOutlineCheckCircle, color: 'bg-emerald-500', link: '/finished-goods' },
    { label: 'Completed Orders', value: stats.completedOrders, icon: HiOutlineCheckCircle, color: 'bg-teal-500', link: '/production' },
    { label: 'Total Wastage', value: stats.totalWastage, icon: HiOutlineExclamationCircle, color: 'bg-red-500', link: '/wastage' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {cards.map((c) => (
          <Link key={c.label} to={c.link} className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{c.label}</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{c.value}</p>
              </div>
              <div className={`${c.color} p-3 rounded-lg`}>
                <c.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Recent Production Orders</h3>
          {data.recentOrders.length === 0 ? (
            <p className="text-gray-400 text-sm">No production orders yet</p>
          ) : (
            <div className="space-y-3">
              {data.recentOrders.map(o => (
                <div key={o.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{o.order_no}</p>
                    <p className="text-xs text-gray-400">{o.bom_name}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    o.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                    o.status === 'In Progress' ? 'bg-amber-100 text-amber-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{o.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Low / Out of Stock Items</h3>
          {data.lowStockItems.length === 0 ? (
            <p className="text-gray-400 text-sm">All items have sufficient stock</p>
          ) : (
            <div className="space-y-3">
              {data.lowStockItems.map(i => (
                <div key={i.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{i.name}</p>
                    <p className="text-xs text-gray-400">{i.code}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full font-medium bg-red-100 text-red-700">
                    {i.balance} {i.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
