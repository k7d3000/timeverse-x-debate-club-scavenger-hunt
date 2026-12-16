import React, { useEffect, useRef, useState } from 'react';
import {
  calculateStationReward,
  ERAS,
  EVENT_INFO,
  formatCountdownHMS,
  getMsUntilHuntLaunch,
  isHuntLiveNow,
} from '../data/huntConfig';
import { triggerAnswerFeedback } from '../lib/soundFx';
import { isAdminSquadName } from '../lib/supabaseStore';
import type { DifficultyTier, EraId, HuntLaunchMode, StationConfig, TeamRecord } from '../types/hunt';
import {
  CheckStampIcon,
  CompassRadarIcon,
  DebateClubIcon,
  HintBulbIcon,
  KeyCipherIcon,
  QrCodeIcon,
  SparkleStar,
  SquadEmblemIcon,
  TrophySparkIcon,
} from './Icons';
import { PastVHSGame } from './minigames/PastVHSGame';
import { PresentBuzzerGame } from './minigames/PresentBuzzerGame';
import { FutureQuantumGame } from './minigames/FutureQuantumGame';
import { MorseAudioPlayer } from './MorseAudioPlayer';

interface ScavengerHuntViewProps {
  team: TeamRecord;
  stations: StationConfig[];
  activeEra: EraId;
  huntLaunchMode: HuntLaunchMode;
  pendingQrCode: string | null;
  canSwitchSquad: boolean;
  onClearPendingQr: () => void;
  onUnlockGate: () => void;
  onStartStation: (stationId: string) => void;
  onSelectEra: (era: EraId) => void;
  onSolveStation: (station: StationConfig) => Promise<number>;
  onUseHint: (stationId: string) => void;
  onWrongPenalty: (penalty: number) => void;
  onOpenLeaderboard: () => void;
  onOpenHowToPlay: () => void;
  onSwitchSquad: () => void;
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const DIFFICULTY_META: Record<DifficultyTier, { label: string; className: string }> = {
  standard: { label: 'STANDARD', className: 'diff-standard' },
  hard: { label: 'HARD', className: 'diff-hard' },
  nightmare: { label: 'EXTREME · NIGHTMARE', className: 'diff-nightmare' },
};

export const ScavengerHuntView: React.FC<ScavengerHuntViewProps> = ({
  team,
  stations,
  activeEra,
  huntLaunchMode,
  pendingQrCode,
  canSwitchSquad,
  onClearPendingQr,
  onUnlockGate,
  onStartStation,
  onSelectEra,
  onSolveStation,
  onUseHint,
  onWrongPenalty,
  onOpenLeaderboard,
  onOpenHowToPlay,
  onSwitchSquad,
}) => {
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, { type: 'error' | 'success'; msg: string }>>({});
  const [cardFlash, setCardFlash] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [gateFlash, setGateFlash] = useState<'correct' | 'wrong' | null>(null);
  const [activeMiniGameStation, setActiveMiniGameStation] = useState<StationConfig | null>(null);
  const [uvHeldStationId, setUvHeldStationId] = useState<string | null>(null);
  const [copiedJoinCode, setCopiedJoinCode] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const [gateBlanks, setGateBlanks] = useState<[string, string, string]>(['', '', '']);
  const [gateError, setGateError] = useState('');
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!uvHeldStationId) return;
    const release = () => setUvHeldStationId(null);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, [uvHeldStationId]);

  const huntLive = isHuntLiveNow(huntLaunchMode, nowTick);
  const isAdminBypass = isAdminSquadName(team.name);
  const canPlayHunt = huntLive || isAdminBypass;
  const msUntilLaunch = getMsUntilHuntLaunch(nowTick);
  const launchTs = new Date(EVENT_INFO.huntLaunchISO).getTime();

  const isGateUnlocked = Boolean(team.gateUnlocked) || team.completedStations.length > 0;
  const isCompleted = team.completedStations.length >= stations.length;
  const effectiveStart = huntLaunchMode === 'auto' ? Math.max(team.startedAt, launchTs) : team.startedAt;
  const elapsedMs = !huntLive && !isAdminBypass ? 0 : Math.max(0, (team.completedAt ?? nowTick) - effectiveStart);

  const handleCopyJoinCode = () => {
    navigator.clipboard?.writeText(team.joinCode);
    setCopiedJoinCode(true);
    window.setTimeout(() => setCopiedJoinCode(false), 1800);
  };

  const flashStationCard = (stationId: string, kind: 'correct' | 'wrong') => {
    setCardFlash((prev) => ({ ...prev, [stationId]: kind }));
    window.setTimeout(() => {
      setCardFlash((prev) => {
        const next = { ...prev };
        delete next[stationId];
        return next;
      });
    }, 620);
  };

  const handleGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = EVENT_INFO.whatsappGateAnswers;
    const normalized = gateBlanks.map((v) => v.trim().toLowerCase());
    if (
      normalized[0] === expected[0] &&
      normalized[1] === expected[1] &&
      normalized[2] === expected[2]
    ) {
      setGateError('');
      setGateFlash('correct');
      triggerAnswerFeedback('victory');
      onUnlockGate();
    } else {
      setGateFlash('wrong');
      triggerAnswerFeedback('wrong');
      window.setTimeout(() => setGateFlash(null), 500);
      setGateError(
        'Not quite! Check the GUtech Debate Club WhatsApp group description and fill in all 3 missing words.'
      );
    }
  };

  // Live ticking stopwatch & per-mission decay timer
  useEffect(() => {
    if (isCompleted) return;
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isCompleted]);

  // Auto-handle QR deep link code (?code=REWIND) — only once the hunt is live!
  useEffect(() => {
    if (!pendingQrCode || !canPlayHunt) return;
    const normalized = pendingQrCode.trim().toUpperCase();
    const matched = stations.find((s) => s.passcode.toUpperCase() === normalized);
    if (matched) {
      onSelectEra(matched.era);
      if (!team.completedStations.includes(matched.id)) {
        onSolveStation(matched).then((awarded) => {
          triggerAnswerFeedback('correct');
          flashStationCard(matched.id, 'correct');
          setFeedback((prev) => ({
            ...prev,
            [matched.id]: {
              type: 'success',
              msg: `QR Checkpoint "${normalized}" verified! +${awarded} PTS`,
            },
          }));
        });
      }
    }
    onClearPendingQr();
  }, [pendingQrCode, canPlayHunt, stations, team.completedStations, onSelectEra, onSolveStation, onClearPendingQr]);

  // Tri-color celebration particle burst on Victory Pass
  useEffect(() => {
    if (!isCompleted || !confettiCanvasRef.current) return;
    const canvas = confettiCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const colors = ['#f5c563', '#ff7eb6', '#5ce1e6', '#ffffff'];
    const particles = Array.from({ length: 58 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 1.1 + Math.random() * 2.1,
      size: 2.5 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.9,
    }));

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > canvas.height) {
          p.y = -8;
          p.x = Math.random() * canvas.width;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isCompleted]);

  const currentEraMeta = ERAS.find((e) => e.id === activeEra) ?? ERAS[0];
  const eraStations = stations.filter((s) => s.era === activeEra).sort((a, b) => a.order - b.order);

  const handleCodeSubmit = async (e: React.FormEvent, station: StationConfig) => {
    e.preventDefault();
    const entered = (codeInputs[station.id] || '').trim().toUpperCase();
    if (!entered) {
      triggerAnswerFeedback('wrong');
      flashStationCard(station.id, 'wrong');
      setFeedback((prev) => ({
        ...prev,
        [station.id]: { type: 'error', msg: 'Enter the answer or booth code first.' },
      }));
      return;
    }

    if (entered === station.passcode.trim().toUpperCase()) {
      const willCompleteHunt = team.completedStations.length + 1 >= stations.length;
      const awarded = await onSolveStation(station);
      triggerAnswerFeedback(willCompleteHunt ? 'victory' : 'correct');
      flashStationCard(station.id, 'correct');
      setFeedback((prev) => ({
        ...prev,
        [station.id]: {
          type: 'success',
          msg: `Access granted! +${awarded} PTS locked to your passport.`,
        },
      }));
    } else {
      const penalty = station.wrongAnswerPenalty ?? 0;
      if (penalty > 0) {
        onWrongPenalty(penalty);
      }
      triggerAnswerFeedback('wrong');
      flashStationCard(station.id, 'wrong');
      const penaltyNote = penalty > 0 ? ` (-${penalty} PTS)` : '';
      setFeedback((prev) => ({
        ...prev,
        [station.id]: {
          type: 'error',
          msg: `Code "${entered}" didn't match this puzzle.${penaltyNote} Double-check your answer or use a hint!`,
        },
      }));
    }
  };

  const getEraTitleClass = (era: EraId) => {
    if (era === 'past') return 'era-title-past';
    if (era === 'present') return 'era-title-present';
    return 'era-title-future';
  };

  const squadMembers = team.members?.length ? team.members : [team.memberTag || 'Captain'];

  return (
    <div className="hunt-shell">
      {/* Live Mission HUD */}
      <div className="hunt-hud-bar">
        <div className="hud-team-identity">
          <div className="hud-avatar">
            <SquadEmblemIcon emblem={team.emblem} size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.05rem' }}>{team.name}</strong>
              <button
                type="button"
                className="hud-join-code-chip"
                onClick={handleCopyJoinCode}
                title="Share this 4-character join code with up to 3 teammates"
              >
                <span>CODE: {team.joinCode}</span>
                <span style={{ opacity: 0.72 }}>
                  {copiedJoinCode ? '✓' : `· ${squadMembers.length}/${EVENT_INFO.maxSquadSize}`}
                </span>
              </button>
            </div>
            {canSwitchSquad && (
              <button
                type="button"
                onClick={onSwitchSquad}
                style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textDecoration: 'underline', marginTop: 2 }}
              >
                Switch / New Squad
              </button>
            )}
          </div>
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label">MISSIONS</span>
          <span className="hud-stat-value">
            {team.completedStations.length} / {stations.length}
          </span>
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label">SCORE</span>
          <span className="hud-stat-value" style={{ color: 'var(--past-color)' }}>
            {team.score}
          </span>
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label">{canPlayHunt ? 'TOTAL TIME' : 'LAUNCH IN'}</span>
          <span className="hud-stat-value" style={{ color: 'var(--future-color)' }}>
            {canPlayHunt ? formatElapsed(elapsedMs) : formatCountdownHMS(msUntilLaunch)}
          </span>
        </div>
      </div>

      {/* PRE-HUNT WAITING LOBBY (Shown before 4:00 PM launch unless Admin starts early / admin0011) */}
      {!canPlayHunt ? (
        <section className="waiting-lobby-card" id="pre-hunt-waiting-lobby">
          <div className="waiting-lobby-top">
            <span className="lb-launch-status-pill">
              <span className="sync-dot" />
              SQUAD REGISTERED · WAITING FOR {EVENT_INFO.huntLaunchLabel} LAUNCH
            </span>
            <span className="tv-debate-signature">
              <DebateClubIcon size={22} />
              <span>GUtech Debate Club</span>
            </span>
          </div>

          <div className="waiting-lobby-hero">
            <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--past-color)', letterSpacing: '0.14em' }}>
              THE SCAVENGER HUNT UNLOCKS AUTOMATICALLY IN
            </div>
            <div className="waiting-lobby-clock font-mono" id="waiting-lobby-countdown">
              {huntLaunchMode === 'locked' ? 'STANDBY' : formatCountdownHMS(msUntilLaunch)}
            </div>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 580, margin: '0 auto', fontSize: '0.95rem' }}>
              You&apos;re locked in for <strong style={{ color: '#ffffff' }}>TIMEVERSE</strong>!
              Puzzles unlock right at <strong style={{ color: 'var(--past-color)' }}>{EVENT_INFO.huntLaunchLabel}</strong>{' '}
              — while you wait, invite up to <strong style={{ color: '#ffffff' }}>3 more teammates</strong>{' '}
              using your 4-character squad code below.
            </p>
          </div>

          <div className="waiting-lobby-grid">
            {/* 4-Character Squad Join Code Plate */}
            <div className="waiting-code-box">
              <div className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--future-color)' }}>
                SQUAD JOIN CODE (1–{EVENT_INFO.maxSquadSize} PLAYERS)
              </div>
              <div className="waiting-join-code-value font-mono" id="lobby-join-code">
                {team.joinCode}
              </div>
              <button
                type="button"
                id="copy-squad-join-code-btn"
                className="tv-btn tv-btn-future tv-btn-sm"
                onClick={handleCopyJoinCode}
              >
                {copiedJoinCode ? 'Join Code Copied ✓' : 'Copy 4-Char Join Code'}
              </button>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Teammates tap <strong>&ldquo;Join with Code&rdquo;</strong> on the home screen and enter{' '}
                <code className="font-mono">{team.joinCode}</code>.
              </p>
            </div>

            {/* Live Squad Roster (1 to 4 Slots) */}
            <div className="waiting-roster-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--present-color)' }}>
                  LIVE SQUAD ROSTER
                </span>
                <span className="font-mono" style={{ fontSize: '0.8rem', color: '#ffffff', fontWeight: 700 }}>
                  {squadMembers.length} / {EVENT_INFO.maxSquadSize} PLAYERS
                </span>
              </div>

              <div className="waiting-roster-slots">
                {Array.from({ length: EVENT_INFO.maxSquadSize }, (_, idx) => {
                  const member = squadMembers[idx];
                  return (
                    <div key={idx} className={`roster-slot-pill ${member ? 'filled' : 'empty'}`}>
                      <span className="font-mono" style={{ fontSize: '0.72rem', opacity: 0.65 }}>
                        0{idx + 1}
                      </span>
                      <span style={{ fontWeight: member ? 700 : 400 }}>
                        {member ? member : 'Open Squad Slot'}
                      </span>
                      {idx === 0 && member && (
                        <span className="font-pixel" style={{ fontSize: '0.5rem', color: 'var(--past-color)', marginLeft: 'auto' }}>
                          CAPTAIN
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 10 }}>
                {squadMembers.length >= EVENT_INFO.maxSquadSize
                  ? 'Full squad of 4 ready to roll! All 4 phones sync progress live.'
                  : 'You can play solo (min 1) or team up with up to 4 players total.'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 }}>
            <button type="button" className="tv-btn tv-btn-primary tv-btn-sm" onClick={onOpenLeaderboard}>
              <TrophySparkIcon size={16} />
              Watch Live Leaderboard
            </button>
            <button type="button" className="tv-btn tv-btn-ghost tv-btn-sm" onClick={onOpenHowToPlay}>
              <HintBulbIcon size={15} />
              How to Play &amp; Scoring Rules
            </button>
          </div>
        </section>
      ) : (
        <>
          {!huntLive && isAdminBypass && (
            <div
              className="feedback-banner success"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}
            >
              <span>Admin test bypass active — puzzles are still locked for regular players until {EVENT_INFO.huntLaunchLabel}.</span>
              <span className="font-mono">{formatCountdownHMS(msUntilLaunch)}</span>
            </div>
          )}

      {/* VICTORY PASS BANNER WHEN ALL 12 MISSIONS COMPLETED */}
      {isCompleted && (
        <div className="victory-pass-card" id="victory-pass-card">
          <canvas
            ref={confettiCanvasRef}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div
              className="font-pixel"
              style={{
                fontSize: '0.72rem',
                color: 'var(--past-color)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <SparkleStar size={14} color="#f5c563" />
              ALL 12 MISSIONS ACROSS 3 ERAS CONQUERED
              <SparkleStar size={14} color="#5ce1e6" />
            </div>

            <h2 className="font-display-slant" style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', marginTop: 8 }}>
              TIMEVERSE MASTER PASS
            </h2>

            <p style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '8px auto 0' }}>
              Flash this official verification pass at the{' '}
              <strong style={{ color: '#ffffff' }}>GUtech Debate Club Booth</strong> to verify your run
              and claim your prize!
            </p>

            <div className="victory-code-plate">
              <span className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--present-color)' }}>
                DEBATE CLUB VERIFICATION CODE
              </span>
              <span className="victory-code-value">{team.verificationCode}</span>
              <span style={{ fontSize: '0.76rem', color: team.prizeClaimed ? 'var(--success)' : 'var(--text-secondary)' }}>
                {team.prizeClaimed ? '✓ PRIZE VERIFIED & CLAIMED' : 'Awaiting Booth Stamp'}
              </span>
            </div>

            <div className="victory-stats-row">
              <div className="victory-stat-box">
                <div className="hud-stat-label">FINAL SCORE</div>
                <div className="hud-stat-value" style={{ color: 'var(--past-color)', marginTop: 4 }}>
                  {team.score} PTS
                </div>
              </div>
              <div className="victory-stat-box">
                <div className="hud-stat-label">COMPLETION TIME</div>
                <div className="hud-stat-value" style={{ color: 'var(--future-color)', marginTop: 4 }}>
                  {formatElapsed(elapsedMs)}
                </div>
              </div>
              <div className="victory-stat-box">
                <div className="hud-stat-label">SQUAD</div>
                <div className="hud-stat-value" style={{ fontSize: '0.95rem', marginTop: 4 }}>
                  {team.name}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
              <button type="button" className="tv-btn tv-btn-primary" onClick={onOpenLeaderboard}>
                <TrophySparkIcon size={18} />
                View Live Leaderboard
              </button>
              <span className="tv-debate-signature">
                <DebateClubIcon size={22} />
                <span>{EVENT_INFO.debateCredit}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MISSION 00: WHATSAPP DEBATE CLUB GATEKEEPER (Unlocks all 12 Puzzles) */}
      {!isGateUnlocked ? (
        <section
          className={`gate-card ${gateFlash ? `answer-flash-${gateFlash}` : ''}`}
          id="whatsapp-unlock-gate"
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
            <span className="font-pixel" style={{ fontSize: '0.68rem', color: '#4ade80' }}>
              MISSION 00 · UNLOCK ALL 12 PUZZLES
            </span>
            <span className="tv-debate-signature">
              <DebateClubIcon size={22} />
              <span>GUtech Debate Club</span>
            </span>
          </div>

          <h2 className="font-display-slant" style={{ fontSize: 'clamp(1.75rem, 4.5vw, 2.5rem)', marginBottom: 10 }}>
            JOIN THE DEBATE CLUB <span style={{ color: '#4ade80' }}>WHATSAPP GROUP</span>
          </h2>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', maxWidth: 660, marginBottom: 18 }}>
            Before Past, Present, and Future unlock, join the official{' '}
            <strong style={{ color: '#ffffff' }}>GUtech Debate Club WhatsApp Group</strong> and read
            the group description to fill in the 3 missing words below!
          </p>

          <div style={{ marginBottom: 20 }}>
            <a
              href={EVENT_INFO.whatsappGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              id="join-whatsapp-group-btn"
              className="whatsapp-join-btn"
            >
              <span>💬</span>
              <span>Join Debate Club WhatsApp Group ↗</span>
            </a>
          </div>

          <form onSubmit={handleGateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="fill-blank-sentence">
              &ldquo;A group where the
              <input
                id="gate-blank-1"
                type="text"
                className="blank-inline-input"
                placeholder="........"
                autoComplete="off"
                value={gateBlanks[0]}
                onChange={(e) => setGateBlanks([e.target.value, gateBlanks[1], gateBlanks[2]])}
              />
              club&apos;s members can
              <input
                id="gate-blank-2"
                type="text"
                className="blank-inline-input"
                placeholder="........"
                autoComplete="off"
                value={gateBlanks[1]}
                onChange={(e) => setGateBlanks([gateBlanks[0], e.target.value, gateBlanks[2]])}
              />
              about
              <input
                id="gate-blank-3"
                type="text"
                className="blank-inline-input"
                placeholder="........"
                autoComplete="off"
                value={gateBlanks[2]}
                onChange={(e) => setGateBlanks([gateBlanks[0], gateBlanks[1], e.target.value])}
              />
              with each other&rdquo;
            </div>

            {gateError && <div className="feedback-banner error">{gateError}</div>}

            <div>
              <button type="submit" id="unlock-all-puzzles-btn" className="tv-btn tv-btn-primary">
                Unlock All TimeVerse Puzzles ►
              </button>
            </div>
          </form>
        </section>
      ) : (
        <>
          {/* Era Stepper Tabs */}
          <div className="era-stepper-bar" role="tablist" aria-label="TimeVerse Eras">
            {ERAS.map((era) => {
              const eraList = stations.filter((s) => s.era === era.id);
              const solvedCount = eraList.filter((s) => team.completedStations.includes(s.id)).length;
              const allSolved = solvedCount === eraList.length && eraList.length > 0;
              const color =
                era.id === 'past'
                  ? 'var(--past-color)'
                  : era.id === 'present'
                    ? 'var(--present-color)'
                    : 'var(--future-color)';

              return (
                <button
                  key={era.id}
                  type="button"
                  role="tab"
                  id={`era-tab-${era.id}`}
                  aria-selected={activeEra === era.id}
                  className={`era-tab-btn ${era.id} ${activeEra === era.id ? 'active' : ''}`}
                  onClick={() => onSelectEra(era.id)}
                >
                  <div>
                    <span className="era-tab-code" style={{ color }}>
                      {era.code}
                    </span>
                    <span className="era-tab-name">{era.label}</span>
                  </div>
                  <span className={`era-progress-pill ${allSolved ? 'complete' : ''}`}>
                    {allSolved ? '✓ ' : ''}
                    {solvedCount}/{eraList.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Era Poster Stage (4 Missions per Era) */}
          <div className={`era-stage-card ${activeEra}`}>
            <div className="era-stage-header">
              <svg className="era-orbit-svg" viewBox="0 0 600 130" fill="none" aria-hidden="true">
                <ellipse
                  cx="300"
                  cy="65"
                  rx="282"
                  ry="42"
                  transform="rotate(-7 300 65)"
                  stroke={
                    activeEra === 'past'
                      ? 'rgba(245, 197, 99, 0.5)'
                      : activeEra === 'present'
                        ? 'rgba(255, 126, 182, 0.52)'
                        : 'rgba(92, 225, 230, 0.52)'
                  }
                  strokeWidth="1.8"
                  strokeDasharray="3 9"
                  strokeLinecap="round"
                  className="era-dotted-orbit-cw"
                />
              </svg>

              <div
                className="font-pixel"
                style={{
                  fontSize: '0.72rem',
                  color:
                    activeEra === 'past'
                      ? 'var(--past-color)'
                      : activeEra === 'present'
                        ? 'var(--present-color)'
                        : 'var(--future-color)',
                }}
              >
                {currentEraMeta.code} · 4 MISSIONS
              </div>

              <h2 className={getEraTitleClass(activeEra)} style={{ fontSize: 'clamp(2.4rem, 6vw, 4.1rem)', marginTop: 4 }}>
                {currentEraMeta.label}
              </h2>

              <div className="font-display-slant era-stage-tagline">{currentEraMeta.tagline}</div>
            </div>

            {/* 4 Missions Grid */}
            <div className="stations-grid">
              {eraStations.map((station) => {
                const solved = team.completedStations.includes(station.id);
                const startedAt = team.stationStartedAt?.[station.id];
                const isStarted = Boolean(startedAt) || solved;
                const hintsOpened = team.hintsUsed[station.id] || 0;
                const fb = feedback[station.id];
                const diffMeta = DIFFICULTY_META[station.difficulty];

                const rewardInfo = calculateStationReward(station, startedAt, nowTick);
                const earnedPts = team.stationPointsEarned?.[station.id] ?? station.points;

                return (
                  <article
                    key={station.id}
                    className={`station-card ${solved ? 'solved' : ''} ${
                      station.difficulty === 'nightmare' && !solved ? 'nightmare-card' : ''
                    } ${cardFlash[station.id] ? `answer-flash-${cardFlash[station.id]}` : ''}`}
                  >
                    <div className="station-head">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span className={`difficulty-badge ${diffMeta.className}`}>
                          {diffMeta.label}
                        </span>
                        <span className="station-type-badge">
                          {station.kind === 'campus_code' ? (
                            <>
                              <QrCodeIcon size={12} />
                              CODE / CIPHER
                            </>
                          ) : (
                            <>
                              <KeyCipherIcon size={12} />
                              MINI-GAME
                            </>
                          )}
                        </span>
                      </div>
                      <span className="station-points">
                        {solved ? `+${earnedPts} PTS` : `UP TO ${station.points} PTS`}
                      </span>
                    </div>

                    <div>
                      <div className="station-title-row">
                        <span className={`diamond-marker ${station.era}`} />
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{station.title}</h3>
                      </div>
                      <div className="station-zone-tag" style={{ marginTop: 6 }}>
                        <CompassRadarIcon size={15} />
                        <span>{station.zoneLabel}</span>
                      </div>
                    </div>

                    {/* Per-Mission Time-Decay Info Bar */}
                    {!solved && (
                      <div className="mission-decay-bar">
                        {station.decayPenalty <= 0 ? (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                            <span>
                              Reward:{' '}
                              <strong style={{ color: 'var(--past-color)' }}>{station.points} PTS</strong>{' '}
                              · No timer decay
                            </span>
                            {(station.wrongAnswerPenalty ?? 0) > 0 && (
                              <span style={{ color: '#fca5a5' }}>
                                Mistakes: -{station.wrongAnswerPenalty} PTS
                              </span>
                            )}
                          </div>
                        ) : isStarted ? (
                          <>
                            <div className="decay-live-row">
                              <span className="font-mono" style={{ color: 'var(--past-color)', fontWeight: 700 }}>
                                LIVE REWARD: {rewardInfo.currentPoints} PTS
                              </span>
                              <span className="font-mono" style={{ color: 'var(--future-bright)', fontSize: '0.78rem' }}>
                                ⏱ {formatElapsed(rewardInfo.elapsedMs)}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                              {rewardInfo.msUntilNextDrop !== null
                                ? `-${station.decayPenalty} PTS in ${formatElapsed(rewardInfo.msUntilNextDrop)} · Guaranteed floor: ${station.minPoints} PTS`
                                : `At guaranteed minimum floor (${station.minPoints} PTS) — still worth solving!`}
                              {(station.wrongAnswerPenalty ?? 0) > 0 && (
                                <span style={{ color: '#fca5a5' }}>
                                  {` · Wrong answer: -${station.wrongAnswerPenalty} PTS`}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                            <span>
                              Max <strong style={{ color: 'var(--past-color)' }}>{station.points} PTS</strong> · Floor{' '}
                              <strong>{station.minPoints} PTS</strong>
                            </span>
                            <span style={{ color: 'var(--text-muted)' }}>
                              -{station.decayPenalty} PTS / {station.decayIntervalMinutes}m
                              {(station.wrongAnswerPenalty ?? 0) > 0
                                ? ` · Wrong: -${station.wrongAnswerPenalty} PTS`
                                : ' once started'}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Locked Briefing State until player taps Start Mission (so timer starts fairly!) */}
                    {!isStarted ? (
                      <div className="mission-briefing-lock">
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                          {station.decayPenalty <= 0
                            ? 'No timer penalty on this challenge — focus carefully! Ready to reveal?'
                            : 'Timer only begins when you start this puzzle. Ready to reveal the clue?'}
                        </p>
                        <button
                          type="button"
                          id={`start-mission-${station.id}`}
                          className={`tv-btn tv-btn-${station.era}`}
                          style={{ width: '100%' }}
                          onClick={() => onStartStation(station.id)}
                        >
                          Start Mission &amp; Reveal Clue ►
                        </button>
                      </div>
                    ) : (
                      <>
                        <div
                          className={`station-riddle-box ${station.era}`}
                          style={{ whiteSpace: 'pre-line' }}
                        >
                          {station.riddle}
                        </div>

                        {station.morseAudioWord && !solved && (
                          <MorseAudioPlayer word={station.morseAudioWord} />
                        )}

                        {station.uvHiddenRule && !solved && (
                          <button
                            type="button"
                            id={`uv-scan-btn-${station.id}`}
                            className={`uv-scanner-btn ${uvHeldStationId === station.id ? 'active' : ''}`}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              setUvHeldStationId(station.id);
                            }}
                            onPointerUp={() => setUvHeldStationId(null)}
                            onPointerLeave={() => setUvHeldStationId(null)}
                            onPointerCancel={() => setUvHeldStationId(null)}
                            onContextMenu={(e) => e.preventDefault()}
                            onKeyDown={(e) => {
                              if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault();
                                setUvHeldStationId(station.id);
                              }
                            }}
                            onKeyUp={() => setUvHeldStationId(null)}
                            aria-pressed={uvHeldStationId === station.id}
                          >
                            <div className="uv-scanner-header">
                              <span>
                                🔦{' '}
                                {uvHeldStationId === station.id
                                  ? 'UV INK ACTIVE · KEEP HOLDING'
                                  : station.uvRuleLabel || 'PRESS & HOLD TO SCAN UV RULES'}
                              </span>
                              <span>{uvHeldStationId === station.id ? '● ON' : 'HOLD'}</span>
                            </div>
                            {uvHeldStationId === station.id ? (
                              <div className="uv-scanner-revealed-body">{station.uvHiddenRule}</div>
                            ) : (
                              <div className="uv-scanner-locked-hint">
                                Hidden UV ink only appears while holding down this scanner
                              </div>
                            )}
                          </button>
                        )}

                        {solved ? (
                          <div className="solved-stamp-banner">
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                              <CheckStampIcon size={20} />
                              <div>
                                <div>MISSION STAMPED ✓ (+{earnedPts} PTS)</div>
                                <div style={{ fontSize: '0.8rem', fontWeight: 400, opacity: 0.9, marginTop: 3 }}>
                                  {station.successFact}
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : station.kind === 'campus_code' ? (
                          <form className="code-entry-form" onSubmit={(e) => handleCodeSubmit(e, station)}>
                            <input
                              id={`code-input-${station.id}`}
                              type="text"
                              className="code-entry-input"
                              placeholder="ENTER CODE / ANSWER"
                              value={codeInputs[station.id] || ''}
                              onChange={(e) =>
                                setCodeInputs((prev) => ({ ...prev, [station.id]: e.target.value }))
                              }
                            />
                            <button
                              type="submit"
                              id={`code-submit-${station.id}`}
                              className={`tv-btn tv-btn-${station.era} tv-btn-sm`}
                            >
                              Unlock
                            </button>
                          </form>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <button
                              type="button"
                              id={`launch-minigame-${station.id}`}
                              className={`tv-btn tv-btn-${station.era}`}
                              onClick={() => setActiveMiniGameStation(station)}
                            >
                              Launch {station.era.toUpperCase()} Challenge ►
                            </button>
                          </div>
                        )}

                        {fb && !solved && (
                          <div className={`feedback-banner ${fb.type}`}>{fb.msg}</div>
                        )}

                        {/* Progressive Hints Drawer */}
                        {!solved && (
                          <div className="hints-area">
                            {hintsOpened >= 1 && (
                              <div className="hint-revealed">
                                <strong>Hint 1:</strong> {station.hints[0]}
                              </div>
                            )}
                            {hintsOpened >= 2 && (
                              <div className="hint-revealed">
                                <strong>Hint 2:</strong> {station.hints[1]}
                              </div>
                            )}
                            {hintsOpened < 2 && (
                              <button
                                type="button"
                                className="tv-btn tv-btn-ghost tv-btn-sm"
                                style={{ alignSelf: 'flex-start', fontSize: '0.78rem' }}
                                onClick={() => onUseHint(station.id)}
                              >
                                <HintBulbIcon size={15} />
                                Reveal Hint {hintsOpened + 1} ({hintsOpened === 0 ? '-25' : '-50'} PTS)
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="tv-poster-footer-bar">
              <span>{EVENT_INFO.handle}</span>
              <span className="right-tag">
                {activeEra === 'past' && 'NEXT: ERA 02 PRESENT →'}
                {activeEra === 'present' && 'NEXT: ERA 03 FUTURE →'}
                {activeEra === 'future' && 'FINISH AT DEBATE CLUB BOOTH ★'}
              </span>
            </div>
          </div>
        </>
      )}
        </>
      )}

      {/* Interactive Era Mini-Game Modal */}
      {activeMiniGameStation && (
        <div className="minigame-modal-backdrop" role="dialog" aria-modal="true">
          <div className="minigame-modal">
            {activeMiniGameStation.miniGameId === 'past_vhs' && (
              <PastVHSGame
                wrongPenalty={activeMiniGameStation.wrongAnswerPenalty ?? 10}
                onWrongPenalty={() => {
                  const p = activeMiniGameStation.wrongAnswerPenalty ?? 10;
                  if (p > 0) onWrongPenalty(p);
                }}
                onClose={() => setActiveMiniGameStation(null)}
                onSuccess={() => {
                  const willComplete = team.completedStations.length + 1 >= stations.length;
                  triggerAnswerFeedback(willComplete ? 'victory' : 'correct');
                  flashStationCard(activeMiniGameStation.id, 'correct');
                  onSolveStation(activeMiniGameStation);
                  setActiveMiniGameStation(null);
                }}
              />
            )}
            {activeMiniGameStation.miniGameId === 'present_buzzer' && (
              <PresentBuzzerGame
                wrongPenalty={activeMiniGameStation.wrongAnswerPenalty ?? 10}
                onWrongPenalty={() => {
                  const p = activeMiniGameStation.wrongAnswerPenalty ?? 10;
                  if (p > 0) onWrongPenalty(p);
                }}
                onClose={() => setActiveMiniGameStation(null)}
                onSuccess={() => {
                  const willComplete = team.completedStations.length + 1 >= stations.length;
                  triggerAnswerFeedback(willComplete ? 'victory' : 'correct');
                  flashStationCard(activeMiniGameStation.id, 'correct');
                  onSolveStation(activeMiniGameStation);
                  setActiveMiniGameStation(null);
                }}
              />
            )}
            {activeMiniGameStation.miniGameId === 'future_quantum' && (
              <FutureQuantumGame
                wrongPenalty={activeMiniGameStation.wrongAnswerPenalty ?? 10}
                onWrongPenalty={() => {
                  const p = activeMiniGameStation.wrongAnswerPenalty ?? 10;
                  if (p > 0) onWrongPenalty(p);
                }}
                onClose={() => setActiveMiniGameStation(null)}
                onSuccess={() => {
                  const willComplete = team.completedStations.length + 1 >= stations.length;
                  triggerAnswerFeedback(willComplete ? 'victory' : 'correct');
                  flashStationCard(activeMiniGameStation.id, 'correct');
                  onSolveStation(activeMiniGameStation);
                  setActiveMiniGameStation(null);
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
