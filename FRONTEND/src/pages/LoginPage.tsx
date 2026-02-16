import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardBody, CardTitle, CardDescription } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { DynamicIsland } from '../components';
import { saveParx, loadParx, removeParx } from '../utils/parx';
import { useAuthStore } from '../core/auth/store';
import type { Role } from '../types/plugin';
import { logger } from '../core/logger';
import './LoginPage.css';

export const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({ email: '', password: '' });
    const [remember, setRemember] = useState(false);
    const login = useAuthStore((s) => s.login);

    const roleFromEmail = (value: string): Role => {
        if (value.includes('admin')) return 'admin';
        if (value.includes('staff')) return 'staff';
        return 'student';
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Simple validation
        const newErrors = { email: '', password: '' };

        if (!email) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(email)) {
            newErrors.email = 'Email is invalid';
        }

        if (!password) {
            newErrors.password = 'Password is required';
        } else if (password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }

        setErrors(newErrors);

        // If no errors, navigate to base page
        if (!newErrors.email && !newErrors.password) {
            logger.info('Login successful', { email });
            login(
                {
                    id: `u-${Date.now()}`,
                    name: email.split('@')[0] || 'User',
                    email,
                    role: roleFromEmail(email),
                },
                `mock-access-${crypto.randomUUID()}`,
                remember,
            );
            navigate('/dashboard');
        }
    };

    /**
     * SECURITY FIX: Removed password storage from localStorage
     * 
     * In production, "Remember me" should use secure session tokens via httpOnly cookies,
     * not store credentials in localStorage. Passwords should NEVER be stored in localStorage.
     * 
     * For this implementation, we only store email for convenience (not password).
     * In a real app, use secure token-based sessions.
     */
    useEffect(() => {
        // Load saved email if present (password should never be stored)
        const saved = loadParx('login-session');
        if (saved && typeof saved === 'object') {
            if ('email' in saved && typeof saved.email === 'string') {
                setEmail(saved.email);
            }
            // Never restore password - user must re-enter
            setRemember(true);
        }
    }, []);

    useEffect(() => {
        // Persist only email when `remember` is enabled (never password)
        if (remember) {
            // Store only email, not password - security best practice
            saveParx('login-session', { email, savedAt: Date.now() });
        } else {
            removeParx('login-session');
        }
    }, [email, remember]);

    return (
        <div className="login-page fade-in">
            <DynamicIsland />
            <div className="login-container">
                <div className="login-header">
                    <div className="login-logo">
                        <div className="logo-icon">🚀</div>
                    </div>
                    <h1 className="login-title text-gradient">Welcome Back</h1>
                    <p className="login-subtitle">Sign in to continue to your dashboard</p>
                </div>

                <Card variant="glass" className="login-card">
                    <CardBody>
                        <form onSubmit={handleSubmit} className="login-form">
                            <Input
                                type="email"
                                label="Email Address"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                error={errors.email}
                                required
                                icon={<span>📧</span>}
                            />

                            <Input
                                type="password"
                                label="Password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                error={errors.password}
                                required
                                icon={<span>🔒</span>}
                            />

                            <div className="login-options">
                                <label className="remember-me">
                                    <input
                                        type="checkbox"
                                        checked={remember}
                                        onChange={(e) => setRemember(e.target.checked)}
                                    />
                                    <span>Remember me</span>
                                </label>
                                <a href="#" className="forgot-password">Forgot password?</a>
                            </div>

                            <Button type="submit" variant="primary" size="lg" fullWidth>
                                Sign In
                            </Button>
                        </form>
                    </CardBody>
                </Card>

                <div className="login-footer">
                    <p>
                        Don't have an account? <a href="#" className="signup-link">Sign up</a>
                    </p>
                </div>

                <div className="feature-cards">
                    <Card variant="glass" hoverable className="feature-card">
                        <CardTitle>🎯 Fast & Secure</CardTitle>
                        <CardDescription>
                            Your data is protected with industry-standard encryption
                        </CardDescription>
                    </Card>
                    <Card variant="glass" hoverable className="feature-card">
                        <CardTitle>⚡ Lightning Quick</CardTitle>
                        <CardDescription>
                            Experience blazing fast performance and seamless navigation
                        </CardDescription>
                    </Card>
                    <Card variant="glass" hoverable className="feature-card">
                        <CardTitle>🌟 Premium Features</CardTitle>
                        <CardDescription>
                            Access exclusive features designed for productivity
                        </CardDescription>
                    </Card>
                </div>
            </div>
        </div>
    );
};
