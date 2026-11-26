import React from 'react';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'sm', className = '' }) => {
  return (
    <img
      src="/images/raakky-brand-badge.png"
      alt="The Raakky Chicken"
      className={`${SIZE_MAP[size]} aspect-square rounded-full object-contain flex-shrink-0 select-none ${className}`}
      draggable={false}
    />
  );
};
