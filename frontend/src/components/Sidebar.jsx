import { useState } from 'react';

// Generate a consistent avatar color from a string
function getAvatarColor(str = '') {
    const colors = [
        '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
        '#10b981', '#3b82f6', '#ef4444', '#14b8a6',
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

function Avatar({ username = '', size = 40 }) {
    const initial = username.charAt(0).toUpperCase();
    const color = getAvatarColor(username);
    return (
        <div
            className="avatar"
            style={{ width: size, height: size, background: color, fontSize: size * 0.45 }}
            aria-label={username}
        >
            {initial}
        </div>
    );
}

export default function Sidebar({ currentUser, users, selectedUser, onSelectUser, onlineUsers, onLogout, unreadCounts = {} }) {
    const [search, setSearch] = useState('');

    const filtered = users.filter((u) =>
        u.username.toLowerCase().includes(search.toLowerCase()) ||
        u.user_email.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <aside className="sidebar">
            {/* ─── Header ─── */}
            <div className="sidebar-header">
                <div className="sidebar-brand">
                    <span className="sidebar-brand-icon">💬</span>
                    <span className="sidebar-brand-name">ChatWave</span>
                </div>
                <button
                    id="logout-btn"
                    className="logout-btn"
                    onClick={onLogout}
                    title="Sign out"
                >
                    ⎋
                </button>
            </div>

            {/* ─── Current User ─── */}
            <div className="sidebar-profile">
                <Avatar username={currentUser?.username} size={44} />
                <div className="sidebar-profile-info">
                    <span className="sidebar-profile-name">{currentUser?.username}</span>
                    <span className="sidebar-profile-status">
                        <span className="dot dot-online" /> Online
                    </span>
                </div>
            </div>

            {/* ─── Search ─── */}
            <div className="sidebar-search-wrap">
                <span className="sidebar-search-icon">🔍</span>
                <input
                    id="user-search"
                    className="sidebar-search"
                    type="text"
                    placeholder="Search people..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* ─── Users List ─── */}
            <div className="sidebar-section-label">
                People · {users.length}
            </div>
            <ul className="sidebar-users" role="listbox" aria-label="Users">
                {filtered.length === 0 && (
                    <li className="sidebar-empty">No users found</li>
                )}
                {filtered.map((u) => {
                    const isOnline = onlineUsers.includes(u.id);
                    const isSelected = selectedUser?.id === u.id;
                    return (
                        <li
                            key={u.id}
                            id={`user-item-${u.id}`}
                            className={`sidebar-user-item ${isSelected ? 'selected' : ''} ${unreadCounts[u.id] > 0 ? 'has-unread' : ''}`}
                            onClick={() => onSelectUser(u)}
                            role="option"
                            aria-selected={isSelected}
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && onSelectUser(u)}
                        >
                            <div className="sidebar-avatar-wrap">
                                <Avatar username={u.username} size={42} />
                                <span className={`dot ${isOnline ? 'dot-online' : 'dot-offline'}`} />
                                {unreadCounts[u.id] > 0 && (
                                    <span className="unread-badge" aria-label={`${unreadCounts[u.id]} unread messages`}>
                                        {unreadCounts[u.id] > 99 ? '99+' : unreadCounts[u.id]}
                                    </span>
                                )}
                            </div>
                            <div className="sidebar-user-info">
                                <span className="sidebar-user-name">{u.username}</span>
                                <span className="sidebar-user-email">{u.user_email}</span>
                            </div>
                            {isOnline && !unreadCounts[u.id] && <span className="online-badge">Online</span>}
                        </li>
                    );
                })}
            </ul>
        </aside>
    );
}
