import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
    const { login, signup } = useAuth();
    const [mode, setMode] = useState('login'); // 'login' | 'signup'
    const [form, setForm] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (mode === 'login') {
                await login(form.email, form.password);
            } else {
                if (!form.username.trim()) { setError('Username is required'); setLoading(false); return; }
                await signup(form.username, form.email, form.password);
            }
        } catch (err) {
            setError(err.response?.data?.detail || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            {/* ── Animated background blobs ── */}
            <div className="blob blob-1" />
            <div className="blob blob-2" />
            <div className="blob blob-3" />

            <div className="auth-card">
                {/* Header */}
                <div className="auth-logo">
                    <div className="auth-logo-icon">💬</div>
                    <h1 className="auth-title">ChatWave</h1>
                    <p className="auth-subtitle">Connect. Converse. Collaborate.</p>
                </div>

                {/* Tabs */}
                <div className="auth-tabs" role="tablist">
                    <button
                        role="tab"
                        className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                        onClick={() => { setMode('login'); setError(''); }}
                    >
                        Sign In
                    </button>
                    <button
                        role="tab"
                        className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
                        onClick={() => { setMode('signup'); setError(''); }}
                    >
                        Sign Up
                    </button>
                    <div className={`auth-tab-indicator ${mode === 'signup' ? 'right' : 'left'}`} />
                </div>

                {/* Form */}
                <form className="auth-form" onSubmit={handleSubmit} autoComplete="off">
                    {mode === 'signup' && (
                        <div className="form-group">
                            <label htmlFor="username">Username</label>
                            <input
                                id="username"
                                name="username"
                                type="text"
                                placeholder="Your display name"
                                value={form.username}
                                onChange={handleChange}
                                required={mode === 'signup'}
                                autoFocus={mode === 'signup'}
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={handleChange}
                            required
                            autoFocus={mode === 'login'}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            value={form.password}
                            onChange={handleChange}
                            required
                            minLength={6}
                        />
                    </div>

                    {error && <div className="auth-error" role="alert">{error}</div>}

                    <button
                        id="auth-submit-btn"
                        type="submit"
                        className="btn-primary"
                        disabled={loading}
                    >
                        {loading ? <span className="spinner" /> : mode === 'login' ? 'Sign In →' : 'Create Account →'}
                    </button>
                </form>

                <p className="auth-footer">
                    {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
                    <button
                        className="link-btn"
                        onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}
                    >
                        {mode === 'login' ? 'Sign up' : 'Sign in'}
                    </button>
                </p>
            </div>
        </div>
    );
}
