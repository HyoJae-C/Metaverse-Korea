// The all-1/4 size (?scale=quarter): its streets and buildings are open data
// whose licences ask for a credit (OpenStreetMap and Overture: ODbL; Shi et
// al.: CC BY 4.0). A short line in the map's corner, and a row in Settings
// that opens the whole list (public/map-data.html). Loaded with the switch only.
import { createMapFill } from './map-fill.js';
import { localName, getLanguage, onLanguageChange } from '../core/i18n.js';

export const MAP_CREDIT = '© OpenStreetMap contributors, Overture Maps';
export const PAGE = 'map-data.html';
export const LABEL = {
  en: 'Map data', ko: '지도 자료', ja: '地図データ', zh: '地图数据', es: 'Datos del mapa', fr: 'Données cartographiques', vi: 'Dữ liệu bản đồ', id: 'Data peta', th: 'ข้อมูลแผนที่', pt: 'Dados do mapa', ar: 'بيانات الخريطة',
};

// seoul: the map's gu overview (its credit is drawn in the corner: ui/map-view.js).
// map, fill: the joined map and the filled-in city's folder, drawn on both maps (game/map-fill.js).
export function quarterCredits(seoul, map, fill, doc = document) {
  if (map) map.drawFill = createMapFill({ base: fill });
  if (seoul) { seoul.credit = MAP_CREDIT; for (const d of seoul.gu) d.open = true; } // (every gu can be walked: game/quarter-city.js)
  const terms = doc.querySelector('#settings-panel a.setting-row[href="terms.html"]');
  if (!terms) return null;
  const row = terms.cloneNode(true), label = row.querySelector('.setting-label');
  row.href = PAGE;
  row.id = 'map-data-link';
  row.firstElementChild.textContent = '🗺️';
  label.removeAttribute('data-i18n');
  const name = () => { label.textContent = localName(LABEL, getLanguage()); };
  name();
  onLanguageChange(name);
  terms.after(row);
  return row;
}
