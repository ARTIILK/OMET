import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import './DynamicIsland.css';

interface DynamicIslandProps {
    className?: string;
}

export const DynamicIsland: React.FC<DynamicIslandProps> = ({ className = '' }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [theme, setTheme] = useState('bw-grayscale');
    const [showRoutes, setShowRoutes] = useState(false);
    const location = useLocation();

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const themes = [
        { id: 'bw-grayscale', name: 'BW Grayscale', icon: '⚪', work: 'Gray Tone' },
        { id: 'sunrise', name: 'Sunrise Glow', icon: '🌅', work: 'Vibrant Light' },
        { id: 'sunset-dark', name: 'Sunset Dark', icon: '🌇', work: 'Rose Night' },
        { id: 'midnight-dark', name: 'Midnight Dark', icon: '🌑', work: 'Pure OLED' },
    ];

    const allPages = [
        { path: '/', name: 'Login Page', desc: 'Secure Access' },
        { path: '/base', name: 'Dashboard', desc: 'Overview' },
        { path: '/test', name: 'Component Lab', desc: 'UI Testing' },
        { path: '/void', name: 'Empty Void', desc: 'Space for more' },
        { path: '/parx', name: 'PARX Viewer', desc: 'Inspect .parx storage' },
    ];

    const subRoutes = allPages.filter(p => p.path !== location.pathname);

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    return (
        <div className={`dynamic-island-container ${className}`}>
            <div
                className={`dynamic-island remix-island ${isExpanded ? 'expanded' : 'collapsed'}`}
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="island-content">
                    {/* LEFT SIDE: SUB-NAV TOGGLE */}
                    <div className="island-left">
                        <div className="tooltip-anchor">
                            <button
                                className={`island-action-btn ${showRoutes ? 'active' : ''}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowRoutes(!showRoutes);
                                }}
                            >
                                <span className="btn-icon">🧭</span>
                            </button>
                            <div className="element-tooltip">
                                <span className="tt-name">Navigation</span>
                                <span className="tt-work">Browse Pages</span>
                            </div>
                        </div>

                        {/* SUB-NAV SHOWCASE */}
                        <div className={`island-sub-nav ${showRoutes ? 'active' : ''}`} onClick={(e) => e.stopPropagation()}>
                            <div className="nav-showcase-grid">
                                {subRoutes.map((route, index) => (
                                    <Link
                                        key={route.path}
                                        to={route.path}
                                        className="nav-showcase-card"
                                        id={`nav-card-${index}`}
                                        style={{ '--card-index': index } as React.CSSProperties}
                                        onClick={() => setShowRoutes(false)}
                                    >
                                        <div className="card-number">0{index + 1}</div>
                                        <div className="card-content">
                                            <div className="card-title">{route.name}</div>
                                            <div className="card-desc">{route.desc}</div>
                                        </div>
                                        <div className="card-accent"></div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* CENTER: CLOCK & DATE */}
                    <div className="island-center">
                        <div className="clock-wrapper">
                            <div className="time-display">
                                {formatTime(currentTime)}
                            </div>
                            <div className="date-display">
                                {formatDate(currentTime)}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT SIDE: THEME PICKER */}
                    <div className="island-right">
                        <div className="theme-picker">
                            {themes.map((t) => (
                                <div key={t.id} className="tooltip-anchor">
                                    <button
                                        className={`theme-dot ${theme === t.id ? 'active' : ''}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setTheme(t.id);
                                        }}
                                    >
                                        <span className="dot-emoji">{t.icon}</span>
                                    </button>
                                    <div className="element-tooltip">
                                        <span className="tt-name">{t.name}</span>
                                        <span className="tt-work">{t.work}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
