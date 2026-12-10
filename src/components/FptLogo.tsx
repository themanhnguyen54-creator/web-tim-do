import React from 'react';

interface FptLogoProps {
  className?: string;
  size?: number;
}

export const FptLogo: React.FC<FptLogoProps> = ({ className = '', size = 40 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="14" fill="#0B4182" />
      <path
        d="M11 33L19.5 14H28.5L20 33H11Z"
        fill="#F37021"
      />
      <path
        d="M23 33L29.5 18.5H37L30.5 33H23Z"
        fill="#00A651"
      />
      <circle cx="33.5" cy="14" r="3" fill="#FFFFFF" />
    </svg>
  );
};
