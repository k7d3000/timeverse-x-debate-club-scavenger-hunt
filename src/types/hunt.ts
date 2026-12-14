export type EraId = 'past' | 'present' | 'future';

export type StationKind = 'campus_code' | 'minigame';

export type MiniGameId = 'past_vhs' | 'present_buzzer' | 'future_quantum';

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
  miniGameId?: MiniGameId;
  zoneLabel: string;
  riddle: string;
  passcode: string;
  hints: [string, string];
  points: number;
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
  score: number;
  verificationCode: string;
  prizeClaimed: boolean;
  gateUnlocked?: boolean;
  isDemo?: boolean;
}

export interface StationOverride {
  id: string;
  title?: string;
  zoneLabel?: string;
  riddle?: string;
  passcode?: string;
  points?: number;
  hints?: [string, string];
}
