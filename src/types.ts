export interface TransportOption {
  id: string;
  mode: string;
  duration: string;
  cost: string;
  notes: string;
  overnight: boolean;
  extraDays: number;
  booked?: boolean;
}

export interface Stop {
  id: string;
  name: string;
  lat: number | null;
  lng: number | null;
  nights: number;
  notes: string;
  days: string[];
  activeOut: string | null;
  country?: string;
  accom?: string;
  accomBooked?: boolean;
  updatedAt: number;
  deleted?: boolean;
}

export interface Leg {
  id: string;
  from: string;
  to: string;
  options: TransportOption[];
  chosen: string | null;
  updatedAt: number;
  deleted?: boolean;
}

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  due: string | null;
  updatedAt: number;
  deleted?: boolean;
}

export interface Plan {
  v: 1;
  start: string;
  end: string;
  metaUpdatedAt: number;
  startId: string;
  stops: Record<string, Stop>;
  legs: Record<string, Leg>;
  todos?: Record<string, Todo>;
}

export interface SyncConfig {
  token: string; // empty when signed in with an account: the access token then comes from the sign-in
  provider?: 'github' | 'gitlab' | 'codeberg'; // set when connected by sign-in
  viaGitHub?: boolean; // saved by older versions, the same as provider 'github'
  repo: string;
  branch: string;
  server?: string; // base address of a GitLab, Forgejo, Gitea or Codeberg server (https://codeberg.org); unset for GitHub
}

export interface TripMeta {
  id: string;
  name: string;
  path?: string;
  archived?: boolean;
}

export interface TripsState {
  active: string;
  list: TripMeta[];
}
