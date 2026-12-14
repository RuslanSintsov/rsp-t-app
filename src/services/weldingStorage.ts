export interface WeldingRecord {
  id: string;
  date: string;
  jointNumber: string;
  railType: string;
  recipeName: string;
  componentChanges: string;
  preheatTime: string;
  reactionTime: string;
  pouringTime: string;
  status: 'passed' | 'testing' | 'rejected';
  fracturePhoto?: string;
  videoUrl?: string;
  notes: string;
  author: string;
}

const STORAGE_KEY = 'rspt_welding_records';

const INITIAL_RECORDS: WeldingRecord[] = [
  {
    id: 'sample-1',
    date: '2026-12-14',
    jointNumber: 'Стык №14-А (Партия 08)',
    railType: 'Р65 (ДТ350)',
    recipeName: 'Рецепт ТМ-45 (базовый)',
    componentChanges: 'Без изменений. Фракция алюминия 0.2–0.8 мм, стандартная навеска.',
    preheatTime: '180',
    reactionTime: '14.5',
    pouringTime: '4.2',
    status: 'passed',
    notes: 'Шлак отделился чисто. Излом мелкозернистый, без раковин и непроваров.',
    author: 'Руслан Синцов',
  },
];

export const weldingStorage = {
  getAll(): WeldingRecord[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_RECORDS));
      return INITIAL_RECORDS;
    } catch {
      return INITIAL_RECORDS;
    }
  },

  saveAll(records: WeldingRecord[]): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch {
      return false;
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
