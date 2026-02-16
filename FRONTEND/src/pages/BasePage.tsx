import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardBody, CardFooter, CardTitle, CardDescription, Button, DynamicIsland } from '../components';
import { logger } from '../core/logger';
import './BasePage.css';

export const BasePage: React.FC = () => {
    const navigate = useNavigate();

    const stats = [
        { icon: '📊', label: 'Total Users', value: '12,345', trend: '+12%' },
        { icon: '💰', label: 'Revenue', value: '$45,678', trend: '+8%' },
        { icon: '📈', label: 'Growth', value: '23.5%', trend: '+5%' },
        { icon: '⭐', label: 'Rating', value: '4.8/5', trend: '+0.2' },
    ];

    const quickActions = [
        { icon: '➕', title: 'Create New', description: 'Start a new project', action: () => navigate('/test') },
        { icon: '📁', title: 'Browse Files', description: 'View all your files', action: () => logger.info('Browse files clicked') },
        { icon: '👥', title: 'Team', description: 'Manage team members', action: () => logger.info('Team clicked') },
        { icon: '⚙️', title: 'Settings', description: 'Configure preferences', action: () => logger.info('Settings clicked') },
    ];

    const recentActivity = [
        { title: 'Project Alpha Updated', time: '2 minutes ago', type: 'update' },
        { title: 'New User Registered', time: '15 minutes ago', type: 'user' },
        { title: 'Report Generated', time: '1 hour ago', type: 'report' },
        { title: 'System Backup Completed', time: '3 hours ago', type: 'system' },
    ];

    return (
        <div className="base-page fade-in">
            <DynamicIsland />
            <div className="base-container">
                {/* Hero Section */}
                <section className="hero-section">
                    <h1 className="hero-title text-gradient">Welcome to Your Dashboard</h1>
                    <p className="hero-subtitle">
                        Manage your projects, track progress, and collaborate with your team
                    </p>
                </section>

                {/* Stats Grid */}
                <section className="stats-grid">
                    {stats.map((stat, index) => (
                        <Card key={index} variant="glass" hoverable className="stat-card">
                            <CardBody>
                                <div className="stat-icon">{stat.icon}</div>
                                <div className="stat-content">
                                    <p className="stat-label">{stat.label}</p>
                                    <h3 className="stat-value">{stat.value}</h3>
                                    <span className="stat-trend positive">{stat.trend}</span>
                                </div>
                            </CardBody>
                        </Card>
                    ))}
                </section>

                {/* Quick Actions */}
                <section className="section">
                    <h2 className="section-title">Quick Actions</h2>
                    <div className="actions-grid">
                        {quickActions.map((action, index) => (
                            <Card
                                key={index}
                                variant="gradient"
                                hoverable
                                onClick={action.action}
                                className="action-card"
                            >
                                <CardBody>
                                    <div className="action-icon">{action.icon}</div>
                                    <CardTitle>{action.title}</CardTitle>
                                    <CardDescription>{action.description}</CardDescription>
                                </CardBody>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Recent Activity */}
                <section className="section">
                    <h2 className="section-title">Recent Activity</h2>
                    <Card variant="glass">
                        <CardBody>
                            <div className="activity-list">
                                {recentActivity.map((activity, index) => (
                                    <div key={index} className="activity-item">
                                        <div className={`activity-indicator ${activity.type}`}></div>
                                        <div className="activity-content">
                                            <p className="activity-title">{activity.title}</p>
                                            <span className="activity-time">{activity.time}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardBody>
                        <CardFooter>
                            <Button variant="ghost" size="sm" fullWidth>
                                View All Activity
                            </Button>
                        </CardFooter>
                    </Card>
                </section>

                {/* CTA Section */}
                <section className="cta-section">
                    <Card variant="glow" className="cta-card">
                        <CardHeader>
                            <CardTitle>Ready to explore more?</CardTitle>
                        </CardHeader>
                        <CardBody>
                            <CardDescription>
                                Visit the test page to see more custom card components and features in action.
                            </CardDescription>
                        </CardBody>
                        <CardFooter>
                            <Button variant="primary" size="lg" onClick={() => navigate('/test')}>
                                Go to Test Page →
                            </Button>
                        </CardFooter>
                    </Card>
                </section>
            </div>
        </div>
    );
};
