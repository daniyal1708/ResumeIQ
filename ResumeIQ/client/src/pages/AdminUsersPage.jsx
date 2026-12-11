import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/common/AdminLayout';
import { adminApi } from '../api/adminApi';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await adminApi.listUsers();
      setUsers(res.data?.users || []);
    } catch (_) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (id, currentActive) => {
    try {
      await adminApi.setUserStatus(id, !currentActive);
      load();
    } catch (err) { alert(err.message); }
  };

  const unlock = async (id) => {
    try {
      await adminApi.unlockUser(id);
      alert('Account unlocked successfully.');
      load();
    } catch (err) { alert(err.message); }
  };

  if (loading) return <AdminLayout><div className="text-slate-400">Loading users...</div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">User accounts</h1>
          <p className="mt-1 text-sm text-slate-500">Manage account access and review temporary login locks.</p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {users.map((u) => (
                <tr key={u.user_id} className="transition-colors hover:bg-slate-50">
                  <td className="p-4 font-semibold text-slate-900">{u.full_name}</td>
                  <td className="p-4 text-slate-600">{u.email}</td>
                  <td className="p-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{u.role === 'ADMIN' ? 'Administrator' : 'Job seeker'}</span></td>
                  <td className="p-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-3">
                    <button onClick={() => toggleActive(u.user_id, u.is_active)} className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline">
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    {u.locked_until && new Date(u.locked_until) > new Date() && (
                      <button onClick={() => unlock(u.user_id)} className="text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline">
                        Unlock
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
