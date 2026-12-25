import obsidianPreviewImg from '../assets/images/ui_obsidian_command_1798177168206.jpg';
import daylightPreviewImg from '../assets/images/ui_swiss_daylight_1798177170320.jpg';
import sovereignPreviewImg from '../assets/images/ui_sovereign_slate_1798177170078.jpg';

import {
  DEFAULT_UI_THEME,
  isLightUiTheme,
  normalizeUiThemePreset,
  resolveConceptIdForPreset,
  type UiDesignConceptId,
  type UiThemePreset,
} from './uiThemePresets';

export { DEFAULT_UI_THEME, isLightUiTheme, normalizeUiThemePreset, resolveConceptIdForPreset };
export type { UiDesignConceptId, UiThemePreset };

export interface UiDesignConcept {
  id: UiDesignConceptId;
  number: string;
  preset: UiThemePreset;
  isLight: boolean;
  nameEn: string;
  nameKm: string;
  taglineEn: string;
  taglineKm: string;
  descriptionEn: string;
  descriptionKm: string;
  imageSrc: string;
  palette: Array<{ label: string; hex: string }>;
  highlightsEn: string[];
  highlightsKm: string[];
}

export const UI_DESIGN_CONCEPTS: UiDesignConcept[] = [
  {
    id: 'obsidian',
    number: '01',
    preset: 'obsidian',
    isLight: false,
    nameEn: 'Obsidian Command Grid',
    nameKm: 'ប្លង់ទី ០១ · Obsidian Command',
    taglineEn: 'Deep Carbon SOC · Emerald & Cyan Precision',
    taglineKm: 'ផ្ទៃងងឹតកាបូនជ្រៅ · ពណ៌បៃតង Emerald & Cyan',
    descriptionEn:
      'High-contrast carbon #090C12 canvas with crisp 1px architectural hairlines, restrained emerald AEGIS telemetry, and structured tabular data grids for 24/7 operations.',
    descriptionKm:
      'ប្លង់ផ្ទៃងងឹតកម្រិតប្រតិបត្តិការ (#090C12) មានបន្ទាត់គែមស្អាត 1px រចនាសម្ព័ន្ធ 4 ផ្នែកច្បាស់លាស់ និងពណ៌ Emerald/Cyan សម្រាប់តាមដាន 24/7 ដោយមិនចាំងភ្នែក។',
    imageSrc: obsidianPreviewImg,
    palette: [
      { label: 'Canvas', hex: '#090C12' },
      { label: 'Surface', hex: '#101622' },
      { label: 'Border', hex: '#1E293B' },
      { label: 'Accent', hex: '#10B981' },
    ],
    highlightsEn: [
      'Deep #090C12 OLED carbon background with 1px structural borders',
      '4-Pillar grouped command sidebar + AEGIS ZERO spotlight',
      'Tabular monospace metrics for incident & geo-telemetry tables',
    ],
    highlightsKm: [
      'ផ្ទៃងងឹត #090C12 កម្រិតច្បាស់ជាមួយស៊ុម 1px ស្អាតគ្មានភាពរញ៉េរញ៉ៃ',
      'ម៉ឺនុយរៀបចំជា 4 ក្រុមបច្ចេកទេស + AEGIS ZERO នៅផ្នែកលើ',
      'តួលេខ Tabular ត្រង់ជួរសម្រាប់តារាងតាមដាន និងផែនទី 3D',
    ],
  },
  {
    id: 'daylight',
    number: '02',
    preset: 'daylight',
    isLight: true,
    nameEn: 'Swiss Daylight Architecture',
    nameKm: 'ប្លង់ទី ០២ · Swiss Daylight (ពន្លឺថ្ងៃ)',
    taglineEn: 'Porcelain White · Slate Ink & Cobalt Blue',
    taglineKm: 'ផ្ទៃភ្លឺស្អាតបែបស្វីស · អក្សរច្បាស់ & ពណ៌ខៀវ Cobalt',
    descriptionEn:
      'Executive porcelain #F8FAFC light interface with pure #FFFFFF elevated panels, razor-sharp dark slate typography, and calm cobalt #0284C7 accents for bright offices.',
    descriptionKm:
      'ប្លង់ផ្ទៃភ្លឺស្អាតសម្រាប់ការិយាល័យពេលថ្ងៃ (#F8FAFC) ផ្ទៃកាតពណ៌សស្អាត អក្សរខ្មៅច្បាស់មុត និងប៊ូតុងពណ៌ខៀវ Cobalt (#0284C7) បែបក្រុមហ៊ុនអន្តរជាតិ។',
    imageSrc: daylightPreviewImg,
    palette: [
      { label: 'Canvas', hex: '#F8FAFC' },
      { label: 'Surface', hex: '#FFFFFF' },
      { label: 'Border', hex: '#E2E8F0' },
      { label: 'Accent', hex: '#0284C7' },
    ],
    highlightsEn: [
      'Architectural off-white canvas with crisp slate text contrast',
      'Pure flat surface hierarchy without murky glass washouts',
      'Keeps 3D Earth & tactical globes in crisp dark viewports',
    ],
    highlightsKm: [
      'ផ្ទៃពណ៌សស្អាតភ្លឺថ្លា កម្រិតកុងត្រាអក្សរច្បាស់ឥតខ្ចោះ',
      'រចនាសម្ព័ន្ធកាតស្អាត មិនស្រអាប់ ឬជាន់អក្សរលើគ្នា',
      'រក្សាផែនដី 3D Geo-IP ឱ្យងងឹតច្បាស់ស្អាតជានិច្ច',
    ],
  },
  {
    id: 'sovereign',
    number: '03',
    preset: 'sovereign',
    isLight: false,
    nameEn: 'Sovereign Slate Studio',
    nameKm: 'ប្លង់ទី ០៣ · Sovereign Slate Studio',
    taglineEn: 'Neutral Charcoal · Ice Cyan & Amber Markers',
    taglineKm: 'ផ្ទៃប្រផេះកាបូនទំនើប · ពណ៌ទឹកសមុទ្រ & មាស Amber',
    descriptionEn:
      'Precision neutral charcoal #111317 engineering studio aesthetic inspired by Linear, featuring balanced ice-blue actions and warm amber priority indicators.',
    descriptionKm:
      'ប្លង់វិស្វកម្មសន្តិសុខកម្រិតខ្ពស់ (#111317) រៀបចំតុល្យភាពបែប Linear ជាមួយពណ៌ទឹកសមុទ្រ Ice-Blue និងសញ្ញាអាទិភាពពណ៌មាស Amber។',
    imageSrc: sovereignPreviewImg,
    palette: [
      { label: 'Canvas', hex: '#111317' },
      { label: 'Surface', hex: '#181C24' },
      { label: 'Border', hex: '#282E3B' },
      { label: 'Accent', hex: '#38BDF8' },
    ],
    highlightsEn: [
      'Warm-neutral #111317 studio surface with low eye fatigue',
      'Ice-cyan focus highlights paired with crisp amber alerts',
      'Ideal for long terminal, repair & code-auditing sessions',
    ],
    highlightsKm: [
      'ផ្ទៃប្រផេះខ្មៅទន់ភ្នែក (#111317) កាត់បន្ថយពន្លឺពណ៌ខៀវ',
      'ពណ៌ Ice-Cyan សម្រាប់ការងារសកម្ម និង Amber សម្រាប់ការព្រមាន',
      'ស័ក្តិសមបំផុតសម្រាប់ការវិភាគកូដ ជួសជុល និងសវនកម្មយូរម៉ោង',
    ],
  },
];

export function resolveConceptForPreset(preset: UiThemePreset): UiDesignConcept {
  const id = resolveConceptIdForPreset(preset);
  return UI_DESIGN_CONCEPTS.find((concept) => concept.id === id) ?? UI_DESIGN_CONCEPTS[0];
}
