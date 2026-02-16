import React from 'react';

export const SuspenseLoader: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => {
  return (
    <div className="flex items-center justify-center p-6">
      <div className="animate-pulse text-sm text-subtle">{message}</div>
    </div>
  );
};
