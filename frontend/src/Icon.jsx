import React from 'react';

// Icon paths
const ICON_PATHS = {
  'All services': 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Towing: 'M2 17h20v-5l-4-5h-4v10M3 13l7-9 3 10M4 12v2M8 18a2 2 0 1 1-4 0M20 18a2 2 0 1 1-4 0',
  'Tyre repair': 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 7v10M7 12h10',
  Battery: 'M2 6h20v14H2zM5 3h4M15 3h4M5 13h4M15 13h4M17 11v4',
  Mechanic: 'M14 3a6 6 0 0 0-4 8l-8 8 3 3 8-8a6 6 0 0 0 8-7l-4 4-4-4 4-4z',
  'Fuel delivery': 'M3 21h12M5 21V3h8v18M5 10h8m0 3h3v4a2 2 0 0 0 4 0V8l-4-4',
  Lockout: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  gps: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5M12 11v2',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  Providers: 'M2 10l3-7h14l3 7M4 10v11h16V10M2 10h20M9 21v-6h6v6',
  Bookings: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h3m-3 3h7',
  Commissions: 'M3 5h17v15H3zM16 10h6v5h-6a2.5 2.5 0 0 1 0-5zM3 5l13-3v3',
  Reports: 'M3 3v18h18M8 16v-4m5 4V5m5 11V8',
  Settings: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 5h4v4H9zm4 10h4v4h-4z',
  'Audit logs': 'M5 2h14v20H5zM9 7h6m-6 5h6m-6 5h4',
  check: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5',
  phone: 'M3 4h5l2 5-3 2q2 4 6 6l2-3 5 2v5Q5 21 3 4Z'
};

export default function Icon({ name, size = 18 }) {
  const pathData = ICON_PATHS[name] || ICON_PATHS['All services'];

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={pathData} />
    </svg>
  );
}
