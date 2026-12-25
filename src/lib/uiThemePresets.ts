export type UiThemePreset =
  | 'obsidian'
  | 'daylight'
  | 'sovereign'
  | 'space'
  | 'light'
  | 'contrast'
  | 'slate'
  | 'amber';

export type UiDesignConceptId = 'obsidian' | 'daylight' | 'sovereign';

export const DEFAULT_UI_THEME: UiThemePreset = 'obsidian';

export const UI_DESIGN_CONCEPT_IDS: UiDesignConceptId[] = ['obsidian', 'daylight', 'sovereign'];

export function normalizeUiThemePreset(raw: unknown): UiThemePreset {
  const valid: UiThemePreset[] = [
    'obsidian',
    'daylight',
    'sovereign',
    'space',
    'light',
    'contrast',
    'slate',
    'amber',
  ];
  if (typeof raw === 'string' && valid.includes(raw as UiThemePreset)) {
    return raw as UiThemePreset;
  }
  return DEFAULT_UI_THEME;
}

export function isLightUiTheme(preset: UiThemePreset): boolean {
  return preset === 'daylight' || preset === 'light';
}

export function resolveConceptIdForPreset(preset: UiThemePreset): UiDesignConceptId {
  if (preset === 'daylight' || preset === 'light') {
    return 'daylight';
  }
  if (preset === 'sovereign' || preset === 'slate' || preset === 'amber') {
    return 'sovereign';
  }
  return 'obsidian';
}
