import React, { useState } from 'react';
import { type WeldingRecord, weldingStorage } from '../services/weldingStorage';

interface WeldingFormProps {
  authorName: string;
  onSave: (record: WeldingRecord) => void;
  onCancel: () => void;
}

const WeldingForm: React.FC<WeldingFormProps> = ({ authorName, onSave, onCancel }) => {
  const [jointNumber, setJointNumber] = useState('');
  const [railType, setRailType] = useState('Р65');
  const [recipeName, setRecipeName] = useState('');
  const [componentChanges, setComponentChanges] = useState('');
  const [preheatTime, setPreheatTime] = useState('');
  const [reactionTime, setReactionTime] = useState('');
  const [pouringTime, setPouringTime] = useState('');
  const [status, setStatus] = useState<'passed' | 'testing' | 'rejected'>('testing');
  const [fracturePhoto, setFracturePhoto] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [notes, setNotes] = useState('');

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await weldingStorage.compressImage(file);
    setFracturePhoto(compressed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jointNumber.trim() || !recipeName.trim()) {
      alert('Укажите номер стыка/партии и название рецепта');
      return;
    }

    onSave({
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      jointNumber: jointNumber.trim(),
      railType,
      recipeName: recipeName.trim(),
      componentChanges: componentChanges.trim() || 'Стандартный состав без изменений',
      preheatTime: preheatTime.trim() || '—',
      reactionTime: reactionTime.trim() || '—',
      pouringTime: pouringTime.trim() || '—',
      status,
      fracturePhoto: fracturePhoto || undefined,
      videoUrl: videoUrl.trim() || undefined,
      notes: notes.trim(),
      author: authorName,
    });
  };

  return (
    <form className="welding-form" onSubmit={handleSubmit}>
      <h3>Фиксация параметров сварки</h3>

      <div className="wf-group">
        <label>Номер стыка / партии *</label>
        <input
          type="text"
          placeholder="Например: Стык №15 (Партия 09)"
          value={jointNumber}
          onChange={(e) => setJointNumber(e.target.value)}
          required
        />
      </div>

      <div className="wf-row-2">
        <div className="wf-group">
          <label>Тип рельса</label>
          <select value={railType} onChange={(e) => setRailType(e.target.value)}>
            <option value="Р65">Р65</option>
            <option value="Р65 (ДТ350)">Р65 (ДТ350)</option>
            <option value="Р50">Р50</option>
            <option value="Р75">Р75</option>
          </select>
        </div>

        <div className="wf-group">
          <label>Статус испытания</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as WeldingRecord['status'])}
          >
            <option value="testing">На испытании</option>
            <option value="passed">Годен</option>
            <option value="rejected">Брак</option>
          </select>
        </div>
      </div>

      <div className="wf-group">
        <label>Рецепт термитной смеси *</label>
        <input
          type="text"
          placeholder="Например: ТМ-45 (опытный №2)"
          value={recipeName}
          onChange={(e) => setRecipeName(e.target.value)}
          required
        />
      </div>

      <div className="wf-group">
        <label>Изменения компонентов и пропорций</label>
        <textarea
          rows={2}
          placeholder="Что меняли в составе (алюминий, окалина, ферросплавы, фракция...)"
          value={componentChanges}
          onChange={(e) => setComponentChanges(e.target.value)}
        />
      </div>

      <div className="wf-row-3">
        <div className="wf-group">
          <label>Подогрев (с)</label>
          <input
            type="number"
            step="0.1"
            placeholder="180"
            value={preheatTime}
            onChange={(e) => setPreheatTime(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Реакция (с)</label>
          <input
            type="number"
            step="0.1"
            placeholder="14.5"
            value={reactionTime}
            onChange={(e) => setReactionTime(e.target.value)}
          />
        </div>
        <div className="wf-group">
          <label>Слив (с)</label>
          <input
            type="number"
            step="0.1"
            placeholder="4.0"
            value={pouringTime}
            onChange={(e) => setPouringTime(e.target.value)}
          />
        </div>
      </div>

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
        <label>Ссылка на видео сварки</label>
        <input
          type="url"
          placeholder="https://yandex.ru..."
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
        />
      </div>

      <div className="wf-group">
        <label>Примечания (твердость, дефекты)</label>
        <textarea
          rows={2}
          placeholder="Результаты изгиба, замеры твердости..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="wf-actions">
        <button type="submit" className="wf-btn-primary">
          Сохранить сварку
        </button>
        <button type="button" className="wf-btn-secondary" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  );
};

export default WeldingForm;
