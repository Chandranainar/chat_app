import { useState, useEffect, useRef } from 'react';
import { format, isToday, isYesterday, parseISO } from 'date-fns';

function getAvatarColor(str = '') {
    const colors = [
        '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
        '#10b981', '#3b82f6', '#ef4444', '#14b8a6',
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

function Avatar({ username = '', size = 36 }) {
    const initial = username.charAt(0).toUpperCase();
    const color = getAvatarColor(username);
    return (
        <div
            className="avatar"
            style={{ width: size, height: size, background: color, fontSize: size * 0.45 }}
        >
            {initial}
        </div>
    );
}

function formatMsgTime(timestamp) {
    try {
        const d = typeof timestamp === 'string' ? parseISO(timestamp) : new Date(timestamp);
        return format(d, 'HH:mm');
    } catch {
        return '';
    }
}

function formatDateDivider(timestamp) {
    try {
        const d = typeof timestamp === 'string' ? parseISO(timestamp) : new Date(timestamp);
        if (isToday(d)) return 'Today';
        if (isYesterday(d)) return 'Yesterday';
        return format(d, 'MMMM d, yyyy');
    } catch {
        return '';
    }
}

function groupMessagesByDate(messages) {
    const groups = [];
    let lastDate = null;
    for (const msg of messages) {
        const d = typeof msg.timestamp === 'string' ? parseISO(msg.timestamp) : new Date(msg.timestamp);
        const dateKey = format(d, 'yyyy-MM-dd');
        if (dateKey !== lastDate) {
            groups.push({ type: 'divider', label: formatDateDivider(msg.timestamp), key: `div-${dateKey}` });
            lastDate = dateKey;
        }
        groups.push({ type: 'message', data: msg });
    }
    return groups;
}

export default function ChatWindow({ currentUser, selectedUser, messages, onSend, onlineUsers }) {
    const [text, setText] = useState('');
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        const content = text.trim();
        if (!content) return;
        onSend(content);
        setText('');
        textareaRef.current?.focus();
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const isOnline = selectedUser && onlineUsers.includes(selectedUser.id);
    const grouped = groupMessagesByDate(messages);

    if (!selectedUser) {
        return (
            <main className="chat-window chat-window--empty">
                <div className="chat-empty-state">
                    <div className="chat-empty-icon">💬</div>
                    <h2>Welcome to ChatWave</h2>
                    <p>Select a person from the sidebar to start chatting</p>
                    <div className="chat-empty-dots">
                        <span /><span /><span />
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="chat-window">
            {/* ─── Header ─── */}
            <header className="chat-header">
                <div className="chat-header-left">
                    <div className="chat-header-avatar-wrap">
                        <Avatar username={selectedUser.username} size={42} />
                        <span className={`dot ${isOnline ? 'dot-online' : 'dot-offline'}`} />
                    </div>
                    <div className="chat-header-info">
                        <span className="chat-header-name">{selectedUser.username}</span>
                        <span className={`chat-header-status ${isOnline ? 'online' : 'offline'}`}>
                            {isOnline ? '● Active now' : '○ Offline'}
                        </span>
                    </div>
                </div>
                <div className="chat-header-actions">
                    <div className="chat-header-tag">
                        ID #{selectedUser.id}
                    </div>
                </div>
            </header>

            {/* ─── Messages ─── */}
            <section className="chat-messages" aria-label="Chat messages" role="log">
                {messages.length === 0 && (
                    <div className="chat-start-hint">
                        <span>👋</span>
                        <p>Say hi to <strong>{selectedUser.username}</strong>!</p>
                    </div>
                )}
                {grouped.map((item, idx) => {
                    if (item.type === 'divider') {
                        return (
                            <div key={item.key} className="msg-date-divider" role="separator">
                                <span>{item.label}</span>
                            </div>
                        );
                    }
                    const msg = item.data;
                    const isMine = msg.sender_id === currentUser.id;
                    return (
                        <div
                            key={msg.msg_id ?? `msg-${idx}`}
                            className={`msg-row ${isMine ? 'msg-row--mine' : 'msg-row--theirs'}`}
                        >
                            {!isMine && (
                                <Avatar username={selectedUser.username} size={30} />
                            )}
                            <div className={`msg-bubble ${isMine ? 'msg-bubble--mine' : 'msg-bubble--theirs'}`}>
                                <span className="msg-text">{msg.content}</span>
                                <span className="msg-time">{formatMsgTime(msg.timestamp)}</span>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </section>

            {/* ─── Input ─── */}
            <footer className="chat-input-bar">
                <textarea
                    id="message-input"
                    ref={textareaRef}
                    className="chat-input"
                    placeholder={`Message ${selectedUser.username}…`}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    aria-label="Type a message"
                />
                <button
                    id="send-btn"
                    className="send-btn"
                    onClick={handleSend}
                    disabled={!text.trim()}
                    aria-label="Send message"
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                </button>
            </footer>
        </main>
    );
}
