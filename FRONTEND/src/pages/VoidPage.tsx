import React from 'react';
import { DynamicIsland } from '../components';
import './VoidPage.css';

export const VoidPage: React.FC = () => {
    return (
        <div className="void-page fade-in">
            <DynamicIsland />
            {/* This page is intentionally left blank for future features */}
        </div>
    );
};
