import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_STATIONS, EVENT_INFO } from '../data/huntConfig';
import type {
  DeviceLockRecord,
  HuntLaunchMode,
  ProjectorScreenState,
  SquadEmblemId,
  StationConfig,
  StationOverride,
  TeamRecord,
} from '../types/hunt';

declare const __TIMEVERSE_SUPABASE_URL__: string;
declare const __TIMEVERSE_SUPABASE_ANON_KEY__: string;

const SUPABASE_URL = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  (typeof __TIMEVERSE_SUPABASE_URL__ !== 'undefined' ? __TIMEVERSE_SUPABASE_URL__ : '')
).trim();

const SUPABASE_ANON_KEY = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (typeof __TIMEVERSE_SUPABASE_ANON_KEY__ !== 'undefined' ? __TIMEVERSE_SUPABASE_ANON_KEY__ : '')
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabase: SupabaseClient | null = null;
if (isSupabaseConfigured && SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

const TEAMS_STORAGE_KEY = 'timeverse_hunt_teams_v2';
const ACTIVE_TEAM_STORAGE_KEY = 'timeverse_active_team_id_v2';
const OVERRIDES_STORAGE_KEY = 'timeverse_station_overrides_v1';
const REG_OPEN_STORAGE_KEY = 'timeverse_registration_open_v1';
const LAUNCH_MODE_STORAGE_KEY = 'timeverse_hunt_launch_mode_v1';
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

export function generateJoinCode(existingTeams: TeamRecord[] = []): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const taken = new Set(existingTeams.map((t) => (t.joinCode || '').toUpperCase()));
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!taken.has(code)) return code;
  }
  return `${chars[Math.floor(Math.random() * chars.length)]}${String(Date.now()).slice(-3)}`;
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
    // Automatically ignore stale pre-plate past-4 overrides (151305 / 4-digit year)
    if (station.id === 'past-4') {
      const ovCode = (ov.passcode || '').trim().toUpperCase();
      const ovRiddle = (ov.riddle || '').toLowerCase();
      const isStalePast4 =
        ovCode === '151305' ||
        ovRiddle.includes('4-digit year') ||
        ovRiddle.includes('display card');
      if (isStalePast4) {
        return station;
      }
    }
    // Automatically ignore stale pre-redesign future-4 overrides (PARADOX / old cipher / old CHRONO)
    if (station.id === 'future-4') {
      const ovCode = (ov.passcode || '').trim().toUpperCase();
      const ovRiddle = (ov.riddle || '').toLowerCase();
      const isStaleFuture4 =
        ovCode === 'PARADOX' ||
        ovCode === 'PARADOX9' ||
        ovCode === '392ONORHC' ||
        ovRiddle.includes('k z i z w l c') ||
        ovRiddle.includes('tusky meadows') ||
        ovRiddle.includes('atbash') ||
        ov.title === 'The Singularity Axiom';
      if (isStaleFuture4) {
        return station;
      }
    }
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

function normalizeTeam(raw: Partial<TeamRecord> & { id: string; name: string }): TeamRecord {
  const fallbackCode = (raw.verificationCode || raw.id || 'TV01')
    .replace(/[^A-Z0-9]/gi, '')
    .slice(-4)
    .toUpperCase()
    .padEnd(4, 'X');
  const joinCode =
    typeof raw.joinCode === 'string' && raw.joinCode.trim().length === 4
      ? raw.joinCode.trim().toUpperCase()
      : fallbackCode;
  const rawMembers = Array.isArray(raw.members)
    ? raw.members.filter((m): m is string => typeof m === 'string' && m.trim().length > 0).map((m) => m.trim())
    : [];
  const members =
    rawMembers.length > 0
      ? rawMembers.slice(0, EVENT_INFO.maxSquadSize)
      : [raw.memberTag?.trim() || `${raw.name} Captain`];

  return {
    id: raw.id,
    name: raw.name,
    memberTag: raw.memberTag || '',
    emblem: raw.emblem || 'hourglass',
    startedAt: Number(raw.startedAt) || Date.now(),
    completedAt: raw.completedAt ? Number(raw.completedAt) : null,
    completedStations: Array.isArray(raw.completedStations) ? raw.completedStations : [],
    hintsUsed: raw.hintsUsed && typeof raw.hintsUsed === 'object' ? raw.hintsUsed : {},
    stationStartedAt: raw.stationStartedAt || {},
    stationPointsEarned: raw.stationPointsEarned || {},
    score: Number(raw.score) || 0,
    verificationCode: raw.verificationCode || generateVerificationCode(),
    joinCode,
    members,
    prizeClaimed: Boolean(raw.prizeClaimed),
    gateUnlocked: Boolean(raw.gateUnlocked),
    isDemo: raw.isDemo,
  };
}

// ---------- Local fallback helpers ----------
function readLocalTeams(): TeamRecord[] {
  try {
    const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<TeamRecord> & { id: string; name: string }>;
    return Array.isArray(parsed) ? parsed.map(normalizeTeam) : [];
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

function readLocalHuntLaunchMode(): HuntLaunchMode {
  try {
    const raw = localStorage.getItem(LAUNCH_MODE_STORAGE_KEY);
    if (raw === 'auto' || raw === 'live' || raw === 'locked') return raw;
  } catch {
    // ignore
  }
  return 'auto';
}

function writeLocalHuntLaunchMode(mode: HuntLaunchMode) {
  try {
    localStorage.setItem(LAUNCH_MODE_STORAGE_KEY, mode);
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
  hints_used: Record<string, unknown>;
  score: number;
  verification_code: string;
  prize_claimed: boolean;
}

function fromSupabaseTeam(row: SupabaseTeamRow): TeamRecord {
  const rawMeta = row.hints_used && typeof row.hints_used === 'object' ? { ...row.hints_used } : {};
  const gateUnlocked = Boolean(rawMeta.__gate_unlocked);
  const joinCode = typeof rawMeta.__join_code === 'string' ? rawMeta.__join_code : undefined;
  const members = Array.isArray(rawMeta.__members)
    ? (rawMeta.__members as unknown[]).filter((m): m is string => typeof m === 'string')
    : undefined;
  const hintsUsed: Record<string, number> = {};
  const stationStartedAt: Record<string, number> = {};
  const stationPointsEarned: Record<string, number> = {};

  for (const [key, value] of Object.entries(rawMeta)) {
    if (key === '__gate_unlocked' || key === '__join_code' || key === '__members') continue;
    if (key.startsWith('__start_')) {
      stationStartedAt[key.slice(8)] = Number(value);
    } else if (key.startsWith('__pts_')) {
      stationPointsEarned[key.slice(6)] = Number(value);
    } else if (!key.startsWith('__')) {
      hintsUsed[key] = Number(value);
    }
  }

  return normalizeTeam({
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
    joinCode,
    members,
    prizeClaimed: Boolean(row.prize_claimed),
    gateUnlocked,
  });
}

function toSupabaseTeam(team: TeamRecord): SupabaseTeamRow {
  const metaPayload: Record<string, unknown> = { ...team.hintsUsed };
  if (team.gateUnlocked) {
    metaPayload.__gate_unlocked = 1;
  }
  if (team.joinCode) {
    metaPayload.__join_code = team.joinCode.toUpperCase();
  }
  if (Array.isArray(team.members) && team.members.length > 0) {
    metaPayload.__members = team.members.slice(0, EVENT_INFO.maxSquadSize);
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

const CLOUD_SYNCED_IDS_KEY = 'timeverse_cloud_synced_ids_v1';

function readCloudSyncedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(CLOUD_SYNCED_IDS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function markCloudSyncedId(teamId: string) {
  try {
    const set = readCloudSyncedIds();
    set.add(teamId);
    localStorage.setItem(CLOUD_SYNCED_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

// ---------- Public Store API ----------
export async function fetchTeams(): Promise<TeamRecord[]> {
  if (supabase) {
    const { data, error } = await supabase.from('teams').select('*');
    if (!error && data) {
      const remoteTeams = (data as SupabaseTeamRow[]).map(fromSupabaseTeam);
      const remoteIds = new Set(remoteTeams.map((t) => t.id));
      const syncedIds = readCloudSyncedIds();

      // Mark all teams currently in Supabase as synced
      for (const id of remoteIds) {
        if (!syncedIds.has(id)) markCloudSyncedId(id);
      }

      // Auto-rescue: if this phone created/played a squad locally BEFORE the Supabase table existed,
      // seamlessly upload it to Supabase once so players keep 100% of their progress and appear on the leaderboard!
      const localTeams = readLocalTeams();
      const unsyncedLocal = localTeams.filter((lt) => !remoteIds.has(lt.id) && !syncedIds.has(lt.id));
      if (unsyncedLocal.length > 0) {
        for (const lt of unsyncedLocal) {
          const { error: upErr } = await supabase.from('teams').upsert(toSupabaseTeam(lt));
          if (!upErr) {
            markCloudSyncedId(lt.id);
            remoteTeams.push(lt);
            remoteIds.add(lt.id);
          }
        }
      }

      return sortTeamsForLeaderboard(remoteTeams);
    }
  }
  return sortTeamsForLeaderboard(readLocalTeams());
}

function mergeTeamWithRemote(remote: TeamRecord, incoming: TeamRecord): TeamRecord {
  const completedSet = new Set<string>([...remote.completedStations, ...incoming.completedStations]);
  const completedStations = Array.from(completedSet);

  const stationPointsEarned: Record<string, number> = {
    ...(remote.stationPointsEarned || {}),
    ...(incoming.stationPointsEarned || {}),
  };

  const stationStartedAt: Record<string, number> = { ...(remote.stationStartedAt || {}) };
  for (const [k, ts] of Object.entries(incoming.stationStartedAt || {})) {
    stationStartedAt[k] = stationStartedAt[k] ? Math.min(stationStartedAt[k], ts) : ts;
  }

  const hintsUsed: Record<string, number> = { ...(remote.hintsUsed || {}) };
  for (const [k, count] of Object.entries(incoming.hintsUsed || {})) {
    hintsUsed[k] = Math.max(hintsUsed[k] || 0, count);
  }

  // Preserve all teammates from both remote and incoming without duplicates
  const memberSet = new Set<string>();
  const members: string[] = [];
  for (const m of [...(remote.members || []), ...(incoming.members || [])]) {
    const clean = m.trim();
    const key = clean.toLowerCase();
    if (clean && !memberSet.has(key) && members.length < EVENT_INFO.maxSquadSize) {
      memberSet.add(key);
      members.push(clean);
    }
  }

  // Reconcile score cleanly: start from incoming.score, add points for any station solved on remote
  // that incoming didn't have yet, and prevent double-counting if remote already solved a station
  // that incoming just tried to solve simultaneously.
  let mergedScore = incoming.score;
  const incomingHas = new Set(incoming.completedStations);
  const remoteHas = new Set(remote.completedStations);
  for (const stId of remote.completedStations) {
    if (!incomingHas.has(stId)) {
      mergedScore += remote.stationPointsEarned?.[stId] ?? 0;
    }
  }
  // If remote already had a higher score due to earlier teammate activity and no new stations were added by incoming
  const incomingAddedStation = incoming.completedStations.some((id) => !remoteHas.has(id));
  if (!incomingAddedStation && remote.score > mergedScore && incoming.score >= remote.score) {
    mergedScore = remote.score;
  }

  const completedAt =
    incoming.completedAt && remote.completedAt
      ? Math.min(incoming.completedAt, remote.completedAt)
      : incoming.completedAt || remote.completedAt || null;

  return normalizeTeam({
    ...remote,
    ...incoming,
    completedStations,
    stationPointsEarned,
    stationStartedAt,
    hintsUsed,
    members,
    score: Math.max(0, mergedScore),
    gateUnlocked: Boolean(remote.gateUnlocked || incoming.gateUnlocked),
    completedAt,
    joinCode: remote.joinCode || incoming.joinCode,
    verificationCode: remote.verificationCode || incoming.verificationCode,
  });
}

export async function upsertTeam(team: TeamRecord): Promise<TeamRecord> {
  let clean = normalizeTeam(team);

  if (supabase) {
    // Conflict-free merge with latest server state so teammates solving in parallel never clobber each other
    const { data: existingRemote, error: fetchErr } = await supabase
      .from('teams')
      .select('*')
      .eq('id', clean.id)
      .maybeSingle();

    if (!fetchErr && existingRemote) {
      clean = mergeTeamWithRemote(fromSupabaseTeam(existingRemote as SupabaseTeamRow), clean);
    }

    const { error } = await supabase.from('teams').upsert(toSupabaseTeam(clean));
    if (!error) {
      markCloudSyncedId(clean.id);
    }
  }

  // Always keep local copy updated as backup
  const existing = readLocalTeams();
  const idx = existing.findIndex((t) => t.id === clean.id);
  const next = idx >= 0 ? existing.map((t) => (t.id === clean.id ? clean : t)) : [...existing, clean];
  writeLocalTeams(next);

  return clean;
}

export async function joinTeamByCode(
  codeInput: string,
  playerName: string
): Promise<{ ok: true; team: TeamRecord } | { ok: false; error: string }> {
  const cleanedRaw = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const normalizedCode = cleanedRaw.length > 4 ? cleanedRaw.slice(-4) : cleanedRaw;
  if (normalizedCode.length !== 4) {
    return { ok: false, error: 'Enter the exact 4-character squad join code (e.g., K7M4).' };
  }

  const latestTeams = await fetchTeams();
  const target = latestTeams.find((t) => {
    const jc = (t.joinCode || '').trim().toUpperCase();
    const vcSuffix = (t.verificationCode || '').replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase();
    return jc === normalizedCode || vcSuffix === normalizedCode;
  });
  if (!target) {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: `Cloud database sync is not connected yet (running in single-device mode), so code "${normalizedCode}" from another phone cannot be found. Organizer: connect Supabase in Vercel Environment Variables.`,
      };
    }
    return {
      ok: false,
      error: `No squad found with join code "${normalizedCode}". Double-check the 4 characters with your captain!`,
    };
  }

  const existingMembers = target.members || [];
  if (existingMembers.length >= EVENT_INFO.maxSquadSize) {
    return {
      ok: false,
      error: `Squad "${target.name}" is already full (${EVENT_INFO.maxSquadSize}/${EVENT_INFO.maxSquadSize} players max)!`,
    };
  }

  const cleanPlayer = playerName.trim() || `Player ${existingMembers.length + 1}`;
  const updated: TeamRecord = {
    ...target,
    members: [...existingMembers, cleanPlayer],
  };

  const saved = await upsertTeam(updated);
  return { ok: true, team: saved };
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

export interface EventControlSettings {
  registrationOpen: boolean;
  huntLaunchMode: HuntLaunchMode;
}

export async function fetchEventSettings(): Promise<EventControlSettings> {
  if (supabase) {
    const { data, error } = await supabase
      .from('station_overrides')
      .select('payload')
      .eq('id', SETTINGS_ROW_ID)
      .maybeSingle();
    if (!error && data && data.payload) {
      const p = data.payload as { registrationOpen?: boolean; huntLaunchMode?: string };
      const mode: HuntLaunchMode =
        p.huntLaunchMode === 'live' || p.huntLaunchMode === 'locked' || p.huntLaunchMode === 'auto'
          ? p.huntLaunchMode
          : 'auto';
      return {
        registrationOpen:
          typeof p.registrationOpen === 'boolean'
            ? p.registrationOpen
            : EVENT_INFO.registrationOpenByDefault,
        huntLaunchMode: mode,
      };
    }
  }
  return {
    registrationOpen: readLocalRegistrationOpen(),
    huntLaunchMode: readLocalHuntLaunchMode(),
  };
}

export async function saveEventSettings(settings: EventControlSettings): Promise<void> {
  if (supabase) {
    await supabase.from('station_overrides').upsert({
      id: SETTINGS_ROW_ID,
      payload: {
        registrationOpen: settings.registrationOpen,
        huntLaunchMode: settings.huntLaunchMode,
      },
    });
  }
  writeLocalRegistrationOpen(settings.registrationOpen);
  writeLocalHuntLaunchMode(settings.huntLaunchMode);
}

export async function fetchRegistrationOpen(): Promise<boolean> {
  const s = await fetchEventSettings();
  return s.registrationOpen;
}

export async function saveRegistrationOpen(open: boolean): Promise<void> {
  const current = await fetchEventSettings();
  await saveEventSettings({ ...current, registrationOpen: open });
}

function readLocalProjectorState(): ProjectorScreenState {
  try {
    const raw = localStorage.getItem(PROJECTOR_STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProjectorScreenState>;
      const scene =
        parsed.scene === 'qr_poster' ||
        parsed.scene === 'eras' ||
        parsed.scene === 'hype_register' ||
        parsed.scene === 'leaderboard'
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
        p.scene === 'qr_poster' ||
        p.scene === 'eras' ||
        p.scene === 'hype_register' ||
        p.scene === 'leaderboard'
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

    // Reliable mobile polling fallback (4s) + resume-on-focus so teammates stay 100% synced
    // even when mobile browsers pause WebSockets in the background
    const pollId = window.setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        onChange();
      }
    }, 4000);
    cleanups.push(() => window.clearInterval(pollId));

    const visHandler = () => {
      if (!document.hidden) onChange();
    };
    document.addEventListener('visibilitychange', visHandler);
    cleanups.push(() => document.removeEventListener('visibilitychange', visHandler));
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
      e.key === LAUNCH_MODE_STORAGE_KEY ||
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
