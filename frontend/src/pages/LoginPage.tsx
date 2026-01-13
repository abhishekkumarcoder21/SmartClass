import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, Users, ArrowRight } from 'lucide-react';

export default function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [name, setName] = useState('');
    const [selectedRole, setSelectedRole] = useState<'TEACHER' | 'STUDENT' | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !selectedRole) {
            setError('Please enter your name and select a role');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            await login(name.trim(), selectedRole);
            navigate(selectedRole === 'TEACHER' ? '/teacher' : '/student');
        } catch (err) {
            setError('Login failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="page-centered">
            <div className="card animate-slide-up" style={{ maxWidth: '450px', width: '100%' }}>
                {/* Logo & Title */}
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
                        <span style={{ fontSize: '2.5rem' }}>✋</span>
                    </div>
                    <h1 style={{ marginBottom: 'var(--space-2)' }}>SmartClass</h1>
                    <p>Real-time classroom queue management</p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    {/* Name Input */}
                    <div className="input-group mb-4">
                        <label className="input-label">Your Name</label>
                        <input
                            type="text"
                            className="input input-lg"
                            placeholder="Enter your name..."
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {/* Role Selection */}
                    <div className="mb-6">
                        <label className="input-label mb-3" style={{ display: 'block' }}>I am a...</label>
                        <div className="flex gap-4">
                            <button
                                type="button"
                                onClick={() => setSelectedRole('TEACHER')}
                                className={`card card-hover flex-1 ${selectedRole === 'TEACHER' ? 'selected' : ''}`}
                                style={{
                                    padding: 'var(--space-4)',
                                    cursor: 'pointer',
                                    background: selectedRole === 'TEACHER' ? 'var(--primary-glow)' : 'var(--bg-secondary)',
                                    borderColor: selectedRole === 'TEACHER' ? 'var(--primary)' : 'var(--border-color)',
                                }}
                            >
                                <div className="text-center">
                                    <GraduationCap
                                        size={32}
                                        style={{
                                            margin: '0 auto var(--space-2)',
                                            color: selectedRole === 'TEACHER' ? 'var(--primary-light)' : 'var(--text-secondary)'
                                        }}
                                    />
                                    <div style={{ fontWeight: 600 }}>Teacher</div>
                                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>Create & manage sessions</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedRole('STUDENT')}
                                className={`card card-hover flex-1`}
                                style={{
                                    padding: 'var(--space-4)',
                                    cursor: 'pointer',
                                    background: selectedRole === 'STUDENT' ? 'var(--primary-glow)' : 'var(--bg-secondary)',
                                    borderColor: selectedRole === 'STUDENT' ? 'var(--primary)' : 'var(--border-color)',
                                }}
                            >
                                <div className="text-center">
                                    <Users
                                        size={32}
                                        style={{
                                            margin: '0 auto var(--space-2)',
                                            color: selectedRole === 'STUDENT' ? 'var(--primary-light)' : 'var(--text-secondary)'
                                        }}
                                    />
                                    <div style={{ fontWeight: 600 }}>Student</div>
                                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>Join & raise hand</div>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Error Message */}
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

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="btn btn-primary btn-lg"
                        style={{ width: '100%' }}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Signing in...' : 'Get Started'}
                        <ArrowRight size={20} />
                    </button>
                </form>
            </div>
        </div>
    );
}
