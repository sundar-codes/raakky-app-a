import React from 'react';

export const OrderCardSkeleton: React.FC = () => (
  <div className="bg-surface-card rounded-2xl border border-line p-4 space-y-3 animate-pulse">
    <div className="flex items-center justify-between gap-2">
      <div className="h-4 w-32 bg-surface-subtle rounded" />
      <div className="h-6 w-24 bg-surface-subtle rounded-full" />
    </div>
    <div className="flex items-center justify-between gap-2">
      <div className="h-4 w-40 bg-surface-subtle rounded" />
      <div className="h-3 w-16 bg-surface-subtle rounded" />
    </div>
    <div className="h-10 w-full bg-surface-subtle rounded-xl" />
    <div className="flex items-center justify-between pt-2 border-t border-line">
      <div className="h-6 w-20 bg-surface-subtle rounded" />
      <div className="flex gap-2">
        <div className="h-10 w-24 bg-surface-subtle rounded-xl" />
        <div className="h-10 w-28 bg-surface-subtle rounded-xl" />
      </div>
    </div>
  </div>
);

export const OrdersListSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
    {Array.from({ length: count }).map((_, idx) => (
      <OrderCardSkeleton key={idx} />
    ))}
  </div>
);
