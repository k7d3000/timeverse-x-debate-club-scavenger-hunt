export type EraId = 'past' | 'present' | 'future';

export type StationKind = 'campus_code' | 'minigame';

export type MiniGameId = 'past_vhs' | 'present_buzzer' | 'future_quantum';

export type DifficultyTier = 'standard' | 'hard' | 'nightmare';

export type SquadEmblemId =
  | 'hourglass'
  | 'debate'
  | 'cassette'
  | 'gamepad'
  | 'cyber'
  | 'compass';

export interface StationConfig {
  id: string;
  era: EraId;
  order: number;
  title: string;
  subtitle: string;
  kind: StationKind;
  difficulty: DifficultyTier;
  miniGameId?: MiniGameId;
  zoneLabel: string;
  riddle: string;
  passcode: string;
  hints: [string, string];
  /** Maximum points earned if solved within the first time window */
  points: number;
  /** Guaranteed floor points even if a squad takes a very long time */
  minPoints: number;
  /** Minutes per decay tier after starting this specific mission */
  decayIntervalMinutes: number;
  /** Points deducted each time a full decayIntervalMinutes passes */
  decayPenalty: number;
  /** Small point penalty per wrong answer on non-physical on-screen puzzles (0 for physical booths) */
  wrongAnswerPenalty?: number;
  /** Optional press-and-hold UV ink override that hides the true rule from static screenshots/AI */
  uvRuleLabel?: string;
  uvHiddenRule?: string;
  /** Optional Web Audio Morse Code transmission word (audio only, never shown as text) */
  morseAudioWord?: string;
  successFact: string;
}

export interface EraMetadata {
  id: EraId;
  code: string;
  label: string;
  tagline: string;
  shortDesc: string;
  activities: string[];
  gamingPlay: string[];
  gamingTournament: string;
  gamingMcGame?: string;
}

export interface TeamRecord {
  id: string;
  name: string;
  memberTag: string;
  emblem: SquadEmblemId;
  startedAt: number;
  completedAt: number | null;
  completedStations: string[];
  hintsUsed: Record<string, number>; // stationId -> count (0, 1, 2)
  /** Timestamp (ms) when the squad started each specific mission */
  stationStartedAt?: Record<string, number>;
  /** Exact points awarded for each solved station after time decay */
  stationPointsEarned?: Record<string, number>;
  score: number;
  verificationCode: string;
  /** 4-character random uppercase join code so up to 4 teammates can join the same squad */
  joinCode: string;
  /** Display names of squad members (min 1, max 4) */
  members: string[];
  prizeClaimed: boolean;
  gateUnlocked?: boolean;
  isDemo?: boolean;
}

export type HuntLaunchMode = 'auto' | 'live' | 'locked';

export interface StationOverride {
  id: string;
  title?: string;
  zoneLabel?: string;
  riddle?: string;
  passcode?: string;
  points?: number;
  minPoints?: number;
  decayIntervalMinutes?: number;
  decayPenalty?: number;
  hints?: [string, string];
}

export interface DeviceLockRecord {
  teamId: string;
  teamName: string;
  lockedAt: number;
}

export type ProjectorScene = 'leaderboard' | 'hype_register' | 'qr_poster' | 'eras';

export interface ProjectorScreenState {
  scene: ProjectorScene;
  bannerText: string;
  updatedAt: number;
}
