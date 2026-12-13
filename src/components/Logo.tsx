import React from 'react';

export const Logo = ({ className = "h-12 rounded-md", inverse = false }: { className?: string, inverse?: boolean }) => (
  <img 
    src={inverse ? './logo_inverse.png' : './logo.png'} 
    alt="Civic Energy" 
    className={`object-contain ${className}`}
  />
);
