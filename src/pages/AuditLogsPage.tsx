import { useEffect, useState } from 'react';
import { Download, RefreshCw, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

interface AuditLogRow {
  id: string;
  action: string;
  entityName: string | null;
  entityId: string | null;
  userId: string | null;
  ipAddress: string | null;
  correlationId: string | null;
  createdAt: string;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  const fetchLogs = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/audit-logs', {
        skipCache: true,
        params: {
          page: targetPage,
          size: 25,
          action: actionFilter || undefined,
          entityName: entityFilter || undefined,
        },
      });
      setLogs(res.content || []);
      setTotalPages(res.totalPages || 0);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(0);
    setPage(0);
  }, [actionFilter, entityFilter]);

  const handleExportCsv = async () => {
    try {
      const blob = await api.get('/admin/audit-logs/export', {
        responseType: 'blob',
        skipCache: true,
        params: {
          action: actionFilter || undefined,
          entityName: entityFilter || undefined,
        },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Audit log CSV exported');
    } catch (err: any) {
      toast.error(err?.message || 'Export failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-md p-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-md bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Security & Compliance Audit Trail</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Append-only tamper-evident activity records (ISO 27001 A.8.15 / SOC 2 CC7.2)</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchLogs(page)}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-md p-3">
        <input
          type="text"
          placeholder="Filter by action (e.g. LOGIN_SUCCESS, ACCESS_DENIED)"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="flex-1 min-w-[220px] rounded-md border border-gray-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
        />
        <input
          type="text"
          placeholder="Filter by entity (e.g. User, File, Role)"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="w-60 rounded-md border border-gray-300 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs"
        />
      </div>

      <div className="overflow-x-auto bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-md">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-gray-300">
            <tr>
              <th className="px-4 py-2.5 font-medium">Timestamp</th>
              <th className="px-4 py-2.5 font-medium">Action</th>
              <th className="px-4 py-2.5 font-medium">Entity</th>
              <th className="px-4 py-2.5 font-medium">Actor ID</th>
              <th className="px-4 py-2.5 font-medium">IP Address</th>
              <th className="px-4 py-2.5 font-medium">Correlation ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Loading audit logs...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No audit records found.</td></tr>
            ) : (
              logs.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-white/5">
                  <td className="px-4 py-2 font-mono text-gray-600 dark:text-gray-300">{row.createdAt}</td>
                  <td className="px-4 py-2">
                    <span className="inline-block rounded bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:text-blue-300">
                      {row.action}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-gray-700 dark:text-gray-200">{row.entityName || '-'}</td>
                  <td className="px-4 py-2 font-mono text-[11px] text-gray-500">{row.userId || 'system'}</td>
                  <td className="px-4 py-2 font-mono text-[11px] text-gray-500">{row.ipAddress || '-'}</td>
                  <td className="px-4 py-2 font-mono text-[11px] text-gray-500">{row.correlationId || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => { setPage(page - 1); fetchLogs(page - 1); }}
            className="rounded border border-gray-300 dark:border-white/15 px-3 py-1 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-gray-600 dark:text-gray-300">Page {page + 1} of {totalPages}</span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => { setPage(page + 1); fetchLogs(page + 1); }}
            className="rounded border border-gray-300 dark:border-white/15 px-3 py-1 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
