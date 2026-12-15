import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiMessageCircle, FiUsers, FiX } from 'react-icons/fi';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { StatusBadge } from '../components/Badges.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { connectionApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { timeAgo } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function Connections() {
  useDocumentTitle('Connections');
  const { isCompanion } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState(isCompanion ? 'received' : 'sent');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const requestRef = useRef(0);

  const load = useCallback(() => {
    const req = ++requestRef.current;
    setLoading(true);
    setError('');
    Promise.allSettled([connectionApi.received(), connectionApi.sent()])
      .then(([r, s]) => {
        if (req !== requestRef.current) return;
        if (r.status === 'fulfilled') setReceived(r.value.data.data);
        if (s.status === 'fulfilled') setSent(s.value.data.data);
        if (r.status === 'rejected' || s.status === 'rejected') {
          setError('Some connection requests could not be loaded. Please retry.');
        }
      })
      .finally(() => {
        if (req === requestRef.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const respond = async (conn, action) => {
    setBusyId(conn.id);
    try {
      const { data } = action === 'accept' ? await connectionApi.accept(conn.id) : await connectionApi.decline(conn.id);
      toast.success(data.message);
      setReceived((list) => list.map((c) => (c.id === conn.id ? data.data : c)));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const list = tab === 'received' ? received : sent;
  const pendingReceived = received.filter((c) => c.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Connections</h1>
        <p className="mt-1 text-sm text-navy-500">
          A connection is a polite hello. Once accepted, you can chat before a meetup is planned.
        </p>
      </div>

      <div className="flex gap-2">
        {isCompanion && (
          <button
            type="button"
            onClick={() => setTab('received')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === 'received' ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-brand-50'
            }`}
          >
            Received {pendingReceived > 0 && `(${pendingReceived})`}
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('sent')}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
            tab === 'sent' ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-brand-50'
          }`}
        >
          Sent
        </button>
      </div>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : error ? (
        <EmptyState
          icon={FiUsers}
          title="Could not load connections"
          description={error}
          action={
            <button type="button" onClick={load} className="btn-primary btn-sm">
              Try again
            </button>
          }
        />
      ) : list.length ? (
        <div className="space-y-3">
          {list.map((conn) => {
            const partner = tab === 'received' ? conn.requester : conn.companion;
            return (
              <article key={conn.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Avatar src={partner?.profileImage} name={partner?.name} size="md" online={partner?.isOnline} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/profiles/${partner?.id}`} className="font-display text-base font-bold text-navy-800 hover:text-brand-600">
                      {partner?.name}
                    </Link>
                    <StatusBadge status={conn.status} />
                    <span className="text-xs text-navy-400">{timeAgo(conn.createdAt)}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-navy-500">
                    {conn.message || 'No message attached.'}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {tab === 'received' && conn.status === 'pending' && (
                    <>
                      <button type="button" onClick={() => respond(conn, 'accept')} disabled={busyId === conn.id} className="btn-primary btn-sm">
                        <FiCheck className="h-4 w-4" /> Accept
                      </button>
                      <button type="button" onClick={() => respond(conn, 'decline')} disabled={busyId === conn.id} className="btn-outline btn-sm">
                        <FiX className="h-4 w-4" /> Decline
                      </button>
                    </>
                  )}
                  {conn.status === 'accepted' && (
                    <Link to={`/dashboard/messages/${partner?.id}`} className="btn-outline btn-sm">
                      <FiMessageCircle className="h-4 w-4" /> Chat
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={FiUsers}
          title={tab === 'received' ? 'No connection requests' : 'No sent requests'}
          description={
            tab === 'received'
              ? 'When a member asks to connect with you, it will show up here for you to accept or decline.'
              : 'Open a companion profile and send a connection request to start a conversation.'
          }
          action={
            tab === 'sent' && (
              <Link to="/explore" className="btn-primary btn-sm">
                Explore companions
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
