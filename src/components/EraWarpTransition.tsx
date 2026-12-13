import React from 'react';
import type { EraId } from '../types/hunt';

interface EraWarpTransitionProps {
  era: EraId | null;
}

const ERA_WARP_COPY: Record<EraId, { prefix: string; title: string; titleClass: string; color: string }> = {
  past: {
    prefix: '◄◄ REWINDING TO ERA 01',
    title: 'PAST',
    titleClass: 'era-title-past',
    color: '#f5c563',
  },
  present: {
    prefix: '► SYNCING TO ERA 02',
    title: 'PRESENT',
    titleClass: 'era-title-present',
    color: '#ff7eb6',
  },
  future: {
    prefix: '►► WARPING TO ERA 03',
    title: 'FUTURE',
    titleClass: 'era-title-future',
    color: '#5ce1e6',
  },
};

export const EraWarpTransition: React.FC<EraWarpTransitionProps> = ({ era }) => {
  if (!era) return null;
  const info = ERA_WARP_COPY[era];

  return (
    <div className={`era-warp-overlay ${era}`} style={{ color: info.color }} aria-hidden="true">
      <div className="era-warp-scanbar" />
      <div className="era-warp-label">{info.prefix}</div>
      <div className={`era-warp-big ${info.titleClass}`}>{info.title}</div>
    </div>
  );
};
