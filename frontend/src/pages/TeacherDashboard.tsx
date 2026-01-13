import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
    Plus, Copy, Users, Clock, CheckCircle,
    LogOut, Wifi, WifiOff, UserCheck, X, BarChart3
} from 'lucide-react';

interface Session {
    id: string;
    code: string;
    title: string;
    isActive: boolean;
    createdAt: string;
    _count?: { handRaises: number };
}

interface SessionStats {
    totalDoubts: number;
    resolvedDoubts: number;
    activeInQueue: number;
    avgWaitTimeSeconds: number;
    maxWaitTimeSeconds: number;
}

export default function TeacherDashboard() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { isConnected, queue, joinSession, resolveHand, callStudent } = useSocket();

    const [sessions, setSessions] = useState<Session[]>([]);
    const [activeSession, setActiveSession] = useState<Session | null>(null);
    const [stats, setStats] = useState<SessionStats | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newSessionTitle, setNewSessionTitle] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [codeCopied, setCodeCopied] = useState(false);

    // Fetch teacher's sessions on mount
    useEffect(() => {
        fetchSessions();
    }, []);

    // Join socket room when active session changes
    useEffect(() => {
        if (activeSession) {
            joinSession(activeSession.id);
            fetchStats(activeSession.id);
        }
    }, [activeSession?.id]);

    // Refresh stats periodically
    useEffect(() => {
        if (!activeSession) return;
        const interval = setInterval(() => fetchStats(activeSession.id), 5000);
        return () => clearInterval(interval);
    }, [activeSession?.id]);

    const fetchSessions = async () => {
        try {
            const res = await fetch('/api/sessions/my-sessions', {
                headers: {
                    'x-user-id': user!.id,
                    'x-user-name': user!.name,
                    'x-user-role': user!.role,
                },
            });
            const data = await res.json();
            setSessions(data.sessions || []);

            // Auto-select first active session
            const active = data.sessions?.find((s: Session) => s.isActive);
            if (active) setActiveSession(active);
        } catch (error) {
            console.error('Failed to fetch sessions:', error);
        }
    };

    const fetchStats = async (sessionId: string) => {
        try {
            const res = await fetch(`/api/sessions/${sessionId}/stats`, {
                headers: {
                    'x-user-id': user!.id,
                    'x-user-name': user!.name,
                    'x-user-role': user!.role,
                },
            });
            const data = await res.json();
            setStats(data.stats);
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    };

    const createSession = async () => {
        if (!newSessionTitle.trim()) return;
        setIsLoading(true);

        try {
            const res = await fetch('/api/sessions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': user!.id,
                    'x-user-name': user!.name,
                    'x-user-role': user!.role,
                },
                body: JSON.stringify({ title: newSessionTitle }),
            });
            const data = await res.json();

            setSessions([data.session, ...sessions]);
            setActiveSession(data.session);
            setShowCreateModal(false);
            setNewSessionTitle('');
        } catch (error) {
            console.error('Failed to create session:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const copyCode = () => {
        if (activeSession) {
            navigator.clipboard.writeText(activeSession.code);
            setCodeCopied(true);
            setTimeout(() => setCodeCopied(false), 2000);
        }
    };

    const handleResolve = (handRaiseId: string) => {
        if (activeSession) {
            resolveHand(handRaiseId, activeSession.id);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <div className="page">
            <div className="container">
                {/* Header */}
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 style={{ marginBottom: 'var(--space-1)' }}>Teacher Dashboard</h1>
                        <p className="text-secondary">Welcome back, {user?.name}!</p>
                    </div>
                    <div className="flex gap-3 items-center">
                        <span className={`badge ${isConnected ? 'badge-success' : 'badge-danger'}`}>
                            {isConnected ? <><Wifi size={12} /> Live</> : <><WifiOff size={12} /> Offline</>}
                        </span>
                        <button className="btn btn-secondary" onClick={handleLogout}>
                            <LogOut size={18} /> Logout
                        </button>
                    </div>
                </header>

                {/* Main Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 'var(--space-6)' }}>
                    {/* Sidebar - Sessions List */}
                    <div className="card">
                        <div className="flex justify-between items-center mb-4">
                            <h3>My Sessions</h3>
                            <button className="btn btn-primary btn-icon" onClick={() => setShowCreateModal(true)}>
                                <Plus size={20} />
                            </button>
                        </div>

                        <div className="flex flex-col gap-2">
                            {sessions.length === 0 ? (
                                <p className="text-muted text-center" style={{ padding: 'var(--space-4)' }}>
                                    No sessions yet. Create one!
                                </p>
                            ) : (
                                sessions.map((session) => (
                                    <div
                                        key={session.id}
                                        onClick={() => setActiveSession(session)}
                                        className="queue-item"
                                        style={{
                                            cursor: 'pointer',
                                            borderColor: activeSession?.id === session.id ? 'var(--primary)' : 'var(--border-color)',
                                            background: activeSession?.id === session.id ? 'var(--primary-glow)' : 'var(--bg-secondary)',
                                        }}
                                    >
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 500 }}>{session.title}</div>
                                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                Code: {session.code}
                                            </div>
                                        </div>
                                        <span className={`badge ${session.isActive ? 'badge-success' : 'badge-danger'}`}>
                                            {session.isActive ? 'Active' : 'Ended'}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Main Content */}
                    <div>
                        {activeSession ? (
                            <>
                                {/* Session Info Card */}
                                <div className="card mb-6">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <h2>{activeSession.title}</h2>
                                            <p className="text-secondary">Share this code with your students</p>
                                        </div>
                                        <div
                                            onClick={copyCode}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-3)',
                                                padding: 'var(--space-3) var(--space-5)',
                                                background: 'var(--bg-secondary)',
                                                borderRadius: 'var(--radius-lg)',
                                                cursor: 'pointer',
                                                border: '2px dashed var(--border-color)',
                                            }}
                                        >
                                            <span style={{
                                                fontSize: '2rem',
                                                fontWeight: 700,
                                                letterSpacing: '0.2em',
                                                fontFamily: 'monospace',
                                            }}>
                                                {activeSession.code}
                                            </span>
                                            {codeCopied ? <CheckCircle size={24} color="var(--secondary)" /> : <Copy size={24} />}
                                        </div>
                                    </div>
                                </div>

                                {/* Stats Grid */}
                                {stats && (
                                    <div className="stats-grid mb-6">
                                        <div className="stat-card">
                                            <div className="stat-value">{stats.activeInQueue}</div>
                                            <div className="stat-label">In Queue</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{stats.totalDoubts}</div>
                                            <div className="stat-label">Total Hands</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{stats.resolvedDoubts}</div>
                                            <div className="stat-label">Resolved</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{stats.avgWaitTimeSeconds}s</div>
                                            <div className="stat-label">Avg Wait</div>
                                        </div>
                                    </div>
                                )}

                                {/* Queue Display */}
                                <div className="card">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3>
                                            <Users size={20} style={{ verticalAlign: 'middle', marginRight: 'var(--space-2)' }} />
                                            Raised Hands Queue
                                        </h3>
                                        <span className="badge badge-primary">{queue.length} waiting</span>
                                    </div>

                                    {queue.length === 0 ? (
                                        <div className="text-center" style={{ padding: 'var(--space-8)' }}>
                                            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>🎉</div>
                                            <h4 className="text-secondary">No hands raised</h4>
                                            <p className="text-muted">Students with questions will appear here</p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-3">
                                            {queue.map((item, index) => (
                                                <div
                                                    key={item.id}
                                                    className="queue-item animate-slide-up"
                                                    style={{ animationDelay: `${index * 50}ms` }}
                                                >
                                                    <div className={`queue-position ${index === 0 ? 'first' : ''}`}>
                                                        {item.queuePosition}
                                                    </div>
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontWeight: 500 }}>{item.student.name}</div>
                                                        {item.question && (
                                                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>
                                                                "{item.question}"
                                                            </div>
                                                        )}
                                                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                            <Clock size={12} style={{ verticalAlign: 'middle' }} /> {' '}
                                                            {new Date(item.raisedAt).toLocaleTimeString()}
                                                        </div>
                                                    </div>
                                                    <button
                                                        className="btn btn-success"
                                                        onClick={() => handleResolve(item.id)}
                                                    >
                                                        <UserCheck size={18} /> Resolve
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="card text-center" style={{ padding: 'var(--space-12)' }}>
                                <BarChart3 size={64} style={{ margin: '0 auto var(--space-4)', opacity: 0.3 }} />
                                <h3 className="text-secondary mb-2">No Session Selected</h3>
                                <p className="text-muted mb-6">Create or select a session to get started</p>
                                <button className="btn btn-primary btn-lg" onClick={() => setShowCreateModal(true)}>
                                    <Plus size={20} /> Create New Session
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Create Session Modal */}
                {showCreateModal && (
                    <div
                        style={{
                            position: 'fixed',
                            inset: 0,
                            background: 'rgba(0,0,0,0.7)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 100,
                        }}
                        onClick={() => setShowCreateModal(false)}
                    >
                        <div
                            className="card animate-slide-up"
                            style={{ maxWidth: '400px', width: '100%' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h3>Create New Session</h3>
                                <button className="btn btn-icon btn-secondary" onClick={() => setShowCreateModal(false)}>
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="input-group mb-4">
                                <label className="input-label">Session Title</label>
                                <input
                                    type="text"
                                    className="input input-lg"
                                    placeholder="e.g., Math 101 - Chapter 5"
                                    value={newSessionTitle}
                                    onChange={(e) => setNewSessionTitle(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <button
                                className="btn btn-primary btn-lg"
                                style={{ width: '100%' }}
                                onClick={createSession}
                                disabled={isLoading || !newSessionTitle.trim()}
                            >
                                {isLoading ? 'Creating...' : 'Create Session'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
