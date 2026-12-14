import React, { useEffect, useState } from 'react';
import { EVENT_INFO } from '../data/huntConfig';
import { DebateClubIcon, TimeVerseLogo } from './Icons';

interface CRTIntroProps {
  onEnter: () => void;
}

const CHANNELS = [
  { ch: 'CH 03', label: 'TIMEVERSE · SCAVENGER HUNT', sub: 'A JOURNEY THROUGH TIME' },
  { ch: 'CH 01', label: 'ERA 01 · PAST', sub: 'PRESS REWIND · NOSTALGIA & RETRO' },
  { ch: 'CH 02', label: 'ERA 02 · PRESENT', sub: 'LIVE THE MOMENT · ARENA & RACING' },
  { ch: 'CH 04', label: 'ERA 03 · FUTURE', sub: 'FAST-FORWARD · VR · ROBOTS · AI' },
];

export const CRTIntro: React.FC<CRTIntroProps> = ({ onEnter }) => {
  const [seconds, setSeconds] = useState(3);
  const [channelIdx, setChannelIdx] = useState(0);
  const [warping, setWarping] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formatTimecode = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `0:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handlePlay = () => {
    if (warping) return;
    setWarping(true);
    window.setTimeout(() => {
      onEnter();
    }, 660);
  };

  const handleCycleChannel = () => {
    setChannelIdx((prev) => (prev + 1) % CHANNELS.length);
  };

  const activeChannel = CHANNELS[channelIdx];

  return (
    <div className={`crt-intro-backdrop ${warping ? 'warping' : ''}`} role="dialog" aria-label="TimeVision Retro TV Intro">
      <div className="crt-scene">
        {/* Rabbit-ear antennas */}
        <div className="crt-antennas" aria-hidden="true">
          <div className="crt-antenna-left" />
          <div className="crt-antenna-right" />
          <div className="crt-antenna-base" />
        </div>

        {/* Wooden CRT Cabinet */}
        <div className="crt-cabinet">
          <div className="crt-bezel">
            <div className="crt-screen">
              <div className="crt-osd-row">
                <span>PLAY ►</span>
                <span>{activeChannel.ch} · SP</span>
              </div>

              <div className="crt-center-stage">
                <TimeVerseLogo width={225} animated />
                <div className="crt-tagline">{activeChannel.sub}</div>
                <div
                  className="crt-debate-credit"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
                >
                  <DebateClubIcon size={20} />
                  <span>{EVENT_INFO.debateCredit.toUpperCase()}</span>
                </div>
              </div>

              <div className="crt-osd-row">
                <span style={{ fontSize: '0.68rem', opacity: 0.8 }}>{EVENT_INFO.venue} · {EVENT_INFO.dateLabel}</span>
                <span>{formatTimecode(seconds)}</span>
              </div>
            </div>
          </div>

          {/* Brushed Metallic Solid-State Control Plate */}
          <div className="crt-control-plate">
            <div className="crt-speaker-grille" aria-hidden="true" />
            <div className="crt-dials-panel">
              <span className="crt-plate-brand">TimeVision</span>
              <div className="crt-dial-row">
                <button
                  type="button"
                  id="crt-channel-dial"
                  className="crt-knob"
                  onClick={handleCycleChannel}
                  title="Click to tune TimeVision channels"
                  aria-label="Turn CRT channel dial"
                  style={{ transform: `rotate(${channelIdx * 62}deg)` }}
                />
                <div
                  className="crt-knob"
                  style={{ width: 26, height: 26, transform: 'rotate(-35deg)', cursor: 'default' }}
                  aria-hidden="true"
                />
                <div className="crt-led" title="Power ON" />
              </div>
            </div>
          </div>
        </div>

        {/* VCR Deck Underneath */}
        <div className="crt-vcr-deck">
          <div>
            <div className="crt-vcr-slot">HI-FI STEREO · {activeChannel.label}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Tap the dial to preview eras or press PLAY to enter
            </div>
          </div>
          <div className="crt-vcr-actions">
            <button
              type="button"
              id="crt-play-enter-btn"
              className="crt-play-btn"
              onClick={handlePlay}
            >
              ► PLAY
            </button>
            <button
              type="button"
              id="crt-skip-btn"
              className="crt-skip-btn"
              onClick={onEnter}
            >
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
