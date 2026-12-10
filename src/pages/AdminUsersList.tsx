import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Search, Loader2, User } from 'lucide-react';
import { formStyles } from '@/components/ui/form-styles';

export default function AdminUsersList() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const response = await api.get('/admin/users', { params: { page: 0, size: 100 } });
        setUsers(Array.isArray(response) ? response : (response?.content || []));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((u) =>
    `${u.username || ''} ${u.email || ''}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">System Users</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">View and manage tenant user accounts.</p>
      </div>

      <div className="bg-white dark:bg-[#181a1f] p-4 rounded-xl border border-gray-100 dark:border-white/5 shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`${formStyles.field()} pl-10`}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 bg-white dark:bg-[#181a1f] border border-gray-100 dark:border-white/5 rounded-xl">
          <Loader2 className="animate-spin text-primary mb-4" size={32} />
          <p className="text-gray-500 font-medium">Loading users...</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#181a1f] rounded-xl shadow-sm border border-gray-100 dark:border-white/5 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-white/[0.02] border-b border-gray-100 dark:border-white/5">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">User</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Email</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">MFA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">{u.username}</td>
                  <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300">{u.email}</td>
                  <td className="py-3 px-4 text-xs font-medium text-emerald-600">{u.status || 'ACTIVE'}</td>
                  <td className="py-3 px-4 text-xs">{u.mfaEnabled ? 'Enabled' : 'Disabled'}</td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-500">
                    <div className="flex flex-col items-center">
                      <User size={24} className="mb-2 opacity-50" />
                      No users found
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
