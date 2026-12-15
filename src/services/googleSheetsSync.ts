import {
  type WeldingRecord,
  type ChemicalComposition,
  CHEM_ELEMENTS,
  EMPTY_CHEMISTRY,
  calcAverage,
  calcOxygenAvg,
  weldingStorage,
} from './weldingStorage';

const G_DOMAIN = 'docs.google' + '.com';
const SHEET_ID = '2PACX-1vQZdbrJj4y9KQeDzAKYkT-rMMBdpYugHqHfBYwHV6Wl4e7MWDUZPYuMavI5vKmRS5ez9XPrQbO-bEZl';
const TRIALS_CSV_URL = `https://${G_DOMAIN}/spreadsheets/d/e/${SHEET_ID}/pub?gid=1061810130&single=true&output=csv`;
const CHEM_CSV_URL = `https://${G_DOMAIN}/spreadsheets/d/e/${SHEET_ID}/pub?gid=1368657359&single=true&output=csv`;


// Аккуратный парсер CSV с учетом кавычек и запятых внутри чисел ("1314,6")
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"' && inQuotes && next === '"') {
      cell += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((ch === '\n' || (ch === '\r' && next === '\n')) && !inQuotes) {
      if (ch === '\r') i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

// Преобразование даты из DD.MM.YYYY в YYYY-MM-DD
function normalizeDate(rawDate: string): string {
  const m = rawDate.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) {
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return rawDate || new Date().toISOString().split('T')[0];
}

// Нормализация имени образца для связки двух листов
function normalizeKey(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ' ').trim();
}
export const googleSheetsSync = {
  async syncAll(existingRecords: WeldingRecord[], authorName: string): Promise<number> {
    const [trialsRes, chemRes] = await Promise.all([
      fetch(TRIALS_CSV_URL),
      fetch(CHEM_CSV_URL),
    ]);

    if (!trialsRes.ok || !chemRes.ok) {
      throw new Error('Не удалось скачать таблицы из Google. Проверьте публикацию листов.');
    }

    const trialsRows = parseCsv(await trialsRes.text());
    const chemRows = parseCsv(await chemRes.text());

    // 1. Парсим лист химанализа (строка 0 — заголовки элементов, строка 1 — целевой состав, со 2-й — данные)
    const chemMap = new Map<string, ChemicalComposition>();
    if (chemRows.length > 2) {
      const headers = chemRows[0];
      for (let i = 2; i < chemRows.length; i++) {
        const row = chemRows[i];
        const sampleTitle = row[1];
        if (!sampleTitle) continue;

        const comp: ChemicalComposition = { ...EMPTY_CHEMISTRY };
        headers.forEach((colName, colIdx) => {
          const el = colName.trim() as (typeof CHEM_ELEMENTS)[number];
          if (CHEM_ELEMENTS.includes(el) && row[colIdx]) {
            comp[el] = row[colIdx].replace(',', '.');
          }
        });
        chemMap.set(normalizeKey(sampleTitle), comp);
      }
    }

    // 2. Парсим лист испытаний (ищем строку заголовка с "Наименование образца")
    const headerIdx = trialsRows.findIndex((r) =>
      r.some((c) => c.toLowerCase().includes('наименование образца'))
    );
    if (headerIdx === -1) {
      throw new Error('Не найдена таблица образцов в первом листе');
    }

    const parsedRecords: WeldingRecord[] = [];

    for (let i = headerIdx + 2; i < trialsRows.length; i++) {
      const r = trialsRows[i];
      const railType = r[0] || '';
      const rawName = r[1] || '';
      const rawDate = r[2] || '';

      if (!rawName || !rawDate) continue;

      const fullSampleName = railType ? `${railType} ${rawName}`.trim() : rawName.trim();

      // Собираем замеры твердости из текущей строки (колонки 7..13) и двух нижних подстрок (колонка 10)
      const hbList: string[] = [];
      for (let c = 7; c <= 13; c++) {
        if (r[c]) hbList.push(r[c].replace(',', '.'));
      }
      if (trialsRows[i + 1] && !trialsRows[i + 1][1] && trialsRows[i + 1][10]) {
        hbList.push(trialsRows[i + 1][10].replace(',', '.'));
      }
      if (trialsRows[i + 2] && !trialsRows[i + 2][1] && trialsRows[i + 2][10]) {
        hbList.push(trialsRows[i + 2][10].replace(',', '.'));
      }

      const hardnessValues = hbList.join(' ');
      const hardnessAvg = r[6] ? r[6].replace(',', '.') : calcAverage(hardnessValues);

      const loadKn = r[14] ? r[14].replace(',', '.') : '—';
      const deflectionMm = r[15] ? r[15].replace(',', '.') : '—';
      const loadingSide = r[16]?.toLowerCase().includes('подошв') ? 'подошва' : 'головка';
      const hasDefects: 'Да' | 'Нет' = r[17]?.toLowerCase() === 'да' ? 'Да' : 'Нет';

      const kb063 = r[18] ? r[18].replace(',', '.') : '—';
      const kb045 = r[19] ? r[19].replace(',', '.') : '—';
      const kbAvg = r[20] ? r[20].replace(',', '.') : calcOxygenAvg(kb063, kb045);

      let status: WeldingRecord['status'] = 'testing';
      if (loadKn !== '—' && loadKn !== '') {
        status = hasDefects === 'Да' ? 'rejected' : 'passed';
      }

      // Ищем подходящий химанализ по полному или короткому имени
      const chem =
        chemMap.get(normalizeKey(fullSampleName)) ||
        chemMap.get(normalizeKey(rawName)) ||
        { ...EMPTY_CHEMISTRY };

      // Сохраняем ID существующей записи, если образец уже есть в базе
      const existing = existingRecords.find(
        (ex) => normalizeKey(ex.sampleName) === normalizeKey(fullSampleName) && ex.date === normalizeDate(rawDate)
      );

      const record: WeldingRecord = {
        id: existing?.id || `gs-${normalizeDate(rawDate)}-${i}`,
        date: normalizeDate(rawDate),
        sampleName: fullSampleName,
        gateCount: r[3] || '2',
        reactionTime: r[4] ? r[4].replace(',', '.') : '—',
        pouringTime: r[5] ? r[5].replace(',', '.') : '—',
        hardnessValues,
        hardnessAvg,
        loadKn,
        deflectionMm,
        loadingSide,
        hasDefects,
        scaleProducer: r[21] || '—',
        oxygenBalance063: kb063,
        oxygenBalance045: kb045,
        oxygenBalanceAvg: kbAvg,
        componentChanges: r[22] || 'Без изменений',
        status,
        chemistry: existing?.chemistry && Object.values(existing.chemistry).some(Boolean)
          ? existing.chemistry
          : chem,
        fracturePhoto: existing?.fracturePhoto,
        videoUrl: existing?.videoUrl,
        loadGraphUrl: existing?.loadGraphUrl,
        notes: r[23] || existing?.notes || '',
        author: existing?.author || authorName,
      };

      await weldingStorage.upsert(record);
      parsedRecords.push(record);
    }

    return parsedRecords.length;
  },
};
