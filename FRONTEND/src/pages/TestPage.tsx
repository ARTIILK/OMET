import React, { useState } from 'react';
import { Card, CardHeader, CardBody, CardFooter, CardTitle, CardDescription, Button, DynamicIsland } from '../components';
import './TestPage.css';

export const TestPage: React.FC = () => {
    const [selectedCard, setSelectedCard] = useState<number | null>(null);

    const cardVariants = [
        {
            variant: 'default' as const,
            title: 'Default Card',
            description: 'A standard card with subtle background and border',
            icon: '📄',
        },
        {
            variant: 'glass' as const,
            title: 'Glass Card',
            description: 'Glassmorphism effect with blur and transparency',
            icon: '🪟',
        },
        {
            variant: 'gradient' as const,
            title: 'Gradient Card',
            description: 'Beautiful gradient background with glow effect',
            icon: '🌈',
        },
        {
            variant: 'glow' as const,
            title: 'Glow Card',
            description: 'Elevated card with glowing accent border',
            icon: '✨',
        },
    ];

    const interactiveCards = [
        { id: 1, title: 'Card 1', content: 'Click me to select!', color: '#667eea' },
        { id: 2, title: 'Card 2', content: 'I am interactive!', color: '#764ba2' },
        { id: 3, title: 'Card 3', content: 'Select and interact!', color: '#f093fb' },
        { id: 4, title: 'Card 4', content: 'Hover and click!', color: '#4facfe' },
    ];

    return (
        <div className="test-page fade-in">
            <DynamicIsland />

            <div className="test-container">
                {/* Hero */}
                <section className="hero-section">
                    <h1 className="hero-title text-gradient">Custom Card Components</h1>
                    <p className="hero-subtitle">
                        Explore different card variants and interactions
                    </p>
                </section>

                {/* Card Variants Demo */}
                <section className="section">
                    <h2 className="section-title">Card Variants</h2>
                    <p className="section-description">
                        Different styles for different use cases - all with beautiful hover effects
                    </p>
                    <div className="variants-grid">
                        {cardVariants.map((card, index) => (
                            <Card key={index} variant={card.variant} hoverable>
                                <CardHeader>
                                    <div className="variant-icon">{card.icon}</div>
                                    <CardTitle>{card.title}</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <CardDescription>{card.description}</CardDescription>
                                </CardBody>
                                <CardFooter>
                                    <Button variant="ghost" size="sm" fullWidth>
                                        Learn More
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Interactive Cards */}
                <section className="section">
                    <h2 className="section-title">Interactive Cards</h2>
                    <p className="section-description">
                        Click on a card to select it and see the interaction
                    </p>
                    <div className="interactive-grid">
                        {interactiveCards.map((card) => (
                            <Card
                                key={card.id}
                                variant="glass"
                                hoverable
                                onClick={() => setSelectedCard(card.id)}
                                className={`interactive-card ${selectedCard === card.id ? 'selected' : ''}`}
                            >
                                <CardBody>
                                    <div
                                        className="interactive-header"
                                        style={{ borderColor: card.color }}
                                    >
                                        <h4>{card.title}</h4>
                                        {selectedCard === card.id && <span className="selected-badge">✓ Selected</span>}
                                    </div>
                                    <p className="interactive-content">{card.content}</p>
                                    <div
                                        className="color-bar"
                                        style={{ background: card.color }}
                                    />
                                </CardBody>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Complex Card Example */}
                <section className="section">
                    <h2 className="section-title">Featured Card Example</h2>
                    <Card variant="glow" className="featured-card">
                        <CardHeader>
                            <div className="featured-header">
                                <div>
                                    <CardTitle>Premium Features Unlocked</CardTitle>
                                    <CardDescription>
                                        Experience the full power of custom card components
                                    </CardDescription>
                                </div>
                                <div className="featured-badge">PRO</div>
                            </div>
                        </CardHeader>
                        <CardBody>
                            <div className="features-list">
                                <div className="feature-item">
                                    <span className="feature-icon">🎨</span>
                                    <div>
                                        <h4>Custom Styling</h4>
                                        <p>Fully customizable with CSS variables</p>
                                    </div>
                                </div>
                                <div className="feature-item">
                                    <span className="feature-icon">⚡</span>
                                    <div>
                                        <h4>High Performance</h4>
                                        <p>Optimized for smooth animations</p>
                                    </div>
                                </div>
                                <div className="feature-item">
                                    <span className="feature-icon">📱</span>
                                    <div>
                                        <h4>Responsive Design</h4>
                                        <p>Works perfectly on all devices</p>
                                    </div>
                                </div>
                            </div>
                        </CardBody>
                        <CardFooter>
                            <div className="featured-actions">
                                <Button variant="primary" size="lg">
                                    Get Started
                                </Button>
                                <Button variant="outline" size="lg">
                                    Learn More
                                </Button>
                            </div>
                        </CardFooter>
                    </Card>
                </section>

                {/* Grid Cards */}
                <section className="section">
                    <h2 className="section-title">Card Grid</h2>
                    <div className="grid-cards">
                        {[1, 2, 3, 4, 5, 6].map((num) => (
                            <Card key={num} variant="gradient" hoverable>
                                <CardBody>
                                    <div className="grid-card-content">
                                        <div className="grid-card-number">{num}</div>
                                        <h4>Grid Card {num}</h4>
                                        <p>Example card in a grid layout</p>
                                    </div>
                                </CardBody>
                            </Card>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
};
