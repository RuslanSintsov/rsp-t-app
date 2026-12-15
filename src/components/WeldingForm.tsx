import React, { useState } from 'react';
import {
  type WeldingRecord,
  type ChemicalComposition,
  type ChemElementKey,
  EMPTY_CHEMISTRY,
  calcAverage,
  calcOxygenAvg,
  weldingStorage,
} from '../services/weldingStorage';
import ChemistryGrid from './ChemistryGrid';

interface WeldingFormProps {
  authorName: string;
  initialRecord?: WeldingRecord | null;
  onSave: (record: WeldingRecord) => void;
  onCancel: () => void;
}

const WeldingForm: React.FC<WeldingFormProps> = ({
  authorName,
  initialRecord,
  onSave,
  onCancel,
}) => {
  const [date, setDate] = useState(
    initialRecord?.date || new Date().toISOString().split('T')[0]
  );
  const [sampleName, setSampleName] = useState(initialRecord?.sampleName || '');
  const [gateCount, setGateCount] = useState(initialRecord?.gateCount || '2');
  const [reactionTime, setReactionTime] = useState(initialRecord?.reactionTime || '');
  const [pouringTime, setPouringTime] = useState(initialRecord?.pouringTime || '');

  const [hardnessValues, setHardnessValues] = useState(initialRecord?.hardnessValues || '');
  const [loadKn, setLoadKn] = useState(initialRecord?.loadKn || '');
  const [deflectionMm, setDeflectionMm] = useState(initialRecord?.deflectionMm || '');
  const [loadingSide, setLoadingSide] = useState<'головка' | 'подошва'>(
    initialRecord?.loadingSide || 'головка'
  );
  const [hasDefects, setHasDefects] = useState<'Да' | 'Нет'>(
    initialRecord?.hasDefects || 'Нет'
  );

  const [scaleProducer, setScaleProducer] = useState(initialRecord?.scaleProducer || 'ЯМЗ');
  const [oxygenBalance063, setOxygenBalance063] = useState(
    initialRecord?.oxygenBalance063 || ''
  );
  const [oxygenBalance045, setOxygenBalance045] = useState(
    initialRecord?.oxygenBalance045 || ''
  );
  const [componentChanges, setComponentChanges] = useState(
    initialRecord?.componentChanges || ''
  );
  const [status, setStatus] = useState<'passed' | 'testing' | 'rejected'>(
    initialRecord?.status || 'testing'
  );

  const [chemistry, setChemistry] = useState<ChemicalComposition>(
    initialRecord?.chemistry || { ...EMPTY_CHEMISTRY }
  );
  const [showChem, setShowChem] = useState(false);

  const [fracturePhoto, setFracturePhoto] = useState(initialRecord?.fracturePhoto || '');
  const [videoUrl, setVideoUrl] = useState(initialRecord?.videoUrl || '');
  const [loadGraphUrl, setLoadGraphUrl] = useState(
    (initialRecord as WeldingRecord & { loadGraphUrl?: string })?.loadGraphUrl || ''
  );
  const [notes, setNotes] = useState(initialRecord?.notes || '');

  const hardnessAvg = calcAverage(hardnessValues);
  const oxygenBalanceAvg = calcOxygenAvg(oxygenBalance063, oxygenBalance045);

  const handleChemChange = (el: ChemElementKey, val: string) => {
    setChemistry((prev) => ({ ...prev, [el]: val }));
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await weldingStorage.compressImage(file);
    setFracturePhoto(compressed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sampleName.trim()) {
      alert('Укажите наименование образца');
      return;
    }

    const recordToSave: WeldingRecord & { loadGraphUrl?: string } = {
      id: initialRecord?.id || Date.now().toString(),
      date,
      sampleName: sampleName.trim(),
      gateCount: gateCount.trim() || '2',
      reactionTime: reactionTime.trim() || '—',
      pouringTime: pouringTime.trim() || '—',
      hardnessValues: hardnessValues.trim(),
      hardnessAvg,
      loadKn: loadKn.trim() || '—',
      deflectionMm: deflectionMm.trim() || '—',
      loadingSide,
      hasDefects,
      scaleProducer: scaleProducer.trim() || '—',
      oxygenBalance063: oxygenBalance063.trim() || '—',
      oxygenBalance045: oxygenBalance045.trim() || '—',
      oxygenBalanceAvg,
      componentChanges: componentChanges.trim() || 'Без изменений',
      status,
      chemistry,
      fracturePhoto: fracturePhoto || undefined,
      videoUrl: videoUrl.trim() || undefined,
      loadGraphUrl: loadGraphUrl.trim() || undefined,
      notes: notes.trim(),
      author: initialRecord?.author || authorName,
    };

    onSave(recordToSave);
  };
  return (
    <form className="welding-form" onSubmit={handleSubmit}>
      <h3>{initialRecord ? 'Редактирование образца' : 'Новый экспериментальный образец'}</h3>

      <div className="wf-row-2">
        <div className="wf-group">
          <label>Наименование образца *</label>
          <input
            type="text"
            placeholder="РТ62 Т2180 1"
            value={sampleName}
            onChange={(e) => setSampleName(e.target.value)}
            required
          />
        </div>
        <div className="wf-group">
          <label>Дата сварки</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <div className="wf-section-title">Процесс сварки</div>
      <div className="wf-row-3">
        <div className="wf-group">
          <label>Литник (пыж)</label>
          <input
            type="number"
            value={gateCount}
            onChange={(e) => setGateCount(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Реакция (с)</label>
          <input
            type="number"
            step="0.1"
            placeholder="21"
            value={reactionTime}
            onChange={(e) => setReactionTime(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Слив (с)</label>
          <input
            type="number"
            step="0.1"
            placeholder="8"
            value={pouringTime}
            onChange={(e) => setPouringTime(e.target.value)}
          />
        </div>
      </div>

      <div className="wf-section-title">Твердость и статические испытания</div>
      <div className="wf-group">
        <label>
          Твердость (HB) через пробел — <b>СРЗНАЧ: {hardnessAvg}</b>
        </label>
        <input
          type="text"
          placeholder="248 278 213 228 245 268 238 247"
          value={hardnessValues}
          onChange={(e) => setHardnessValues(e.target.value)}
        />
      </div>

      <div className="wf-row-2">
        <div className="wf-group">
          <label>Нагрузка (кН)</label>
          <input
            type="text"
            placeholder="1155.5"
            value={loadKn}
            onChange={(e) => setLoadKn(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Стрела прогиба (мм)</label>
          <input
            type="text"
            placeholder="12.9"
            value={deflectionMm}
            onChange={(e) => setDeflectionMm(e.target.value)}
          />
        </div>
      </div>

      <div className="wf-row-3">
        <div className="wf-group">
          <label>Нагружение</label>
          <select
            value={loadingSide}
            onChange={(e) => setLoadingSide(e.target.value as 'головка' | 'подошва')}
          >
            <option value="головка">головка</option>
            <option value="подошва">подошва</option>
          </select>
        </div>
        <div className="wf-group">
          <label>Дефекты</label>
          <select
            value={hasDefects}
            onChange={(e) => setHasDefects(e.target.value as 'Да' | 'Нет')}
          >
            <option value="Нет">Нет</option>
            <option value="Да">Да</option>
          </select>
        </div>
        <div className="wf-group">
          <label>Итог / Статус</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as WeldingRecord['status'])}
          >
            <option value="testing">На испытании</option>
            <option value="passed">НОРМА</option>
            <option value="rejected">БРАК</option>
          </select>
        </div>
      </div>

      <div className="wf-section-title">Окалина и компоненты</div>
      <div className="wf-row-2">
        <div className="wf-group">
          <label>Производитель окалины</label>
          <input
            type="text"
            placeholder="ЯМЗ / Ворсино / СИНТЗ"
            value={scaleProducer}
            onChange={(e) => setScaleProducer(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Изменения компонентов</label>
          <input
            type="text"
            placeholder="Партия № 4"
            value={componentChanges}
            onChange={(e) => setComponentChanges(e.target.value)}
          />
        </div>
      </div>

      <div className="wf-row-3">
        <div className="wf-group">
          <label>КБ 0.63 (%)</label>
          <input
            type="text"
            placeholder="28.08"
            value={oxygenBalance063}
            onChange={(e) => setOxygenBalance063(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>КБ 0.45 (%)</label>
          <input
            type="text"
            placeholder="28.22"
            value={oxygenBalance045}
            onChange={(e) => setOxygenBalance045(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Средний КБ</label>
          <input type="text" value={oxygenBalanceAvg} readOnly className="wf-readonly" />
        </div>
      </div>

      <button
        type="button"
        className="wf-chem-toggle"
        onClick={() => setShowChem(!showChem)}
      >
        {showChem ? '▲ Скрыть химанализ (16 элементов)' : '▼ Ввести химанализ (16 элементов)'}
      </button>

      {showChem && <ChemistryGrid chemistry={chemistry} onChange={handleChemChange} />}

      <div className="wf-section-title">Фото, видео, PDF-график и примечания</div>
      <div className="wf-group">
        <label>Фото излома (с камеры или галереи)</label>
        <input type="file" accept="image/*" onChange={handlePhoto} />
        {fracturePhoto && (
          <div className="wf-photo-preview">
            <img src={fracturePhoto} alt="Предпросмотр излома" />
            <button type="button" onClick={() => setFracturePhoto('')}>
              Удалить фото
            </button>
          </div>
        )}
      </div>

      <div className="wf-group">
        <label>Ссылка на видео реакции</label>
        <input
          type="url"
          placeholder="https://yandex.ru..."
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
        />
      </div>

      <div className="wf-group">
        <label>Ссылка на PDF графика нагружения</label>
        <input
          type="url"
          placeholder="https://yandex.ru..."
          value={loadGraphUrl}
          onChange={(e) => setLoadGraphUrl(e.target.value)}
        />
      </div>

      <div className="wf-group">
        <label>Примечания</label>
        <textarea
          rows={3}
          placeholder="Доработка формы, температура смеси, характер излома..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="wf-actions">
        <button type="submit" className="wf-btn-primary">
          {initialRecord ? 'Сохранить изменения' : 'Сохранить образец'}
        </button>
        <button type="button" className="wf-btn-secondary" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  );
};

export default WeldingForm;
