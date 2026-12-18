import type { Kind } from './model.ts';

// What gacb sharing (src/gacb.ts, src/views/gacb/) needs to know about this app's data. The app does not offer sharing through gacb yet
// (a trip is one plan.json, not a file per kind), so this only has to satisfy the managed code. Edit it if sharing is added.
export interface KindInfo { label: string; tick?: string; fields: { field: string; valueType: 'boolean' | 'string' }[] }

export const GACB_KINDS: Record<Kind, KindInfo> = {
  stops: { label: 'Stops', fields: [{ field: 'name', valueType: 'string' }, { field: 'notes', valueType: 'string' }] },
  legs: { label: 'Legs', fields: [] },
  todos: { label: 'To-dos', tick: 'done', fields: [{ field: 'text', valueType: 'string' }, { field: 'done', valueType: 'boolean' }] },
};
