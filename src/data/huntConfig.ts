import type { EraMetadata, HuntLaunchMode, SquadEmblemId, StationConfig, TeamRecord } from '../types/hunt';

export const EVENT_INFO = {
  title: 'TIMEVERSE',
  subtitle: 'A Journey Through Time',
  headlineTop: 'ONE DAY.',
  headlineBottom: 'THREE ERAS.',
  dateLabel: 'WED 16 DEC',
  fullDateLabel: 'WEDNESDAY, DEC 16TH',
  timeRange: '3 PM – 9 PM',
  venue: 'GUtech',
  venueFull: 'German University of Technology in Oman',
  handle: '@TIMEVERSE.GU',
  eligibility: 'GUTECH STUDENTS, STAFF & ALUMNI ONLY',
  ticketPrice: '1.000 OMR',
  ticketApp: 'Snoonu',
  /** Wed 16 Dec 2026 15:00 Oman Time (UTC+4) */
  eventStartISO: '2026-12-16T15:00:00+04:00',
  /** Scavenger Hunt puzzles unlock at 4:00 PM Oman Time (UTC+4) */
  huntLaunchISO: '2026-12-16T16:00:00+04:00',
  huntLaunchLabel: '4:00 PM',
  eventEndISO: '2026-12-16T21:00:00+04:00',
  debateCredit: 'A GUtech Debate Club Original',
  adminPin: import.meta.env.VITE_ADMIN_PIN || '849263',
  registrationOpenByDefault: true,
  minSquadSize: 1,
  maxSquadSize: 4,
  secretBypassSquadName: 'admin0011',
  whatsappGroupUrl:
    import.meta.env.VITE_WHATSAPP_URL || 'https://chat.whatsapp.com/LBE6D5UOtYX95s14DMBBzb',
  whatsappGateAnswers: ['debate', 'talk', 'things'] as const,
};

export function isHuntLiveNow(launchMode: HuntLaunchMode, nowMs: number = Date.now()): boolean {
  if (launchMode === 'live') return true;
  if (launchMode === 'locked') return false;
  return nowMs >= new Date(EVENT_INFO.huntLaunchISO).getTime();
}

export function getMsUntilHuntLaunch(nowMs: number = Date.now()): number {
  return Math.max(0, new Date(EVENT_INFO.huntLaunchISO).getTime() - nowMs);
}

export function formatCountdownHMS(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const SQUAD_EMBLEMS: { id: SquadEmblemId; label: string }[] = [
  { id: 'debate', label: 'Debate Club' },
  { id: 'hourglass', label: 'Hourglass' },
  { id: 'cassette', label: 'Retro' },
  { id: 'gamepad', label: 'Gamer' },
  { id: 'cyber', label: 'Future' },
  { id: 'compass', label: 'Scout' },
];

export const ERAS: EraMetadata[] = [
  {
    id: 'past',
    code: 'ERA 01',
    label: 'PAST',
    tagline: 'PRESS REWIND.',
    shortDesc: 'NOSTALGIA & RETRO',
    activities: [
      'Classic cartoon shows',
      'Classic photo booth',
      'Street games',
      'Old-style baqala',
      'Karaoke',
      'Retro console & arcade',
      'Nostalgia music shows',
      'Classic car show',
    ],
    gamingPlay: ['Super Mario games', 'Mario Kart', 'Giant games', 'Carnival games'],
    gamingTournament: 'Super Smash Bros',
    gamingMcGame: 'SpaceToon Guess the Song',
  },
  {
    id: 'present',
    code: 'ERA 02',
    label: 'PRESENT',
    tagline: 'LIVE THE MOMENT.',
    shortDesc: 'GAMING · RACING · ARENA',
    activities: [
      'Gaming tournament',
      'Driving & drifting · MDK Racing',
      'PlayStation 5 free play',
      'Buzzer battle',
    ],
    gamingPlay: ['PlayStation 5 free play'],
    gamingTournament: 'Overcooked 2',
    gamingMcGame: 'Buzzer Battle',
  },
  {
    id: 'future',
    code: 'ERA 03',
    label: 'FUTURE',
    tagline: 'FAST-FORWARD.',
    shortDesc: 'VR · ROBOTS · AI',
    activities: [
      'AI-generated entertainment',
      'Robot exhibition',
      'VR gaming experience',
      'Future tech showcase',
    ],
    gamingPlay: ['PSVR · Zombies', 'Oculus Quest · Beat Saber'],
    gamingTournament: 'Beat Saber',
  },
];

/**
 * Compute live decayed points for a mission based on how long ago the squad started it.
 * - Full max points during the first `decayIntervalMinutes`.
 * - Every full `decayIntervalMinutes` elapsed after that deducts `decayPenalty`.
 * - Never drops below `station.minPoints`.
 */
export function calculateStationReward(
  station: StationConfig,
  startedAtMs: number | undefined,
  nowMs: number = Date.now()
): {
  currentPoints: number;
  elapsedMs: number;
  penaltiesApplied: number;
  msUntilNextDrop: number | null;
} {
  if (station.decayPenalty <= 0 || station.minPoints >= station.points) {
    return {
      currentPoints: station.points,
      elapsedMs: startedAtMs ? Math.max(0, nowMs - startedAtMs) : 0,
      penaltiesApplied: 0,
      msUntilNextDrop: null,
    };
  }

  if (!startedAtMs) {
    return {
      currentPoints: station.points,
      elapsedMs: 0,
      penaltiesApplied: 0,
      msUntilNextDrop: station.decayIntervalMinutes * 60 * 1000,
    };
  }

  const elapsedMs = Math.max(0, nowMs - startedAtMs);
  const intervalMs = Math.max(1, station.decayIntervalMinutes) * 60 * 1000;
  const intervalsPassed = Math.floor(elapsedMs / intervalMs);
  const rawPoints = station.points - intervalsPassed * station.decayPenalty;
  const currentPoints = Math.max(station.minPoints, rawPoints);
  const atFloor = currentPoints <= station.minPoints;
  const msUntilNextDrop = atFloor ? null : intervalMs - (elapsedMs % intervalMs);

  return {
    currentPoints,
    elapsedMs,
    penaltiesApplied: intervalsPassed,
    msUntilNextDrop,
  };
}

/**
 * 12 SCAVENGER HUNT MISSIONS (4 per Era: Standard -> Hard -> Extreme/Nightmare!)
 * Each mission has its own max points, minimum floor, and time-decay penalty.
 * Organizers can also edit any mission live inside the Admin Panel.
 */
export const DEFAULT_STATIONS: StationConfig[] = [
  // ======================= ERA 01 · PAST (4 MISSIONS) =======================
  {
    id: 'past-1',
    era: 'past',
    order: 1,
    title: 'The Baqala Time Capsule',
    subtitle: 'Campus Checkpoint · Zone 01',
    kind: 'campus_code',
    difficulty: 'standard',
    zoneLabel: 'Past Zone · Old-Style Baqala & Street Games',
    riddle:
      'Before one-tap delivery apps existed, we counted coins at a wooden counter for nostalgic snacks and classic soda. Track down the Old-Style Baqala in the Past Zone and spot the hidden 6-letter cassette tag taped near the counter.',
    passcode: 'REWIND',
    hints: [
      'Head toward the Retro & Nostalgia section near the classic cartoon and street games booths.',
      'Look for the TimeVerse Debate Club QR/sticker tag right beside the Old-Style Baqala menu board.',
    ],
    points: 200,
    minPoints: 60,
    decayIntervalMinutes: 5,
    decayPenalty: 30,
    wrongAnswerPenalty: 0,
    successFact:
      'Artifact 01 recovered! Debate spark: Did growing up before smartphones build stronger friendships?',
  },
  {
    id: 'past-2',
    era: 'past',
    order: 2,
    title: 'TimeVision Signal Tuner',
    subtitle: 'Interactive Radio & VHS Mini-Game',
    kind: 'minigame',
    difficulty: 'standard',
    miniGameId: 'past_vhs',
    zoneLabel: 'Past Zone · Retro Arcade & Classic Photo Booth',
    riddle:
      'A corrupted 1996 TimeVision radio broadcast is drowning in static! Tune the analog dial until the muffled voice snaps crystal clear, then break 3 nostalgia trivia seals.',
    passcode: 'VHS90S',
    hints: [
      'Enable audio and sweep the slider until the amber oscilloscope matches the green wave around 98.4 MHz.',
      'Think SpaceToon planets, the Old-Style Baqala, and the Squad Up Past gaming headliner.',
    ],
    points: 260,
    minPoints: 80,
    decayIntervalMinutes: 2,
    decayPenalty: 40,
    wrongAnswerPenalty: 10,
    successFact:
      'Broadcast locked! The 1996 tape reel is permanently stamped to your passport.',
  },
  {
    id: 'past-3',
    era: 'past',
    order: 3,
    title: 'The 16-Bit Cipher Cartridge',
    subtitle: 'Cryptic Retro Decryption',
    kind: 'campus_code',
    difficulty: 'hard',
    zoneLabel: 'Past Zone · Retro Console & Arcade',
    riddle:
      'A scratched 16-bit cartridge label was encrypted by shifting every letter +3 steps forward in the alphabet: "V H J D". Decode the legendary 4-letter 90s console maker, then immediately attach the 2-digit year the very first Sony PlayStation launched in Japan.',
    passcode: 'SEGA94',
    hints: [
      'Shift each letter of V-H-J-D backwards by 3 positions in the alphabet (V -> S, ...).',
      'The original PlayStation (PS1) debuted in Japan in December 1994 — append those last 2 digits.',
    ],
    points: 420,
    minPoints: 110,
    decayIntervalMinutes: 2,
    decayPenalty: 60,
    wrongAnswerPenalty: 15,
    successFact:
      'Cartridge decrypted! Few squads remember 1990s console history under the clock.',
  },
  {
    id: 'past-4',
    era: 'past',
    order: 4,
    title: 'The Lost Cassette Paradox',
    subtitle: 'Extreme Field & Nostalgia Vault',
    kind: 'campus_code',
    difficulty: 'nightmare',
    zoneLabel: 'Past Zone · Classic Car Show & TimeVault',
    riddle:
      'FOR CHAMPIONS ONLY. Multiply Fragment A by Fragment B to forge the vault code:\n• Fragment A: Walk through the Classic Car Show and find the oldest car on display. Take the 4-digit year written on its display card.\n• Fragment B: Take the number of planets on SpaceToon’s roster, multiply by the bit-width of the original Nintendo NES, then subtract the atomic number of Lithium.',
    passcode: '151305',
    hints: [
      'Head straight to the Classic Car Show in the Past Zone and check the display cards to spot the earliest 4-digit manufacturing year.',
      'For Fragment B: count SpaceToon’s planet roster, multiply by the NES bit-width, subtract Lithium’s atomic number — then multiply Fragment A × Fragment B.',
    ],
    points: 750,
    minPoints: 160,
    decayIntervalMinutes: 5,
    decayPenalty: 80,
    wrongAnswerPenalty: 0,
    successFact:
      'NIGHTMARE CLEARED! You cracked the Past Era’s hardest vault!',
  },

  // ======================= ERA 02 · PRESENT (4 MISSIONS) =======================
  {
    id: 'present-1',
    era: 'present',
    order: 5,
    title: 'MDK Pit-Lane Checkpoint',
    subtitle: 'Campus Checkpoint · Zone 02',
    kind: 'campus_code',
    difficulty: 'standard',
    zoneLabel: 'Present Zone · MDK Racing & PS5 Arena',
    riddle:
      'Where tires spin, controllers clash in Overcooked 2, and the crowd lives strictly in the now. Find the Debate Club checkpoint marker near the MDK Racing / PS5 Free Play lane to claim the Present key.',
    passcode: 'DRIFT26',
    hints: [
      'Follow the sound of roaring engines and tournament hype in the Present Zone.',
      'Check the TimeVerse banner stand next to MDK Racing & PlayStation 5 free play.',
    ],
    points: 200,
    minPoints: 60,
    decayIntervalMinutes: 5,
    decayPenalty: 30,
    wrongAnswerPenalty: 0,
    successFact:
      'Pit-lane cleared! Keep moving before the clock eats into your next bonus.',
  },
  {
    id: 'present-2',
    era: 'present',
    order: 6,
    title: 'Buzzer Battle: Rhetoric Reflex',
    subtitle: '3-Round Time-Check + Debate Buzzer',
    kind: 'minigame',
    difficulty: 'hard',
    miniGameId: 'present_buzzer',
    zoneLabel: 'Present Zone · Buzzer Battle Stage',
    riddle:
      'First prove you belong to the Present by passing a 3-round visual Time-Check grid. Then step up to the GUtech Debate Club Buzzer and survive 3 timed logical fallacy & rebuttal speed rounds!',
    passcode: 'BUZZER',
    hints: [
      'In the 3×3 visual grids, select EVERY matching square (3 per round) and no extras before pressing Verify.',
      'In the Buzzer Battle, watch for Bandwagon (Ad Populum) and Red Herring fallacies!',
    ],
    points: 340,
    minPoints: 95,
    decayIntervalMinutes: 2,
    decayPenalty: 50,
    wrongAnswerPenalty: 10,
    successFact:
      'Order in the hall! You proved you are human AND dominated the Debate Club Buzzer.',
  },
  {
    id: 'present-3',
    era: 'present',
    order: 7,
    title: 'The Round-Robin Rhetoric Equation',
    subtitle: 'Tournament Math & Debate Theory',
    kind: 'campus_code',
    difficulty: 'hard',
    zoneLabel: 'Present Zone · Squad Up Tournament Desk',
    riddle:
      'Four GUtech squads play a single round-robin tournament where every team faces every other team exactly once (3 pts for a win, 1 pt each for a draw, 0 for a loss). At the end, the sum of ALL four teams’ points is 16. Take the exact number of DRAWN matches and attach the 5-letter Greek rhetorical pillar of speaker credibility.',
    uvRuleLabel: 'PRESS & HOLD TO SCAN OFFICIAL DEBATE RULES',
    uvHiddenRule:
      'OFFICIAL DEBATE CLUB OVERRIDE: Ignore standard football points! In GUtech Debate scoring, a WIN = 4 pts (Draw = 1 pt each, Loss = 0) — and write the 5-letter Greek word BACKWARDS.',
    passcode: '4SOHTE',
    hints: [
      'Hold down the UV Scanner button below the clue to reveal the REAL Debate Club scoring rule! 4 teams = 6 total matches, where a win adds 4 pts and a draw adds 2 pts.',
      'Solving 4(6 − D) + 2D = 16 gives 4 drawn matches (8 pts) and 2 wins (8 pts). Pair 4 with the speaker credibility pillar written BACKWARDS.',
    ],
    points: 460,
    minPoints: 120,
    decayIntervalMinutes: 2,
    decayPenalty: 65,
    wrongAnswerPenalty: 15,
    successFact:
      'Sharp eyes & sharp math! You caught the UV Debate Club rule override and outsmarted the decoy.',
  },
  {
    id: 'present-4',
    era: 'present',
    order: 8,
    title: 'The Devil’s Advocate Vault',
    subtitle: 'Extreme Multi-Layer Cryptogram',
    kind: 'campus_code',
    difficulty: 'nightmare',
    zoneLabel: 'Present Zone · Debate Master Vault',
    riddle:
      'EXTREME CHALLENGE. Assemble the 6-digit vault key X-Y-Z (two digits each):\n• X: Convert the 8-bit binary byte 00101010 into decimal.\n• Y: The 2nd Perfect Number in mathematics (equal to the sum of its proper divisors; the 1st is 6).\n• Z: Take the exact duration of TIMEVERSE in minutes (3 PM – 9 PM = 360), divide by the number of eras (3), subtract the ASCII decimal value of uppercase "A" (65), then add 4.',
    passcode: '422859',
    hints: [
      'Binary 00101010 = 32 + 8 + 2. The 2nd perfect number sits between 20 and 30 (1+2+4+7+14).',
      'For Z: (360 ÷ 3) − 65 + 4 = 59. Put X, Y, and Z together as 6 digits with no hyphens.',
    ],
    points: 800,
    minPoints: 170,
    decayIntervalMinutes: 3,
    decayPenalty: 95,
    wrongAnswerPenalty: 20,
    successFact:
      'UNBELIEVABLE! You dismantled the Devil’s Advocate Vault under live pressure!',
  },

  // ======================= ERA 03 · FUTURE (4 MISSIONS) =======================
  {
    id: 'future-1',
    era: 'future',
    order: 9,
    title: 'The Automaton Nexus',
    subtitle: 'Campus Checkpoint · Zone 03',
    kind: 'campus_code',
    difficulty: 'standard',
    zoneLabel: 'Future Zone · Checkpoint',
    riddle: 'Two words: REBOOT CARD',
    passcode: 'NEURAL',
    hints: [
      'Search the Future Zone for a physical card or QR checkpoint tied to a reboot.',
      'Scan the QR or enter the code printed on the REBOOT CARD checkpoint.',
    ],
    points: 200,
    minPoints: 60,
    decayIntervalMinutes: 5,
    decayPenalty: 30,
    wrongAnswerPenalty: 0,
    successFact:
      'Neural handshake accepted! Deeper systems in the Future core await.',
  },
  {
    id: 'future-2',
    era: 'future',
    order: 10,
    title: 'Chronos Portal Override',
    subtitle: '5-Ring Orbital & 9-Stage Reactor Mini-Game',
    kind: 'minigame',
    difficulty: 'hard',
    miniGameId: 'future_quantum',
    zoneLabel: 'Future Zone · Chronos Terminal',
    riddle:
      'Stabilize the TimeVerse core! Align all 5 randomized orbital rings to 0° North, then survive all 9 progressive stages of the 9-light Reactor sequence. Every attempt is freshly randomized — no timer, but mistakes cost points!',
    passcode: 'CHRONOS',
    hints: [
      'Tap each of the 5 orbital ring buttons until every notch snaps to 12 o’clock (0°) and glows emerald green.',
      'In Phase 2, watch each light flash one at a time and repeat the growing sequence across all 9 stages. Closing the modal re-randomizes the sequence!',
    ],
    points: 380,
    minPoints: 380,
    decayIntervalMinutes: 0,
    decayPenalty: 0,
    wrongAnswerPenalty: 10,
    successFact:
      'Portal core stabilized across all 9 reactor stages! Ready for raw machine-code decryption?',
  },
  {
    id: 'future-3',
    era: 'future',
    order: 11,
    title: 'Turing’s Hex Transmission',
    subtitle: 'Hex-to-ASCII Cyber Decryption',
    kind: 'campus_code',
    difficulty: 'hard',
    zoneLabel: 'Future Zone · AI & Future Tech Showcase',
    riddle:
      'An autonomous GUtech drone intercepted an 8-byte hexadecimal transmission from the future:\n4F  4D  41  4E  32  30  34  30\nTranslate every hexadecimal byte into its exact ASCII character (no spaces) to unlock Oman’s futuristic blueprint.',
    passcode: 'OMAN2040',
    hints: [
      'In ASCII hex, 41 = A, 4D = M, 4E = N, 4F = O. Meanwhile 30 = "0", 32 = "2", 34 = "4".',
      'Think of Oman’s landmark national future vision — 4 uppercase letters followed by 4 digits.',
    ],
    points: 480,
    minPoints: 120,
    decayIntervalMinutes: 2,
    decayPenalty: 65,
    wrongAnswerPenalty: 15,
    successFact:
      'Transmission decoded: OMAN2040! One ultimate Nightmare cipher remains.',
  },
  {
    id: 'future-4',
    era: 'future',
    order: 12,
    title: 'The TimeVerse Meta-Vault',
    subtitle: 'Final Boss · 3-Era Audio Morse & UV Protocol',
    kind: 'campus_code',
    difficulty: 'nightmare',
    zoneLabel: 'Future Zone · Singularity Apex Lock',
    riddle:
      'THE FINAL BOSS. Only squads who survived all 3 Eras can crack the Master Vault:\n• PAST MEMORY: Recall the whole-number MHz frequency locked on the TimeVision Radio.\n• FUTURE COUNT: Count the total number of missions in the Future Era.\n• FUTURE SIGNAL: Listen to the 2099 Morse Code audio below and decode the 6-letter word.\nCombine all three using the UV Assembly Protocol below.',
    morseAudioWord: 'CHRONO',
    uvRuleLabel: 'PRESS & HOLD TO SCAN UV ASSEMBLY PROTOCOL',
    uvHiddenRule:
      'FINAL VAULT ASSEMBLY: Multiply the Past whole-number MHz by the number of missions in the Future Era, then immediately attach the decoded 6-letter Morse word written BACKWARDS (no spaces).',
    passcode: '392ONORHC',
    hints: [
      'Past Radio locks at 98.4 MHz (use 98). There are 4 missions in the Future Era. Hold the UV Assembly Protocol to see how to combine them with the Morse audio.',
      '98 × 4 = 392. The 6-letter Morse audio starts with C (-.-.) and H (....) — a Greek root word for Time. Write those 6 letters backwards right after 392.',
    ],
    points: 900,
    minPoints: 180,
    decayIntervalMinutes: 3,
    decayPenalty: 110,
    wrongAnswerPenalty: 20,
    successFact:
      'TIMEVERSE META-VAULT CONQUERED! You mastered all three eras, decoded live Morse audio, and earned legendary Debate Club status.',
  },
];

export const SNOONU_TICKET_STEPS = [
  'Open the Snoonu app',
  'Tap Snoonu City',
  'Find TimeVerse in Top 10 in Oman',
  'Tap Buy',
  'Add your Standard Ticket (1.000 OMR) & go to checkout',
  'Confirm & pay — see you in time!',
];

/** Clean slate — zero seeded teams */
export const SEEDED_DEMO_TEAMS: TeamRecord[] = [];
