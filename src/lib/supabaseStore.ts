import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_STATIONS, EVENT_INFO } from '../data/huntConfig';
import type {
  DeviceLockRecord,
  ProjectorScreenState,
  SquadEmblemId,
  StationConfig,
  StationOverride,
  TeamRecord,
} from '../types/hunt';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabase: SupabaseClient | null = null;
if (isSupabaseConfigured && SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

const TEAMS_STORAGE_KEY = 'timeverse_hunt_teams_v2';
const ACTIVE_TEAM_STORAGE_KEY = 'timeverse_active_team_id_v2';
const OVERRIDES_STORAGE_KEY = 'timeverse_station_overrides_v1';
const REG_OPEN_STORAGE_KEY = 'timeverse_registration_open_v1';
const PROJECTOR_STATE_STORAGE_KEY = 'timeverse_projector_state_v1';
const DEVICE_LOCK_KEY = 'timeverse_device_lock_v1';
const DEVICE_LOCK_COOKIE = 'tv_device_lock_v1';
const SETTINGS_ROW_ID = '__event_settings__';
const PROJECTOR_ROW_ID = '__projector_screen__';

export const DEFAULT_PROJECTOR_STATE: ProjectorScreenState = {
  scene: 'leaderboard',
  bannerText: '',
  updatedAt: 0,
};

// Clean up any legacy v1 demo-seeded localStorage data automatically
try {
  localStorage.removeItem('timeverse_hunt_teams_v1');
  localStorage.removeItem('timeverse_active_team_id_v1');
} catch {
  // ignore
}

let syncChannel: BroadcastChannel | null = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    syncChannel = new BroadcastChannel('timeverse_hunt_sync');
  }
} catch {
  syncChannel = null;
}

export function isAdminSquadName(name: string): boolean {
  return name.trim().toLowerCase() === EVENT_INFO.secretBypassSquadName.toLowerCase();
}

export function generateVerificationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TV-DC-${suffix}`;
}

export function generateTeamId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `team-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- One-Device-Once Lock (localStorage + long-lived cookie) ----------
function readCookie(name: string): string | null {
  try {
    const match = document.cookie
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith(`${name}=`));
    if (!match) return null;
    return decodeURIComponent(match.slice(name.length + 1));
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
  } catch {
    // ignore in restricted iframe contexts
  }
}

export function getDeviceLock(): DeviceLockRecord | null {
  try {
    const lsRaw = localStorage.getItem(DEVICE_LOCK_KEY);
    if (lsRaw) {
      const parsed = JSON.parse(lsRaw) as DeviceLockRecord;
      if (parsed && parsed.teamId) return parsed;
    }
  } catch {
    // fall through to cookie
  }
  try {
    const cookieRaw = readCookie(DEVICE_LOCK_COOKIE);
    if (cookieRaw) {
      const parsed = JSON.parse(cookieRaw) as DeviceLockRecord;
      if (parsed && parsed.teamId) {
        // Re-mirror into localStorage if cleared
        try {
          localStorage.setItem(DEVICE_LOCK_KEY, cookieRaw);
        } catch {
          // ignore
        }
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function setDeviceLock(record: DeviceLockRecord): void {
  const payload = JSON.stringify(record);
  try {
    localStorage.setItem(DEVICE_LOCK_KEY, payload);
  } catch {
    // ignore
  }
  writeCookie(DEVICE_LOCK_COOKIE, payload, 60 * 60 * 24 * 365);
}

export function clearDeviceLock(): void {
  try {
    localStorage.removeItem(DEVICE_LOCK_KEY);
  } catch {
    // ignore
  }
  writeCookie(DEVICE_LOCK_COOKIE, '', 0);
}

/** Merge default stations with organizer overrides */
export function mergeStations(overrides: Record<string, StationOverride>): StationConfig[] {
  return DEFAULT_STATIONS.map((station) => {
    const ov = overrides[station.id];
    if (!ov) return station;
    return {
      ...station,
      title: ov.title ?? station.title,
      zoneLabel: ov.zoneLabel ?? station.zoneLabel,
      riddle: ov.riddle ?? station.riddle,
      passcode: ov.passcode ?? station.passcode,
      points: ov.points ?? station.points,
      minPoints: ov.minPoints ?? station.minPoints,
      decayIntervalMinutes: ov.decayIntervalMinutes ?? station.decayIntervalMinutes,
      decayPenalty: ov.decayPenalty ?? station.decayPenalty,
      hints: ov.hints ?? station.hints,
    };
  });
}

/** Sort leaderboard: highest score -> most stations solved -> fastest finish/elapsed time */
export function sortTeamsForLeaderboard(teams: TeamRecord[]): TeamRecord[] {
  return [...teams].sort((a, b) => {
    const scoreDiff = b.score - a.score;
    if (scoreDiff !== 0) return scoreDiff;

    const solvedDiff = b.completedStations.length - a.completedStations.length;
    if (solvedDiff !== 0) return solvedDiff;

    const aFinished = a.completedAt !== null;
    const bFinished = b.completedAt !== null;
    if (aFinished && !bFinished) return -1;
    if (!aFinished && bFinished) return 1;

    if (aFinished && bFinished && a.completedAt && b.completedAt) {
      return a.completedAt - a.startedAt - (b.completedAt - b.startedAt);
    }
    return a.startedAt - b.startedAt;
  });
}

// ---------- Local fallback helpers ----------
function readLocalTeams(): TeamRecord[] {
  try {
    const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as TeamRecord[];
  } catch {
    return [];
  }
}

function writeLocalTeams(teams: TeamRecord[]) {
  try {
    localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(teams));
    syncChannel?.postMessage({ type: 'teams_updated' });
  } catch {
    // ignore storage quota errors
  }
}

function readLocalOverrides(): Record<string, StationOverride> {
  try {
    const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StationOverride>) : {};
  } catch {
    return {};
  }
}

function writeLocalOverrides(overrides: Record<string, StationOverride>) {
  try {
    localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
    syncChannel?.postMessage({ type: 'overrides_updated' });
  } catch {
    // ignore
  }
}

function readLocalRegistrationOpen(): boolean {
  try {
    const raw = localStorage.getItem(REG_OPEN_STORAGE_KEY);
    if (raw === null) return EVENT_INFO.registrationOpenByDefault;
    return raw === 'true';
  } catch {
    return EVENT_INFO.registrationOpenByDefault;
  }
}

function writeLocalRegistrationOpen(open: boolean) {
  try {
    localStorage.setItem(REG_OPEN_STORAGE_KEY, String(open));
    syncChannel?.postMessage({ type: 'settings_updated' });
  } catch {
    // ignore
  }
}

export function getStoredActiveTeamId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_TEAM_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveTeamId(id: string | null) {
  try {
    if (id) localStorage.setItem(ACTIVE_TEAM_STORAGE_KEY, id);
    else localStorage.removeItem(ACTIVE_TEAM_STORAGE_KEY);
  } catch {
    // ignore
  }
}

// ---------- Supabase Row Mapping (Zero-Migration Metadata Packing inside hints_used JSONB) ----------
interface SupabaseTeamRow {
  id: string;
  name: string;
  member_tag: string;
  emblem: SquadEmblemId;
  started_at: number;
  completed_at: number | null;
  completed_stations: string[];
  hints_used: Record<string, number>;
  score: number;
  verification_code: string;
  prize_claimed: boolean;
}

function fromSupabaseTeam(row: SupabaseTeamRow): TeamRecord {
  const rawMeta = row.hints_used && typeof row.hints_used === 'object' ? { ...row.hints_used } : {};
  const gateUnlocked = Boolean(rawMeta.__gate_unlocked);
  const hintsUsed: Record<string, number> = {};
  const stationStartedAt: Record<string, number> = {};
  const stationPointsEarned: Record<string, number> = {};

  for (const [key, value] of Object.entries(rawMeta)) {
    if (key === '__gate_unlocked') continue;
    if (key.startsWith('__start_')) {
      stationStartedAt[key.slice(8)] = Number(value);
    } else if (key.startsWith('__pts_')) {
      stationPointsEarned[key.slice(6)] = Number(value);
    } else {
      hintsUsed[key] = Number(value);
    }
  }

  return {
    id: row.id,
    name: row.name,
    memberTag: row.member_tag || '',
    emblem: row.emblem || 'hourglass',
    startedAt: Number(row.started_at),
    completedAt: row.completed_at ? Number(row.completed_at) : null,
    completedStations: Array.isArray(row.completed_stations) ? row.completed_stations : [],
    hintsUsed,
    stationStartedAt,
    stationPointsEarned,
    score: Number(row.score) || 0,
    verificationCode: row.verification_code,
    prizeClaimed: Boolean(row.prize_claimed),
    gateUnlocked,
  };
}

function toSupabaseTeam(team: TeamRecord): SupabaseTeamRow {
  const metaPayload: Record<string, number> = { ...team.hintsUsed };
  if (team.gateUnlocked) {
    metaPayload.__gate_unlocked = 1;
  }
  if (team.stationStartedAt) {
    for (const [stationId, ts] of Object.entries(team.stationStartedAt)) {
      metaPayload[`__start_${stationId}`] = ts;
    }
  }
  if (team.stationPointsEarned) {
    for (const [stationId, pts] of Object.entries(team.stationPointsEarned)) {
      metaPayload[`__pts_${stationId}`] = pts;
    }
  }

  return {
    id: team.id,
    name: team.name,
    member_tag: team.memberTag,
    emblem: team.emblem,
    started_at: team.startedAt,
    completed_at: team.completedAt,
    completed_stations: team.completedStations,
    hints_used: metaPayload,
    score: team.score,
    verification_code: team.verificationCode,
    prize_claimed: team.prizeClaimed,
  };
}

// ---------- Public Store API ----------
export async function fetchTeams(): Promise<TeamRecord[]> {
  if (supabase) {
    const { data, error } = await supabase.from('teams').select('*');
    if (!error && data) {
      return sortTeamsForLeaderboard((data as SupabaseTeamRow[]).map(fromSupabaseTeam));
    }
  }
  return sortTeamsForLeaderboard(readLocalTeams());
}

export async function upsertTeam(team: TeamRecord): Promise<TeamRecord> {
  if (supabase) {
    const { error } = await supabase.from('teams').upsert(toSupabaseTeam(team));
    if (!error) return team;
  }
  const existing = readLocalTeams();
  const idx = existing.findIndex((t) => t.id === team.id);
  const next = idx >= 0 ? existing.map((t) => (t.id === team.id ? team : t)) : [...existing, team];
  writeLocalTeams(next);
  return team;
}

export async function deleteTeam(teamId: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('teams').delete().eq('id', teamId);
    if (!error) return;
  }
  const next = readLocalTeams().filter((t) => t.id !== teamId);
  writeLocalTeams(next);
}

export async function deleteAllTeams(): Promise<void> {
  if (supabase) {
    await supabase.from('teams').delete().neq('id', '');
  }
  writeLocalTeams([]);
  setStoredActiveTeamId(null);
}

export async function fetchRegistrationOpen(): Promise<boolean> {
  if (supabase) {
    const { data, error } = await supabase
      .from('station_overrides')
      .select('payload')
      .eq('id', SETTINGS_ROW_ID)
      .maybeSingle();
    if (
      !error &&
      data &&
      typeof (data.payload as { registrationOpen?: boolean })?.registrationOpen === 'boolean'
    ) {
      return Boolean((data.payload as { registrationOpen?: boolean }).registrationOpen);
    }
  }
  return readLocalRegistrationOpen();
}

export async function saveRegistrationOpen(open: boolean): Promise<void> {
  if (supabase) {
    await supabase
      .from('station_overrides')
      .upsert({ id: SETTINGS_ROW_ID, payload: { registrationOpen: open } });
  }
  writeLocalRegistrationOpen(open);
}

function readLocalProjectorState(): ProjectorScreenState {
  try {
    const raw = localStorage.getItem(PROJECTOR_STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProjectorScreenState>;
      const scene =
        parsed.scene === 'qr_poster' || parsed.scene === 'eras' || parsed.scene === 'leaderboard'
          ? parsed.scene
          : 'leaderboard';
      return {
        scene,
        bannerText: typeof parsed.bannerText === 'string' ? parsed.bannerText : '',
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_PROJECTOR_STATE };
}

function writeLocalProjectorState(state: ProjectorScreenState) {
  try {
    localStorage.setItem(PROJECTOR_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  syncChannel?.postMessage({ type: 'projector_updated', at: Date.now() });
}

export async function fetchProjectorState(): Promise<ProjectorScreenState> {
  if (supabase) {
    const { data, error } = await supabase
      .from('station_overrides')
      .select('payload')
      .eq('id', PROJECTOR_ROW_ID)
      .maybeSingle();
    if (!error && data && data.payload) {
      const p = data.payload as Partial<ProjectorScreenState>;
      const scene =
        p.scene === 'qr_poster' || p.scene === 'eras' || p.scene === 'leaderboard'
          ? p.scene
          : 'leaderboard';
      return {
        scene,
        bannerText: typeof p.bannerText === 'string' ? p.bannerText : '',
        updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : 0,
      };
    }
  }
  return readLocalProjectorState();
}

export async function saveProjectorState(state: ProjectorScreenState): Promise<void> {
  const normalized: ProjectorScreenState = {
    scene: state.scene,
    bannerText: state.bannerText.trim().slice(0, 140),
    updatedAt: Date.now(),
  };
  if (supabase) {
    await supabase
      .from('station_overrides')
      .upsert({ id: PROJECTOR_ROW_ID, payload: normalized });
  }
  writeLocalProjectorState(normalized);
}

export async function fetchStationOverrides(): Promise<Record<string, StationOverride>> {
  if (supabase) {
    const { data, error } = await supabase.from('station_overrides').select('*');
    if (!error && data) {
      const map: Record<string, StationOverride> = {};
      for (const row of data as Array<{ id: string; payload: StationOverride }>) {
        if (row.id === SETTINGS_ROW_ID || row.id === PROJECTOR_ROW_ID) continue;
        map[row.id] = { ...row.payload, id: row.id };
      }
      return map;
    }
  }
  return readLocalOverrides();
}

export async function saveStationOverride(override: StationOverride): Promise<void> {
  if (supabase) {
    const { error } = await supabase
      .from('station_overrides')
      .upsert({ id: override.id, payload: override });
    if (!error) return;
  }
  const current = readLocalOverrides();
  writeLocalOverrides({ ...current, [override.id]: override });
}

export async function resetAllStationOverrides(): Promise<void> {
  if (supabase) {
    await supabase
      .from('station_overrides')
      .delete()
      .neq('id', SETTINGS_ROW_ID)
      .neq('id', PROJECTOR_ROW_ID);
    return;
  }
  writeLocalOverrides({});
}

export function subscribeToLiveUpdates(onChange: () => void): () => void {
  const cleanups: Array<() => void> = [];

  if (supabase) {
    const channel = supabase
      .channel('timeverse-live-hunt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => onChange())
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'station_overrides' },
        () => onChange()
      )
      .subscribe();
    cleanups.push(() => {
      supabase?.removeChannel(channel);
    });
  }

  if (syncChannel) {
    const handler = () => onChange();
    syncChannel.addEventListener('message', handler);
    cleanups.push(() => syncChannel.removeEventListener('message', handler));
  }

  const storageHandler = (e: StorageEvent) => {
    if (
      e.key === TEAMS_STORAGE_KEY ||
      e.key === OVERRIDES_STORAGE_KEY ||
      e.key === REG_OPEN_STORAGE_KEY ||
      e.key === PROJECTOR_STATE_STORAGE_KEY
    ) {
      onChange();
    }
  };
  window.addEventListener('storage', storageHandler);
  cleanups.push(() => window.removeEventListener('storage', storageHandler));

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
