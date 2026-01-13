import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
    Hand, LogOut, Wifi, WifiOff, ArrowLeft,
    Clock, Users, MessageSquare, Check
} from 'lucide-react';

interface Session {
    id: string;
    code: string;
    title: string;
    teacher: { id: string; name: string };
}

export default function StudentView() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const {
        isConnected, queue, myPosition, myHandRaiseId,
        joinSession, leaveSession, raiseHand, lowerHand
    } = useSocket();

    const [session, setSession] = useState<Session | null>(null);
    const [joinCode, setJoinCode] = useState('');
    const [question, setQuestion] = useState('');
    const [error, setError] = useState('');
    const [isJoining, setIsJoining] = useState(false);
    const [showResolved, setShowResolved] = useState(false);

    // Listen for hand resolved event
    useEffect(() => {
        if (myPosition === null && session && !showResolved) {
            const wasInQueue = localStorage.getItem('smartclass_in_queue') === 'true';
            if (wasInQueue) {
                setShowResolved(true);
                localStorage.removeItem('smartclass_in_queue');
                setTimeout(() => setShowResolved(false), 3000);
            }
        }
        if (myPosition !== null) {
            localStorage.setItem('smartclass_in_queue', 'true');
        }
    }, [myPosition, session, showResolved]);

    const handleJoinSession = async () => {
        if (!joinCode.trim()) {
            setError('Please enter a session code');
            return;
        }

        setIsJoining(true);
        setError('');

        try {
            const res = await fetch('/api/sessions/join', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': user!.id,
                    'x-user-name': user!.name,
                    'x-user-role': user!.role,
                },
                body: JSON.stringify({ code: joinCode.toUpperCase() }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to join session');
            }

            setSession(data.session);
            joinSession(data.session.id);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsJoining(false);
        }
    };

    const handleRaiseHand = () => {
        if (session) {
            raiseHand(session.id, question || undefined);
            setQuestion('');
        }
    };

    const handleLowerHand = () => {
        if (session && myHandRaiseId) {
            lowerHand(myHandRaiseId, session.id);
        }
    };

    const handleLeaveSession = () => {
        if (session) {
            leaveSession(session.id);
            setSession(null);
        }
    };

    const handleLogout = () => {
        if (session) {
            leaveSession(session.id);
        }
        logout();
        navigate('/');
    };

    const isHandRaised = myPosition !== null;

    // Join Code View
    if (!session) {
        return (
            <div className="page-centered">
                <div className="card animate-slide-up" style={{ maxWidth: '450px', width: '100%' }}>
                    <div className="text-center mb-6">
                        <div
                            style={{
                                width: '80px',
                                height: '80px',
                                margin: '0 auto var(--space-4)',
                                background: 'var(--gradient-primary)',
                                borderRadius: 'var(--radius-xl)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: 'var(--shadow-glow)',
                            }}
                        >
                            <Users size={40} color="white" />
                        </div>
                        <h2 style={{ marginBottom: 'var(--space-2)' }}>Join a Class</h2>
                        <p className="text-secondary">Enter the code shared by your teacher</p>
                    </div>

                    <div className="input-group mb-4">
                        <label className="input-label">Session Code</label>
                        <input
                            type="text"
                            className="input input-lg"
                            placeholder="e.g., ABC123"
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            maxLength={6}
                            style={{
                                textAlign: 'center',
                                letterSpacing: '0.3em',
                                fontSize: '1.5rem',
                                fontWeight: 600,
                                fontFamily: 'monospace',
                            }}
                            autoFocus
                        />
                    </div>

                    {error && (
                        <div
                            className="mb-4"
                            style={{
                                padding: 'var(--space-3)',
                                background: 'rgba(239, 68, 68, 0.1)',
                                borderRadius: 'var(--radius-md)',
                                color: '#f87171',
                                fontSize: '0.875rem',
                            }}
                        >
                            {error}
                        </div>
                    )}

                    <button
                        className="btn btn-primary btn-lg"
                        style={{ width: '100%' }}
                        onClick={handleJoinSession}
                        disabled={isJoining || joinCode.length < 6}
                    >
                        {isJoining ? 'Joining...' : 'Join Session'}
                    </button>

                    <div className="text-center mt-6">
                        <button
                            className="btn btn-secondary"
                            onClick={handleLogout}
                        >
                            <LogOut size={18} /> Switch Account
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Session View
    return (
        <div className="page">
            <div className="container" style={{ maxWidth: '600px' }}>
                {/* Header */}
                <header className="flex justify-between items-center mb-6">
                    <button className="btn btn-secondary" onClick={handleLeaveSession}>
                        <ArrowLeft size={18} /> Leave
                    </button>
                    <span className={`badge ${isConnected ? 'badge-success' : 'badge-danger'}`}>
                        {isConnected ? <><Wifi size={12} /> Live</> : <><WifiOff size={12} /> Offline</>}
                    </span>
                </header>

                {/* Session Info */}
                <div className="card mb-6 text-center animate-fade-in">
                    <h2 style={{ marginBottom: 'var(--space-1)' }}>{session.title}</h2>
                    <p className="text-secondary">by {session.teacher.name}</p>
                </div>

                {/* Resolved Notification */}
                {showResolved && (
                    <div
                        className="card mb-6 animate-slide-up"
                        style={{
                            background: 'var(--gradient-success)',
                            textAlign: 'center',
                        }}
                    >
                        <Check size={40} style={{ margin: '0 auto var(--space-2)' }} />
                        <h3>Your doubt was resolved!</h3>
                    </div>
                )}

                {/* Main Action Area */}
                <div className="text-center mb-8">
                    {isHandRaised ? (
                        <>
                            {/* Hand Raised State */}
                            <div
                                className="raise-hand-btn raised"
                                onClick={handleLowerHand}
                                style={{ margin: '0 auto' }}
                            >
                                <Hand size={60} />
                                <span>Hand Raised</span>
                            </div>

                            {/* Position Display */}
                            <div
                                className="card mt-6 animate-slide-up"
                                style={{
                                    display: 'inline-block',
                                    padding: 'var(--space-4) var(--space-8)',
                                }}
                            >
                                <p className="text-secondary" style={{ marginBottom: 'var(--space-2)' }}>
                                    Your position in queue
                                </p>
                                <div
                                    style={{
                                        fontSize: '4rem',
                                        fontWeight: 700,
                                        background: 'var(--gradient-primary)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        lineHeight: 1,
                                    }}
                                >
                                    #{myPosition}
                                </div>
                                <p className="text-muted mt-2">
                                    {myPosition === 1 ? "You're next!" : `${myPosition - 1} student(s) ahead of you`}
                                </p>
                            </div>

                            <p className="text-muted mt-4">Tap the button to lower your hand</p>
                        </>
                    ) : (
                        <>
                            {/* Not Raised State */}
                            <div
                                className="raise-hand-btn"
                                onClick={handleRaiseHand}
                                style={{ margin: '0 auto' }}
                            >
                                <Hand size={60} />
                                <span>Raise Hand</span>
                            </div>

                            {/* Optional Question Input */}
                            <div className="input-group mt-6" style={{ maxWidth: '400px', margin: '0 auto' }}>
                                <div className="flex gap-2">
                                    <MessageSquare size={18} className="text-muted" />
                                    <label className="input-label">Add a question (optional)</label>
                                </div>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="What's your doubt?"
                                    value={question}
                                    onChange={(e) => setQuestion(e.target.value)}
                                />
                            </div>
                        </>
                    )}
                </div>

                {/* Queue Info */}
                <div className="card">
                    <div className="flex justify-between items-center">
                        <div>
                            <h4>Class Queue</h4>
                            <p className="text-muted">{queue.length} student(s) waiting</p>
                        </div>
                        <div className="badge badge-primary">
                            <Users size={14} /> {queue.length}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
