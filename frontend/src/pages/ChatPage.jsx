import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';

export default function ChatPage() {
    const { user, logout } = useAuth();
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [unreadCounts, setUnreadCounts] = useState({});   // { userId: count }

    const wsRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);
    const selectedUserRef = useRef(null);   // always up-to-date inside WS callback

    // Keep ref in sync with state so the WS handler sees current value
    useEffect(() => {
        selectedUserRef.current = selectedUser;
    }, [selectedUser]);

    // ── Update browser tab title with total unread count ──
    useEffect(() => {
        const total = Object.values(unreadCounts).reduce((a, b) => a + b, 0);
        document.title = total > 0 ? `ChatWave (${total})` : 'ChatWave';
    }, [unreadCounts]);

    // ── Data fetchers ─────────────────────────────────────
    const fetchUsers = useCallback(async () => {
        try {
            const res = await api.get('/users/');
            setUsers(res.data);
        } catch (e) {
            console.error('Failed to fetch users', e);
        }
    }, []);

    const fetchOnline = useCallback(async () => {
        try {
            const res = await api.get('/online-users');
            setOnlineUsers(res.data.online_user_ids);
        } catch { }
    }, []);

    const fetchMessages = useCallback(async (friendId) => {
        try {
            const res = await api.get(`/messages/conversation/${friendId}`);
            setMessages(res.data);
        } catch (e) {
            console.error('Failed to fetch messages', e);
        }
    }, []);

    const fetchUnreadCounts = useCallback(async () => {
        try {
            const res = await api.get('/messages/unread-counts');
            // Convert keys from strings to numbers
            const parsed = {};
            for (const [k, v] of Object.entries(res.data.counts || {})) {
                parsed[Number(k)] = v;
            }
            setUnreadCounts(parsed);
        } catch (e) {
            console.error('Failed to fetch unread counts', e);
        }
    }, []);

    // ── Mark conversation as read ────────────────────────
    const markAsRead = useCallback(async (senderId) => {
        try {
            await api.post(`/messages/read/${senderId}`);
            setUnreadCounts((prev) => {
                const next = { ...prev };
                delete next[senderId];
                return next;
            });
        } catch (e) {
            console.error('Failed to mark as read', e);
        }
    }, []);

    // ── WebSocket ────────────────────────────────────────
    const connectWS = useCallback(() => {
        const token = localStorage.getItem('token');
        if (!token || !user) return;

        const ws = new WebSocket(`ws://localhost:8000/ws/${user.id}?token=${token}`);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log('[WS] Connected');
            fetchOnline();
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'new_message') {
                    const activeFriend = selectedUserRef.current;

                    // Append message to the conversation if it's currently open
                    const isActiveConversation =
                        activeFriend &&
                        (data.sender_id === activeFriend.id || data.receiver_id === activeFriend.id);

                    if (isActiveConversation) {
                        setMessages((prev) => {
                            if (prev.some((m) => m.msg_id === data.msg_id)) return prev;
                            return [...prev, data];
                        });
                        // If WE are the receiver and this conversation is open → mark read immediately
                        if (data.sender_id === activeFriend.id) {
                            markAsRead(activeFriend.id);
                        }
                    } else if (data.sender_id !== user.id) {
                        // Message is from someone else, not in view → increment unread badge
                        setUnreadCounts((prev) => ({
                            ...prev,
                            [data.sender_id]: (prev[data.sender_id] || 0) + 1,
                        }));
                    }

                    fetchOnline();
                }
            } catch { }
        };

        ws.onclose = () => {
            console.log('[WS] Disconnected, reconnecting in 3s...');
            reconnectTimeoutRef.current = setTimeout(connectWS, 3000);
        };

        ws.onerror = (e) => console.error('[WS] Error', e);
    }, [user, fetchOnline, markAsRead]);

    // ── Mount ────────────────────────────────────────────
    useEffect(() => {
        fetchUsers();
        fetchOnline();
        fetchUnreadCounts();
        connectWS();
        const onlineInterval = setInterval(fetchOnline, 10000);
        return () => {
            clearInterval(onlineInterval);
            clearTimeout(reconnectTimeoutRef.current);
            wsRef.current?.close();
        };
    }, [fetchUsers, fetchOnline, fetchUnreadCounts, connectWS]);

    // ── Select a user to chat with ───────────────────────
    const handleSelectUser = useCallback((u) => {
        setSelectedUser(u);
        fetchMessages(u.id);
        // Mark their messages as read when opening the conversation
        if (unreadCounts[u.id] > 0) {
            markAsRead(u.id);
        }
    }, [fetchMessages, markAsRead, unreadCounts]);

    // ── Send message ────────────────────────────────────
    const handleSendMessage = useCallback(async (content) => {
        if (!selectedUser || !content.trim()) return;
        const ws = wsRef.current;

        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ receiver_id: selectedUser.id, content }));
        } else {
            // REST fallback
            try {
                const res = await api.post('/messages/send', {
                    receiver_id: selectedUser.id,
                    content
                });
                setMessages((prev) => [...prev, res.data]);
            } catch (e) {
                console.error('Send failed', e);
            }
        }
    }, [selectedUser]);

    return (
        <div className="chat-layout">
            <Sidebar
                currentUser={user}
                users={users}
                selectedUser={selectedUser}
                onSelectUser={handleSelectUser}
                onlineUsers={onlineUsers}
                onLogout={logout}
                unreadCounts={unreadCounts}
            />
            <ChatWindow
                currentUser={user}
                selectedUser={selectedUser}
                messages={messages}
                onSend={handleSendMessage}
                onlineUsers={onlineUsers}
            />
        </div>
    );
}
