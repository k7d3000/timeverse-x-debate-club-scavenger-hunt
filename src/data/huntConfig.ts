import type { EraMetadata, SquadEmblemId, StationConfig, TeamRecord } from '../types/hunt';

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
  eventEndISO: '2026-12-16T21:00:00+04:00',
  debateCredit: 'A GUtech Debate Club Original',
  adminPin: import.meta.env.VITE_ADMIN_PIN || '2026',
};

export const SQUAD_EMBLEMS: { id: SquadEmblemId; label: string }[] = [
  { id: 'hourglass', label: 'Hourglass' },
  { id: 'debate', label: 'Debate' },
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
 * DEFAULT SCAVENGER HUNT STATIONS
 * Edit these directly in code OR update them live via the Organizer Admin Panel!
 */
export const DEFAULT_STATIONS: StationConfig[] = [
  {
    id: 'past-1',
    era: 'past',
    order: 1,
    title: 'The Baqala Time Capsule',
    subtitle: 'Campus Checkpoint · Zone 01',
    kind: 'campus_code',
    zoneLabel: 'Past Zone · Old-Style Baqala & Street Games',
    riddle:
      'Before one-tap delivery apps existed, we counted coins at a wooden counter for nostalgic snacks and classic soda. Track down the Old-Style Baqala in the Past Zone and spot the hidden 6-letter cassette tag taped near the counter.',
    passcode: 'REWIND',
    hints: [
      'Head toward the Retro & Nostalgia section near the classic cartoon and street games booths.',
      'Look for the TimeVerse Debate Club QR/sticker tag right beside the Old-Style Baqala menu board (Demo code: REWIND).',
    ],
    points: 200,
    successFact:
      'Artifact 01 recovered! Fun debate prompt: Did growing up before smartphones make childhood friendships stronger?',
  },
  {
    id: 'past-2',
    era: 'past',
    order: 2,
    title: 'TimeVision VHS Signal Lock',
    subtitle: 'Interactive Retro Mini-Game',
    kind: 'minigame',
    miniGameId: 'past_vhs',
    zoneLabel: 'Past Zone · Retro Arcade & Classic Photo Booth',
    riddle:
      'A corrupted TimeVision VHS tape from the 90s is jamming the portal to the Present! Tune the analog dial to clear the static and unlock 3 nostalgia trivia seals.',
    passcode: 'VHS90S',
    hints: [
      'Slowly sweep the frequency slider until the audio bars peak green around 98.4 MHz.',
      'For the nostalgia cartridge check, think SpaceToon classics, iconic retro consoles, and TimeVerse event details.',
    ],
    points: 250,
    successFact:
      'Signal locked! The Past Era stamp is permanently burned into your TimeVerse Passport.',
  },
  {
    id: 'present-1',
    era: 'present',
    order: 3,
    title: 'MDK Pit-Lane Checkpoint',
    subtitle: 'Campus Checkpoint · Zone 02',
    kind: 'campus_code',
    zoneLabel: 'Present Zone · MDK Racing & PS5 Arena',
    riddle:
      'Where tires spin, controllers clash in Overcooked 2, and the crowd lives strictly in the now. Find the Debate Club checkpoint marker near the MDK Racing / PS5 Free Play lane to claim the Present key.',
    passcode: 'DRIFT26',
    hints: [
      'Follow the sound of roaring engines and tournament hype in the Present Zone.',
      'Check the TimeVerse banner stand next to MDK Racing & PlayStation 5 free play (Demo code: DRIFT26).',
    ],
    points: 200,
    successFact:
      'Checkpoint cleared! Next up: prove your wit under pressure in the Debate Club Buzzer Battle.',
  },
  {
    id: 'present-2',
    era: 'present',
    order: 4,
    title: 'Buzzer Battle: Rhetoric Reflex',
    subtitle: 'Interactive Debate × Present Mini-Game',
    kind: 'minigame',
    miniGameId: 'present_buzzer',
    zoneLabel: 'Present Zone · Buzzer Battle Stage',
    riddle:
      'Step up to the GUtech Debate Club Buzzer! Beat the clock across 3 rapid-fire logic & modern-era challenge rounds to overload the Present beacon and unlock the Future.',
    passcode: 'BUZZER',
    hints: [
      'Read each quick argument carefully — spot the clean rebuttal or logical fallacy before the pink timer drains.',
      'You can retry as many times as you need with zero lockout penalty!',
    ],
    points: 250,
    successFact:
      'Order in the hall! You crushed the Buzzer Battle and earned the Present Era stamp.',
  },
  {
    id: 'future-1',
    era: 'future',
    order: 5,
    title: 'The Automaton Nexus',
    subtitle: 'Campus Checkpoint · Zone 03',
    kind: 'campus_code',
    zoneLabel: 'Future Zone · Robot Exhibition & VR Portal',
    riddle:
      'Steel limbs wave, headsets bend reality, and algorithms paint new worlds. Locate the glowing cyan cipher card stationed beside the Robot Exhibition & VR Gaming arena.',
    passcode: 'NEURAL',
    hints: [
      'Walk into the Future Zone where the Beat Saber VR rigs and Robot Exhibition are set up.',
      'Spot the cyan-bordered TimeVerse card at the Future Tech Showcase booth (Demo code: NEURAL).',
    ],
    points: 200,
    successFact:
      'Neural handshake accepted! One final override stands between your squad and TimeVerse mastery.',
  },
  {
    id: 'future-2',
    era: 'future',
    order: 6,
    title: 'Chronos Portal Override',
    subtitle: 'Interactive Future Mini-Game',
    kind: 'minigame',
    miniGameId: 'future_quantum',
    zoneLabel: 'Future Zone · Chronos Terminal',
    riddle:
      'Stabilize the TimeVerse core! Align the 3 drifting orbital rings to 0° North, then mirror the 4-pulse Quantum Node transmission to generate your Debate Club Victory Pass.',
    passcode: 'CHRONOS',
    hints: [
      'Tap each orbital ring button until all three notches snap to the top (12 o’clock) and turn emerald green.',
      'Watch the glowing cyan nodes flash in Phase 2, then tap them back in the exact same order.',
    ],
    points: 300,
    successFact:
      'Timeline stabilized! Head straight to the GUtech Debate Club Booth and flash your Victory Pass.',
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

export const SEEDED_DEMO_TEAMS: TeamRecord[] = [
  {
    id: 'demo-team-1',
    name: 'Chrono Orators',
    memberTag: '@gutech.alzahra',
    emblem: 'debate',
    startedAt: Date.now() - 1000 * 60 * 38,
    completedAt: Date.now() - 1000 * 60 * 14,
    completedStations: ['past-1', 'past-2', 'present-1', 'present-2', 'future-1', 'future-2'],
    hintsUsed: {},
    score: 1400,
    verificationCode: 'TV-DC-9A4K',
    prizeClaimed: true,
    isDemo: true,
  },
  {
    id: 'demo-team-2',
    name: 'VHS Drifters',
    memberTag: '@muscat_retro',
    emblem: 'cassette',
    startedAt: Date.now() - 1000 * 60 * 44,
    completedAt: Date.now() - 1000 * 60 * 15,
    completedStations: ['past-1', 'past-2', 'present-1', 'present-2', 'future-1', 'future-2'],
    hintsUsed: { 'present-1': 1 },
    score: 1375,
    verificationCode: 'TV-DC-3M7X',
    prizeClaimed: false,
    isDemo: true,
  },
  {
    id: 'demo-team-3',
    name: 'Quantum Falcons',
    memberTag: '@salim.eng',
    emblem: 'cyber',
    startedAt: Date.now() - 1000 * 60 * 27,
    completedAt: null,
    completedStations: ['past-1', 'past-2', 'present-1', 'present-2', 'future-1'],
    hintsUsed: { 'future-1': 1 },
    score: 1075,
    verificationCode: 'TV-DC-7Q2P',
    prizeClaimed: false,
    isDemo: true,
  },
  {
    id: 'demo-team-4',
    name: 'SpaceToon Legends',
    memberTag: '@noor.cs',
    emblem: 'gamepad',
    startedAt: Date.now() - 1000 * 60 * 19,
    completedAt: null,
    completedStations: ['past-1', 'past-2', 'present-1'],
    hintsUsed: {},
    score: 650,
    verificationCode: 'TV-DC-5R8N',
    prizeClaimed: false,
    isDemo: true,
  },
];
