import React from 'react';
import {
  type WeldingRecord,
  CHEM_ELEMENTS,
  isChemOutOfRange,
} from '../services/weldingStorage';

interface RecordDetailModalProps {
  record: WeldingRecord;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (rec: WeldingRecord) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}


const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  record, 
  canEdit, 
  canDelete, 
  onEdit, 
  onDelete, 
  onClose 
}) => {
  return (
    <div className="wd-modal" onClick={onClose}>
      <div className="wd-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="wd-modal-head">
          <h3>{record.sampleName}</h3>
          <button onClick={onClose}>✕</button>
        </div>

        <p><strong>Дата сварки:</strong> {record.date}</p>
        <p>
          <strong>Процесс:</strong> литник (пыж) {record.gateCount} • реакция{' '}
          {record.reactionTime} с • слив {record.pouringTime} с
        </p>
        <p>
          <strong>Твердость (HB):</strong> среднее <b>{record.hardnessAvg}</b>{' '}
          {record.hardnessValues && `(${record.hardnessValues})`}
        </p>
        <p>
          <strong>Статика:</strong> нагрузка <b>{record.loadKn} кН</b> • прогиб{' '}
          <b>{record.deflectionMm} мм</b> • {record.loadingSide} • дефекты:{' '}
          <b>{record.hasDefects}</b>
        </p>
        <p>
          <strong>Окалина:</strong> {record.scaleProducer} (КБ 0.63:{' '}
          {record.oxygenBalance063}%, КБ 0.45: {record.oxygenBalance045}%, ср.{' '}
          <b>{record.oxygenBalanceAvg}%</b>)
        </p>
        <p><strong>Компоненты:</strong> {record.componentChanges}</p>
        {record.notes && <p><strong>Примечания:</strong> {record.notes}</p>}

        {record.chemistry && (
          <div className="wd-modal-chem">
            <strong>Химический состав:</strong>
            <div className="wd-chem-mini-grid">
              {CHEM_ELEMENTS.map((el) => {
                const val = record.chemistry[el] || '—';
                const isBad = isChemOutOfRange(el, val);
                return (
                  <div key={el} className={`wd-chem-mini ${isBad ? 'chem-alert' : ''}`}>
                    <span>{el}</span>
                    <b>{val}</b>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {record.fracturePhoto && (
          <div className="wd-modal-photo">
            <strong>Фото излома:</strong>
            <img src={record.fracturePhoto} alt="Фото излома" />
          </div>
        )}

        {record.videoUrl && (
          <a
            href={record.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="wd-video-btn"
          >
            🎥 Смотреть видео реакции
          </a>
        )}

        {record.loadGraphUrl && (
          <a
            href={record.loadGraphUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="wd-video-btn wd-pdf-btn"
          >
            📄 Открыть PDF графика нагружения
          </a>
        )}

                <div className="wd-modal-actions">
          {canEdit && (
            <button className="wd-edit-btn" onClick={() => onEdit(record)}>
              ✏️ Редактировать
            </button>
          )}
          {canDelete && (
            <button className="wd-del-btn" onClick={() => onDelete(record.id)}>
              Удалить
            </button>
          )}
          <button className="wf-btn-secondary" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecordDetailModal;
