export interface ChemicalComposition {
  Al: string;
  C: string;
  Cr: string;
  Mn: string;
  Mo: string;
  Si: string;
  V: string;
  Cu: string;
  Nb: string;
  Ni: string;
  P: string;
  S: string;
  Sn: string;
  W: string;
  Co: string;
  Ti: string;
}

export type ChemElementKey = keyof ChemicalComposition;

export const CHEM_ELEMENTS: ChemElementKey[] = [
  'Al', 'C', 'Cr', 'Mn', 'Mo', 'Si', 'V', 'Cu',
  'Nb', 'Ni', 'P', 'S', 'Sn', 'W', 'Co', 'Ti'
];

export const CHEM_TARGETS: Partial<Record<ChemElementKey, { label: string; min?: number; max?: number }>> = {
  Al: { label: '0.07–0.2', min: 0.07, max: 0.2 },
  C: { label: '0.4–0.7', min: 0.4, max: 0.7 },
  Cr: { label: '0.2–0.8', min: 0.2, max: 0.8 },
  Mn: { label: '≤ 0.8', max: 0.8 },
  Mo: { label: '0.1–0.15', min: 0.1, max: 0.15 },
  Si: { label: '0.6–0.8', min: 0.6, max: 0.8 },
  V: { label: '0.10–0.15', min: 0.1, max: 0.15 },
  P: { label: '< 0.020', max: 0.01999 },
  S: { label: '< 0.020', max: 0.01999 },
};

export const EMPTY_CHEMISTRY: ChemicalComposition = {
  Al: '', C: '', Cr: '', Mn: '', Mo: '', Si: '', V: '', Cu: '',
  Nb: '', Ni: '', P: '', S: '', Sn: '', W: '', Co: '', Ti: ''
};

export const isChemOutOfRange = (el: ChemElementKey, rawValue: string): boolean => {
  const rule = CHEM_TARGETS[el];
  if (!rule || !rawValue || !rawValue.trim()) return false;

  const cleaned = rawValue.trim().replace(',', '.');
  if (cleaned.startsWith('>')) {
    const num = parseFloat(cleaned.slice(1));
    return !isNaN(num) && rule.max !== undefined ? num >= rule.max : false;
  }
  if (cleaned.startsWith('<')) {
    const num = parseFloat(cleaned.slice(1));
    return !isNaN(num) && rule.min !== undefined ? num <= rule.min : false;
  }

  const num = parseFloat(cleaned);
  if (isNaN(num)) return false;
  if (rule.min !== undefined && num < rule.min) return true;
  if (rule.max !== undefined && num > rule.max) return true;
  return false;
};

export interface WeldingRecord {
  id: string;
  date: string;
  sampleName: string;
  gateCount: string;
  reactionTime: string;
  pouringTime: string;
  hardnessValues: string;
  hardnessAvg: string;
  loadKn: string;
  deflectionMm: string;
  loadingSide: 'головка' | 'подошва';
  hasDefects: 'Да' | 'Нет';
  scaleProducer: string;
  oxygenBalance063: string;
  oxygenBalance045: string;
  oxygenBalanceAvg: string;
  componentChanges: string;
  status: 'passed' | 'testing' | 'rejected';
  chemistry: ChemicalComposition;
  fracturePhoto?: string;
  videoUrl?: string;
  loadGraphUrl?: string;
  notes: string;
  author: string;
}

export const calcAverage = (raw: string): string => {
  const nums = raw
    .replace(/,/g, '.')
    .split(/[\s;]+/)
    .map((n) => parseFloat(n))
    .filter((n) => !isNaN(n));
  if (nums.length === 0) return '—';
  const sum = nums.reduce((acc, v) => acc + v, 0);
  return (sum / nums.length).toFixed(1).replace(/\.0$/, '');
};

export const calcOxygenAvg = (v063: string, v045: string): string => {
  const n1 = parseFloat(v063.replace(',', '.'));
  const n2 = parseFloat(v045.replace(',', '.'));
  if (!isNaN(n1) && !isNaN(n2)) return ((n1 + n2) / 2).toFixed(2);
  if (!isNaN(n1)) return n1.toFixed(2);
  if (!isNaN(n2)) return n2.toFixed(2);
  return '—';
};

// Подключение к Supabase
const PROJECT_ID = 'xstveexcztldkxzdebwt';
const SUPABASE_REST_URL = `https://${PROJECT_ID}.supabase.co/rest/v1/welding_records`;
const SUPABASE_KEY = 'sb_publishable_mFkuyG_3AuX4vihQTQykNw_TZVKtzVF';

const headers = {
  'Content-Type': 'application/json',
  apikey: SUPABASE_KEY,
};


const INITIAL_RECORDS: WeldingRecord[] = [
  {
    id: 'sample-rt62-1',
    date: '2026-11-03',
    sampleName: 'РТ62 Т2180 1',
    gateCount: '2',
    reactionTime: '21',
    pouringTime: '8',
    hardnessValues: '248 278 213 228 245 268 238 247',
    hardnessAvg: '247',
    loadKn: '1101.6',
    deflectionMm: '9.8',
    loadingSide: 'головка',
    hasDefects: 'Да',
    scaleProducer: 'ЯМЗ',
    oxygenBalance063: '28.08',
    oxygenBalance045: '28.22',
    oxygenBalanceAvg: '28.15',
    componentChanges: 'Партия № 4',
    status: 'rejected',
    chemistry: {
      Al: '0.271', C: '0.55', Cr: '0.076', Mn: '0.945',
      Mo: '0.014', Si: '0.5', V: '0.071', Cu: '0.086',
      Nb: '0.007', Ni: '0.079', P: '0.014', S: '0.008',
      Sn: '0.011', W: '0.072', Co: '0.021', Ti: '< 0.001'
    },
    notes:
      'В маленькой полуформе по шейке просверлено отверстие под углом 70°, диаметром 14мм. Большая полуформа без изменений. Температура смеси увеличена до 2180°',
    author: 'Руслан Синцов',
  },
  {
    id: 'sample-r50-3',
    date: '2026-11-13',
    sampleName: 'Р50 Д(старт) 3',
    gateCount: '2',
    reactionTime: '26',
    pouringTime: '8',
    hardnessValues: '252 216 248 243 248 248 301',
    hardnessAvg: '252',
    loadKn: '1055',
    deflectionMm: '17.5',
    loadingSide: 'головка',
    hasDefects: 'Нет',
    scaleProducer: 'ЯМЗ',
    oxygenBalance063: '28.19',
    oxygenBalance045: '28.26',
    oxygenBalanceAvg: '28.23',
    componentChanges: 'Партия № 4',
    status: 'passed',
    chemistry: {
      Al: '0.136', C: '0.42', Cr: '0.239', Mn: '0.804',
      Mo: '0.012', Si: '0.54', V: '0.091', Cu: '0.086',
      Nb: '< 0.001', Ni: '0.087', P: '0.02', S: '0.01',
      Sn: '0.01', W: '0.062', Co: '0.017', Ti: '< 0.001'
    },
    notes: 'Рельсы Р50 подтверждение рецепта, компонент 10.5кг. Т=2098°С',
    author: 'Руслан Синцов',
  },
];

export const weldingStorage = {
  // Загрузка всех записей из Supabase (если база пустая — загружает 2 стартовых примера)
  async fetchAll(): Promise<WeldingRecord[]> {
    const res = await fetch(`${SUPABASE_REST_URL}?select=id,data&order=created_at.desc`, {
      method: 'GET',
      headers,
    });

    if (!res.ok) {
      throw new Error(`Ошибка загрузки из базы: ${res.status}`);
    }

    const rows: Array<{ id: string; data: WeldingRecord }> = await res.json();
    if (rows.length === 0) {
      for (const item of INITIAL_RECORDS) {
        await this.upsert(item);
      }
      return INITIAL_RECORDS;
    }

    return rows.map((row) => row.data);
  },

  // Создание или обновление записи в Supabase
  async upsert(record: WeldingRecord): Promise<void> {
    const res = await fetch(SUPABASE_REST_URL, {
      method: 'POST',
      headers: {
        ...headers,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: record.id,
        data: record,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Ошибка сохранения в базу: ${res.status} ${errText}`);
    }
  },
  // Пакетное сохранение сразу всех записей одним запросом (для быстрой синхронизации)
  async upsertMany(records: WeldingRecord[]): Promise<void> {
    if (records.length === 0) return;
    const res = await fetch(SUPABASE_REST_URL, {
      method: 'POST',
      headers: {
        ...headers,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(
        records.map((r) => ({
          id: r.id,
          data: r,
        }))
      ),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Ошибка пакетного сохранения: ${res.status} ${errText}`);
    }
  },

  // Удаление записи из Supabase
  async remove(id: string): Promise<void> {
    const res = await fetch(`${SUPABASE_REST_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
    });

    if (!res.ok) {
      throw new Error(`Ошибка удаления: ${res.status}`);
    }
  },

  compressImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const scale = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = reject;
        img.src = event.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },
};
