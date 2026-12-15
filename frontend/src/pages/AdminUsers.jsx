import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiCheck, FiSearch, FiShield, FiSlash, FiUserCheck, FiUsers, FiX } from 'react-icons/fi';
import Avatar from '../components/Avatar.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { adminApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function AdminUsers() {
  useDocumentTitle('Manage users');
  const [params, setParams] = useSearchParams();
  const toast = useToast();

  const [filters, setFilters] = useState({
    q: params.get('q') || '',
    role: params.get('role') || '',
    status: params.get('status') || '',
    verified: params.get('verified') || '',
    page: Number(params.get('page') || 1),
  });
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const requestRef = useRef(0);

  useEffect(() => {
    const req = ++requestRef.current;
    setLoading(true);
    adminApi
      .users({
        q: filters.q || undefined,
        role: filters.role || undefined,
        status: filters.status || undefined,
        verified: filters.verified || undefined,
        page: filters.page,
        limit: 12,
      })
      .then(({ data }) => {
        if (req !== requestRef.current) return;
        setUsers(data.data);
        setPagination(data.pagination);
      })
      .catch((err) => {
        if (req === requestRef.current) toast.error(errorMessage(err));
      })
      .finally(() => {
        if (req === requestRef.current) setLoading(false);
      });

    const next = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && !(k === 'page' && v === 1)) next.set(k, String(v));
    });
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const update = async (user, payload, successMessage) => {
    setBusyId(user.id);
    try {
      const { data } = await adminApi.updateUser(user.id, payload);
      setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, ...data.data } : u)));
      toast.success(successMessage);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const suspend = (user) => {
    if (!window.confirm(`${user.isActive ? 'Suspend' : 'Reactivate'} ${user.name}?`)) return;
    update(user, { isActive: !user.isActive }, user.isActive ? 'Account suspended.' : 'Account reactivated.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Users</h1>
        <p className="mt-1 text-sm text-navy-500">
          {pagination.total} accounts · review verification, suspend abuse and keep the community safe.
        </p>
      </div>

      <div className="card grid gap-3 p-4 lg:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <input
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))}
            placeholder="Search name, email or city…"
            className="input pl-11"
            aria-label="Search users"
          />
        </div>
        <select
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))}
          className="input w-auto cursor-pointer"
          aria-label="Filter role"
        >
          <option value="">All roles</option>
          <option value="user">Members</option>
          <option value="companion">Companions</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className="input w-auto cursor-pointer"
          aria-label="Filter status"
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          value={filters.verified}
          onChange={(e) => setFilters((f) => ({ ...f, verified: e.target.value, page: 1 }))}
          className="input w-auto cursor-pointer"
          aria-label="Filter verification"
        >
          <option value="">Any verification</option>
          <option value="true">Verified</option>
          <option value="false">Not verified</option>
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : users.length ? (
        <>
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[1.5fr_0.7fr_0.9fr_0.8fr_auto] gap-4 border-b border-navy-800/5 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-navy-400 lg:grid">
              <span>Account</span>
              <span>Role</span>
              <span>Verification</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className="divide-y divide-navy-800/5">
              {users.map((u) => (
                <li key={u.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[1.5fr_0.7fr_0.9fr_0.8fr_auto] lg:items-center lg:gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={u.profileImage} name={u.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-800">{u.name}</p>
                      <p className="truncate text-xs text-navy-500">{u.email}</p>
                      <p className="mt-0.5 truncate text-[11px] text-navy-400">
                        {u.location?.city || 'No city'} · joined {formatDate(u.createdAt, { weekday: undefined })}
                      </p>
                    </div>
                  </div>

                  <div>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${u.role === 'companion' ? 'bg-brand-50 text-brand-600' : 'bg-mist text-navy-600'}`}>
                      {u.role === 'companion' ? 'Companion' : 'Member'}
                    </span>
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                        u.verificationStatus === 'verified'
                          ? 'bg-emerald-50 text-emerald-700'
                          : u.verificationStatus === 'pending'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-mist text-navy-500'
                      }`}
                    >
                      {u.verificationStatus}
                    </span>
                  </div>

                  <div>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-start gap-1.5 lg:justify-end">
                    {u.role === 'companion' && u.verificationStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => update(u, { verificationStatus: 'verified' }, `${u.name} verified.`)}
                        disabled={busyId === u.id}
                        className="btn-primary btn-sm"
                      >
                        <FiUserCheck className="h-3.5 w-3.5" /> Verify
                      </button>
                    )}
                    {u.role === 'companion' && u.verificationStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => update(u, { verificationStatus: 'rejected' }, 'Verification rejected.')}
                        disabled={busyId === u.id}
                        className="btn-outline btn-sm"
                        title="Reject verification"
                      >
                        <FiX className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {u.emailVerified ? (
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-600" title="Email verified">
                        <FiCheck className="h-4 w-4" />
                      </span>
                    ) : (
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-50 text-amber-600" title="Email not verified">
                        <FiShield className="h-4 w-4" />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => suspend(u)}
                      disabled={busyId === u.id}
                      className={`btn-sm ${u.isActive ? 'btn-outline text-rose-600' : 'btn-primary'}`}
                    >
                      <FiSlash className="h-3.5 w-3.5" /> {u.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            onChange={(page) => setFilters((f) => ({ ...f, page }))}
          />
        </>
      ) : (
        <EmptyState
          icon={FiUsers}
          title="No users match those filters"
          description="Try clearing the search or choosing a different role."
          action={
            <button
              type="button"
              onClick={() => setFilters({ q: '', role: '', status: '', verified: '', page: 1 })}
              className="btn-primary btn-sm"
            >
              Reset filters
            </button>
          }
        />
      )}
    </div>
  );
}
