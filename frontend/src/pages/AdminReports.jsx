import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertTriangle, FiCheck, FiFlag, FiSlash, FiX } from 'react-icons/fi';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { adminApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { timeAgo } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

const TABS = ['pending', 'reviewed', 'resolved', 'dismissed'];

export default function AdminReports() {
  useDocumentTitle('Reports');
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null); // { report, status }
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const requestRef = useRef(0);

  const load = (status = tab, pageNo = page) => {
    const req = ++requestRef.current;
    setLoading(true);
    adminApi
      .reports({ status, page: pageNo, limit: 20 })
      .then(({ data }) => {
        if (req !== requestRef.current) return;
        setReports(data.data);
        if (data.pagination) setPagination(data.pagination);
      })
      .catch((err) => {
        if (req === requestRef.current) toast.error(errorMessage(err));
      })
      .finally(() => {
        if (req === requestRef.current) setLoading(false);
      });
  };

  useEffect(() => {
    load(tab, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  /** Keep an updated report in the list only while it still matches the tab. */
  const applyUpdated = (id, updated) => {
    setReports((list) => {
      if (tab && updated.status !== tab) return list.filter((r) => r.id !== id);
      return list.map((r) => (r.id === id ? { ...r, ...updated } : r));
    });
  };

  const submitDecision = async () => {
    if (!dialog) return;
    setBusy(true);
    try {
      const { data } = await adminApi.updateReport(dialog.report.id, { status: dialog.status, resolutionNote: note });
      toast.success(`Report marked as ${dialog.status}.`);
      applyUpdated(dialog.report.id, data.data || { status: dialog.status, resolutionNote: note });
      setDialog(null);
      setNote('');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const suspendReported = async (report) => {
    if (!report.reportedUser) return;
    if (!window.confirm(`Suspend ${report.reportedUser.name}? They will lose access immediately.`)) return;
    try {
      await adminApi.updateUser(report.reportedUser.id, { isActive: false });
      toast.success(`${report.reportedUser.name} suspended.`);
      await adminApi.updateReport(report.id, { status: 'resolved', resolutionNote: 'Account suspended.' });
      applyUpdated(report.id, { status: 'resolved', resolutionNote: 'Account suspended.' });
      setReports((list) => list.map((r) => (r.id === report.id ? { ...r, reportedUser: { ...r.reportedUser, isActive: false } } : r)));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Reports</h1>
        <p className="mt-1 text-sm text-navy-500">
          Every report is confidential. Sexual solicitation, harassment and underage accounts are removed.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition ${
              tab === t ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-brand-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : reports.length ? (
        <div className="space-y-3">
          {reports.map((r) => (
            <article key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-2 font-display text-sm font-bold text-navy-800">
                    <FiAlertTriangle className="h-4 w-4 text-amber-500" /> {r.reason}
                  </p>
                  <p className="mt-1 text-xs text-navy-500">
                    Reported by <span className="font-semibold text-navy-700">{r.reporter?.name || 'Unknown'}</span> ·{' '}
                    {timeAgo(r.createdAt)}
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-amber-700">
                  {r.status}
                </span>
              </div>

              {r.description && (
                <p className="mt-3 rounded-2xl bg-mist px-4 py-3 text-sm leading-relaxed text-navy-600">
                  {r.description}
                </p>
              )}

              {r.resolutionNote && (
                <p className="mt-2 text-xs text-navy-500">Resolution: {r.resolutionNote}</p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy-800/5 pt-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">Reported account</p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-navy-800">
                    {r.reportedUser?.name || 'Deleted account'}
                    {r.reportedUser && (
                      <span className="ml-2 rounded-full bg-mist px-2 py-0.5 text-[10px] font-medium capitalize text-navy-500">
                        {r.reportedUser.role}
                      </span>
                    )}
                  </p>
                  {r.reportedUser && (
                    <p className="truncate text-xs text-navy-500">
                      {r.reportedUser.email} · {r.reportedUser.isActive ? 'active' : 'suspended'}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {r.reportedUser && (
                    <Link to={`/profiles/${r.reportedUser.id}`} className="btn-ghost btn-sm">
                      View profile
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => suspendReported(r)}
                    disabled={!r.reportedUser?.isActive}
                    className="btn-outline btn-sm text-rose-600"
                  >
                    <FiSlash className="h-3.5 w-3.5" /> Suspend
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDialog({ report: r, status: 'resolved' });
                      setNote('');
                    }}
                    className="btn-primary btn-sm"
                  >
                    <FiCheck className="h-3.5 w-3.5" /> Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDialog({ report: r, status: 'dismissed' });
                      setNote('');
                    }}
                    className="btn-outline btn-sm"
                  >
                    <FiX className="h-3.5 w-3.5" /> Dismiss
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FiFlag}
          title={`No ${tab} reports`}
          description={
            tab === 'pending'
              ? 'The community looks healthy right now. New reports will appear here.'
              : 'Reports you have handled will be listed in this tab.'
          }
        />
      )}

      {!loading && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}

      <Modal
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={dialog?.status === 'resolved' ? 'Resolve report' : 'Dismiss report'}
        description={dialog?.report?.reason}
      >
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="resolution">
              Resolution note
            </label>
            <textarea
              id="resolution"
              rows={4}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Summarise the action taken. This is stored for moderation records."
              className="input resize-y"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDialog(null)} className="btn-outline">
              Cancel
            </button>
            <button type="button" onClick={submitDecision} disabled={busy} className="btn-primary">
              {busy ? 'Saving…' : dialog?.status === 'resolved' ? 'Resolve report' : 'Dismiss report'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
