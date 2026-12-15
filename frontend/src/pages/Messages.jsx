import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiMessageCircle, FiSend } from 'react-icons/fi';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { messageApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatTime, timeAgo } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

const ACK_TIMEOUT_MS = 8000;

export default function Messages() {
  useDocumentTitle('Messages');
  const { user } = useAuth();
  const { socket, refreshUnread, setUnread, onlineIds } = useSocket();
  const { userId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [thread, setThread] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);
  const listRequest = useRef(0);
  const threadRequest = useRef(0);
  // Id of the partner whose thread is currently loaded (null while loading).
  const loadedThreadFor = useRef(null);
  // Messages that arrived over the socket while the REST thread was loading.
  const bufferedMessages = useRef([]);
  const sendingRef = useRef(false);

  const loadConversations = useCallback(() => {
    const reqId = ++listRequest.current;
    messageApi
      .conversations()
      .then(({ data }) => {
        if (reqId === listRequest.current) setConversations(data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (reqId === listRequest.current) setLoadingList(false);
      });
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    // Switching partners: clear typing state and any half-received buffer.
    setTyping(false);
    clearTimeout(typingTimer.current);
    bufferedMessages.current = [];
    loadedThreadFor.current = null;

    if (!userId) {
      setThread(null);
      setLoadingThread(false);
      return undefined;
    }

    const reqId = ++threadRequest.current;
    setThread(null);
    setLoadingThread(true);

    messageApi
      .thread(userId)
      .then(({ data }) => {
        if (reqId !== threadRequest.current) return;
        const base = data.data;
        const seen = new Set((base.messages || []).map((m) => String(m.id)));
        const merged = [...(base.messages || [])];
        for (const msg of bufferedMessages.current) {
          if (!seen.has(String(msg.id))) {
            seen.add(String(msg.id));
            merged.push(msg);
          }
        }
        bufferedMessages.current = [];
        loadedThreadFor.current = String(userId);
        setThread({ ...base, messages: merged });
        setUnread((n) => Math.max(0, n - 1));
        refreshUnread();
      })
      .catch((err) => {
        if (reqId !== threadRequest.current) return;
        toast.error(errorMessage(err));
        setThread(null);
      })
      .finally(() => {
        if (reqId === threadRequest.current) setLoadingThread(false);
      });

    return () => {
      // Invalidate in-flight loads when the partner changes or component unmounts.
      if (reqId === threadRequest.current) threadRequest.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [thread?.messages?.length]);

  useEffect(() => {
    if (!socket) return undefined;
    const onMessage = (msg) => {
      const partnerId = String(msg.senderId);
      const mine = String(msg.receiverId) === String(user.id);
      const belongs = userId && (String(msg.senderId) === String(userId) || (mine && partnerId === String(userId)));
      if (belongs) {
        if (loadedThreadFor.current === String(userId)) {
          setThread((t) =>
            t && !t.messages.some((m) => String(m.id) === String(msg.id))
              ? { ...t, messages: [...t.messages, msg] }
              : t
          );
        } else {
          // Thread still loading: hold it until the REST response arrives.
          bufferedMessages.current.push(msg);
        }
        if (String(msg.senderId) === String(userId)) {
          messageApi
            .markRead(userId)
            .then(() => refreshUnread())
            .catch(() => {});
        }
      }
      loadConversations();
    };
    const onRead = ({ by } = {}) => {
      if (userId && String(by) === String(userId)) {
        setThread((t) =>
          t ? { ...t, messages: t.messages.map((m) => ({ ...m, readStatus: true })) } : t
        );
      }
    };
    const onTyping = ({ userId: from, isTyping } = {}) => {
      if (userId && String(from) === String(userId)) setTyping(Boolean(isTyping));
    };
    // After a reconnect, catch up on messages/conversations missed while offline.
    const onResync = () => {
      loadConversations();
      if (userId) {
        const reqId = ++threadRequest.current;
        messageApi
          .thread(userId)
          .then(({ data }) => {
            if (reqId !== threadRequest.current || loadedThreadFor.current !== String(userId)) return;
            setThread((current) => {
              if (!current) return current;
              const seen = new Set(current.messages.map((m) => String(m.id)));
              const extra = (data.data.messages || []).filter((m) => !seen.has(String(m.id)));
              return extra.length ? { ...current, messages: [...current.messages, ...extra] } : current;
            });
          })
          .catch(() => {});
      }
    };

    socket.on('message:new', onMessage);
    socket.on('message:read', onRead);
    socket.on('typing', onTyping);
    window.addEventListener('chat:resync', onResync);
    return () => {
      socket.off('message:new', onMessage);
      socket.off('message:read', onRead);
      socket.off('typing', onTyping);
      window.removeEventListener('chat:resync', onResync);
    };
  }, [socket, userId, user, loadConversations, refreshUnread, setUnread]);

  const send = async () => {
    const body = text.trim();
    if (!body || !thread || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setText('');

    const partnerId = thread.partner.id;
    const optimistic = {
      id: `tmp-${Date.now()}`,
      senderId: user.id,
      receiverId: partnerId,
      message: body,
      readStatus: false,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setThread((t) => (t ? { ...t, messages: [...t.messages, optimistic] } : t));

    const replaceOptimistic = (serverMsg) => {
      setThread((t) => {
        if (!t) return t;
        const hasOptimistic = t.messages.some((m) => m.id === optimistic.id);
        if (hasOptimistic) {
          return {
            ...t,
            messages: t.messages.map((m) =>
              m.id === optimistic.id ? { ...serverMsg, pending: false } : m
            ),
          };
        }
        // A late ack can arrive after we already reconciled: append it once.
        if (t.messages.some((m) => String(m.id) === String(serverMsg.id))) return t;
        return { ...t, messages: [...t.messages, { ...serverMsg, pending: false }] };
      });
    };

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      sendingRef.current = false;
      setSending(false);
    };

    const finalise = (serverMsg) => {
      if (settled) return;
      replaceOptimistic(serverMsg);
      finish();
      loadConversations();
    };

    const fail = (message) => {
      if (settled) return;
      setThread((t) => (t ? { ...t, messages: t.messages.filter((m) => m.id !== optimistic.id) } : t));
      // Only restore the draft if the user has not started typing something else.
      setText((current) => (current ? current : body));
      toast.error(message || 'Message could not be sent.');
      finish();
    };

    const reconcile = () => {
      messageApi
        .thread(partnerId)
        .then(({ data }) => {
          if (settled) return;
          const serverMsgs = data.data.messages || [];
          const sentAt = new Date(optimistic.createdAt).getTime() - 5000;
          const match = serverMsgs.find(
            (m) =>
              String(m.senderId) === String(user.id) &&
              m.message === body &&
              new Date(m.createdAt).getTime() >= sentAt
          );
          if (match) finalise(match);
          else fail('Message delivery could not be confirmed. Please check your connection and try again.');
        })
        .catch(() => fail('Message delivery could not be confirmed. Please check your connection and try again.'));
    };

    if (socket?.connected) {
      let timedOut = false;
      const timeout = setTimeout(() => {
        if (settled) return;
        timedOut = true;
        // No ack arrived. Do not blindly re-send (could duplicate); ask the
        // server whether the message actually landed and reconcile.
        reconcile();
      }, ACK_TIMEOUT_MS);

      socket.emit('message:send', { receiverId: partnerId, message: body }, (res) => {
        clearTimeout(timeout);
        if (res?.success) {
          // Even if we timed out and failed earlier, a late success means the
          // message exists server-side: show it without duplicating.
          if (timedOut && settled) replaceOptimistic(res.data);
          else finalise(res.data);
        } else if (!settled) {
          fail(res?.message);
        }
      });
    } else {
      try {
        const { data } = await messageApi.send(partnerId, body);
        finalise(data.data);
      } catch (err) {
        fail(errorMessage(err));
      }
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const onTypingInput = (e) => {
    setText(e.target.value);
    if (socket && thread) {
      socket.emit('typing', { receiverId: thread.partner.id, isTyping: true });
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        socket.emit('typing', { receiverId: thread.partner.id, isTyping: false });
      }, 1200);
    }
  };

  const openConversation = (partnerId) => navigate(`/dashboard/messages/${partnerId}`);
  const activePartner = thread?.partner || conversations.find((c) => String(c.partner.id) === String(userId))?.partner;

  const ConversationList = (
    <div className={`card overflow-hidden ${userId ? 'hidden lg:block' : ''}`}>
      <div className="border-b border-navy-800/5 px-4 py-3.5">
        <h2 className="font-display text-sm font-bold text-navy-800">Conversations</h2>
      </div>
      {loadingList ? (
        <div className="p-3">
          <ListSkeleton rows={3} />
        </div>
      ) : conversations.length ? (
        <ul className="max-h-[60vh] divide-y divide-navy-800/5 overflow-y-auto">
          {conversations.map((c) => {
            const active = String(c.partner.id) === String(userId);
            return (
              <li key={c.conversationKey}>
                <button
                  type="button"
                  onClick={() => openConversation(c.partner.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                    active ? 'bg-brand-50' : 'hover:bg-mist'
                  }`}
                >
                  <Avatar
                    src={c.partner.profileImage}
                    name={c.partner.name}
                    size="sm"
                    online={onlineIds.has(String(c.partner.id))}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-navy-800">{c.partner.name}</span>
                      <span className="shrink-0 text-[10px] text-navy-400">{timeAgo(c.lastAt)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-navy-500">{c.lastMessage}</span>
                      {c.unread > 0 && (
                        <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                          {c.unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-4 py-8 text-center">
          <FiMessageCircle className="mx-auto h-6 w-6 text-navy-300" />
          <p className="mt-2 text-xs leading-relaxed text-navy-500">
            No conversations yet. Connect with a companion or get a request accepted to start chatting.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Messages</h1>
        <p className="mt-1 text-sm text-navy-500">Real-time chat with the people you are connected to.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        {ConversationList}

        <div className={`card flex min-h-[32rem] flex-col overflow-hidden ${userId ? '' : 'hidden lg:flex'}`}>
          {!userId ? (
            <div className="grid flex-1 place-items-center p-8">
              <EmptyState
                className="border-0 shadow-none"
                icon={FiMessageCircle}
                title="Select a conversation"
                description="Choose a chat on the left, or open a profile you are connected with."
              />
            </div>
          ) : loadingThread ? (
            <div className="p-5">
              <ListSkeleton rows={4} />
            </div>
          ) : !thread ? (
            <div className="grid flex-1 place-items-center p-8">
              <EmptyState
                className="border-0 shadow-none"
                icon={FiMessageCircle}
                title="Conversation unavailable"
                description="You can only message members you are connected with. Send a connection request from their profile."
                action={
                  <Link to="/explore" className="btn-primary btn-sm">
                    Explore companions
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-navy-800/5 px-4 py-3">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/messages')}
                  className="rounded-full p-2 text-navy-600 hover:bg-mist lg:hidden"
                  aria-label="Back to conversations"
                >
                  <FiArrowLeft className="h-5 w-5" />
                </button>
                <Avatar
                  src={activePartner?.profileImage}
                  name={activePartner?.name}
                  size="sm"
                  online={onlineIds.has(String(activePartner?.id))}
                />
                <div className="min-w-0 flex-1">
                  <Link to={`/profiles/${activePartner?.id}`} className="truncate text-sm font-bold text-navy-800 hover:text-brand-600">
                    {activePartner?.name}
                  </Link>
                  <p className="text-xs text-navy-500">
                    {typing ? (
                      <span className="text-brand-600">typing…</span>
                    ) : onlineIds.has(String(activePartner?.id)) ? (
                      <span className="text-emerald-600">Online</span>
                    ) : (
                      'Offline'
                    )}
                  </p>
                </div>
                <Link to={`/profiles/${activePartner?.id}`} className="btn-ghost btn-sm hidden sm:inline-flex">
                  View profile
                </Link>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto bg-mist/50 px-4 py-5" style={{ maxHeight: '58vh' }}>
                {thread.messages.length === 0 && (
                  <p className="py-10 text-center text-xs text-navy-400">
                    No messages yet — say hello and suggest a plan.
                  </p>
                )}
                {thread.messages.map((m) => {
                  const mine = String(m.senderId) === String(user.id);
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[70%] ${
                          mine
                            ? 'rounded-br-md bg-brand-gradient text-white'
                            : 'rounded-bl-md border border-navy-800/5 bg-white text-navy-700'
                        } ${m.pending ? 'opacity-70' : ''}`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.message}</p>
                        <span
                          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                            mine ? 'text-white/70' : 'text-navy-400'
                          }`}
                        >
                          {formatTime(new Date(m.createdAt).toTimeString().slice(0, 5))}
                          {mine && (m.readStatus ? <span className="text-[9px] font-semibold">Read</span> : <FiCheck className="h-3 w-3" />)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="border-t border-navy-800/5 p-3">
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={text}
                    onChange={onTypingInput}
                    onKeyDown={onKeyDown}
                    placeholder="Write a message…"
                    maxLength={2000}
                    className="input max-h-32 min-h-[2.75rem] flex-1 resize-none py-3"
                    aria-label="Message"
                  />
                  <button
                    type="button"
                    onClick={send}
                    disabled={!text.trim() || sending}
                    className="btn-primary grid h-11 w-11 shrink-0 place-items-center rounded-full p-0"
                    aria-label="Send message"
                  >
                    <FiSend className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 text-center text-[10px] text-navy-400">
                  Keep it respectful. Never share financial information.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
