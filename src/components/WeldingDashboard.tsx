import React, { useState, useEffect } from 'react';
import type { IUser } from '../services/api';
import {
  type WeldingRecord,
  CHEM_ELEMENTS,
  CHEM_TARGETS,
  isChemOutOfRange,
  weldingStorage,
} from '../services/weldingStorage';
import WeldingForm from './WeldingForm';
import './WeldingDashboard.css';

interface WeldingDashboardProps {
  user: IUser | null;
}

type ExtendedRecord = WeldingRecord & { loadGraphUrl?: string };

const WeldingDashboard: React.FC<WeldingDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'journal' | 'add' | 'chemistry'>('journal');
  const [records, setRecords] = useState<ExtendedRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'passed' | 'testing' | 'rejected'>('all');
  const [selectedRecord, setSelectedRecord] = useState<ExtendedRecord | null>(null);
  const [editingRecord, setEditingRecord] = useState<ExtendedRecord | null>(null);

  useEffect(() => {
    setRecords(weldingStorage.getAll());
  }, []);

  const handleSaveRecord = (savedRecord: ExtendedRecord) => {
    const exists = records.some((r) => r.id === savedRecord.id);
    const updated = exists
      ? records.map((r) => (r.id === savedRecord.id ? savedRecord : r))
      : [savedRecord, ...records];

    if (weldingStorage.saveAll(updated)) {
      setRecords(updated);
      setEditingRecord(null);
      setSelectedRecord(null);
      setActiveTab('journal');
    } else {
      alert('Память браузера переполнена. Попробуйте загрузить фото меньшего размера.');
    }
  };

  const handleStartEdit = (rec: ExtendedRecord) => {
    setSelectedRecord(null);
    setEditingRecord(rec);
    setActiveTab('add');
  };

  const handleDeleteRecord = (id: string) => {
    if (window.confirm('Удалить этот образец из журнала?')) {
      const updated = records.filter((r) => r.id !== id);
      weldingStorage.saveAll(updated);
      setRecords(updated);
      setSelectedRecord(null);
    }
  };

  const filteredRecords = records.filter((r) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.sampleName.toLowerCase().includes(q) ||
      r.scaleProducer.toLowerCase().includes(q) ||
      r.componentChanges.toLowerCase().includes(q) ||
      r.notes.toLowerCase().includes(q);
    const matchesStatus = filterStatus === 'all' || r.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusInfo = (st: WeldingRecord['status']) => {
    if (st === 'passed') return { text: 'Годен', cls: 'badge-passed' };
    if (st === 'rejected') return { text: 'Брак', cls: 'badge-rejected' };
    return { text: 'На испытании', cls: 'badge-testing' };
  };

  const getOutOfRangeElements = (rec: ExtendedRecord) => {
    if (!rec.chemistry) return [];
    return CHEM_ELEMENTS.filter((el) => isChemOutOfRange(el, rec.chemistry[el]));
  };

  const authorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Специалист';
  return (
    <div className="wd-container">
      {/* Счетчики сверху */}
      <div className="wd-stats">
        <div className="wd-stat-card">
          <span className="wd-stat-num">{records.length}</span>
          <span className="wd-stat-lbl">Образцов</span>
        </div>
        <div className="wd-stat-card">
          <span className="wd-stat-num wd-green">
            {records.filter((r) => r.status === 'passed').length}
          </span>
          <span className="wd-stat-lbl">Годных</span>
        </div>
        <div className="wd-stat-card">
          <span className="wd-stat-num wd-red">
            {records.filter((r) => r.status === 'rejected').length}
          </span>
          <span className="wd-stat-lbl">Брак</span>
        </div>
      </div>

      {/* Вкладки навигации */}
      <div className="wd-tabs">
        <button
          className={`wd-tab ${activeTab === 'journal' ? 'active' : ''}`}
          onClick={() => {
            setEditingRecord(null);
            setActiveTab('journal');
          }}
        >
          📋 Испытания
        </button>
        <button
          className={`wd-tab wd-tab-add ${activeTab === 'add' ? 'active' : ''}`}
          onClick={() => {
            setEditingRecord(null);
            setActiveTab('add');
          }}
        >
          {editingRecord ? '✏️ Правка' : '➕ Добавить'}
        </button>
        <button
          className={`wd-tab ${activeTab === 'chemistry' ? 'active' : ''}`}
          onClick={() => {
            setEditingRecord(null);
            setActiveTab('chemistry');
          }}
        >
          🧪 Химанализ
        </button>
      </div>

      {/* Вкладка 1: Журнал испытаний */}
      {activeTab === 'journal' && (
        <div>
          <input
            type="text"
            className="wd-search"
            placeholder="Поиск по образцу, окалине (ЯМЗ/Ворсино) или примечанию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="wd-filters">
            {(['all', 'passed', 'testing', 'rejected'] as const).map((st) => (
              <button
                key={st}
                className={filterStatus === st ? 'active' : ''}
                onClick={() => setFilterStatus(st)}
              >
                {st === 'all' && 'Все'}
                {st === 'passed' && 'Годные'}
                {st === 'testing' && 'Испытания'}
                {st === 'rejected' && 'Брак'}
              </button>
            ))}
          </div>

          <div className="wd-list">
            {filteredRecords.map((rec) => {
              const st = getStatusInfo(rec.status);
              const badChem = getOutOfRangeElements(rec);
              return (
                <div
                  key={rec.id}
                  className="wd-card"
                  onClick={() => setSelectedRecord(rec)}
                >
                  <div className="wd-card-top">
                    <div>
                      <span className="wd-date">{rec.date} • Окалина: {rec.scaleProducer} (КБ {rec.oxygenBalanceAvg}%)</span>
                      <h4>{rec.sampleName}</h4>
                    </div>
                    <span className={`wd-badge ${st.cls}`}>{st.text}</span>
                  </div>

                  <div className="wd-timings">
                    <div>
                      <span>Нагрузка</span>
                      <b>{rec.loadKn} кН</b>
                    </div>
                    <div>
                      <span>Прогиб</span>
                      <b>{rec.deflectionMm} мм</b>
                    </div>
                    <div>
                      <span>Твердость</span>
                      <b>{rec.hardnessAvg} HB</b>
                    </div>
                  </div>

                  <div className="wd-timings wd-timings-sub">
                    <div>
                      <span>Реакция / Слив</span>
                      <b>{rec.reactionTime} с / {rec.pouringTime} с</b>
                    </div>
                    <div>
                      <span>Нагружение</span>
                      <b>{rec.loadingSide}</b>
                    </div>
                    <div>
                      <span>Дефекты</span>
                      <b className={rec.hasDefects === 'Да' ? 'wd-red' : 'wd-green'}>
                        {rec.hasDefects}
                      </b>
                    </div>
                  </div>

                  {badChem.length > 0 && (
                    <div className="wd-chem-warn">
                      ⚠️ Отклонения по химии: <b>{badChem.join(', ')}</b>
                    </div>
                  )}

                  {rec.notes && <p className="wd-comp-text">{rec.notes}</p>}

                  <div className="wd-card-bottom">
                    <div className="wd-media-icons">
                      {rec.fracturePhoto && <span>📷 Фото</span>}
                      {rec.videoUrl && <span>🎥 Видео</span>}
                      {rec.loadGraphUrl && <span>📄 PDF-график</span>}
                    </div>
                    <span className="wd-edit-hint">Открыть / Изменить →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Вкладка 2: Форма добавления / редактирования */}
      {activeTab === 'add' && (
        <WeldingForm
          authorName={authorName}
          initialRecord={editingRecord}
          onSave={handleSaveRecord}
          onCancel={() => {
            setEditingRecord(null);
            setActiveTab('journal');
          }}
        />
      )}

      {/* Вкладка 3: Сводка химанализа */}
      {activeTab === 'chemistry' && (
        <div className="wd-recipes">
          <h3>Химический анализ (отклонения подсвечены розовым)</h3>
          <div className="wd-target-bar">
            <strong>Целевой состав:</strong>{' '}
            {Object.entries(CHEM_TARGETS).map(([el, info]) => (
              <span key={el} className="wd-target-chip">
                {el}: {info?.label}
              </span>
            ))}
          </div>

          {records.map((rec) => (
            <div
              key={rec.id}
              className="wd-recipe-card"
              onClick={() => setSelectedRecord(rec)}
            >
              <div className="wd-recipe-head">
                <strong>{rec.sampleName}</strong>
                <span>{rec.date}</span>
              </div>
              <div className="wd-chem-mini-grid">
                {CHEM_ELEMENTS.map((el) => {
                  const val = rec.chemistry?.[el] || '—';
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
          ))}
        </div>
      )}

      {/* Модальное окно деталей с кнопкой РЕДАКТИРОВАТЬ */}
      {selectedRecord && (
        <div className="wd-modal" onClick={() => setSelectedRecord(null)}>
          <div className="wd-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="wd-modal-head">
              <h3>{selectedRecord.sampleName}</h3>
              <button onClick={() => setSelectedRecord(null)}>✕</button>
            </div>

            <p><strong>Дата сварки:</strong> {selectedRecord.date}</p>
            <p>
              <strong>Процесс:</strong> литник {selectedRecord.gateCount} шт • реакция{' '}
              {selectedRecord.reactionTime} с • слив {selectedRecord.pouringTime} с
            </p>
            <p>
              <strong>Твердость (HB):</strong> среднее <b>{selectedRecord.hardnessAvg}</b>{' '}
              {selectedRecord.hardnessValues && `(${selectedRecord.hardnessValues})`}
            </p>
            <p>
              <strong>Статика:</strong> нагрузка <b>{selectedRecord.loadKn} кН</b> • прогиб{' '}
              <b>{selectedRecord.deflectionMm} мм</b> • {selectedRecord.loadingSide} • дефекты:{' '}
              <b>{selectedRecord.hasDefects}</b>
            </p>
            <p>
              <strong>Окалина:</strong> {selectedRecord.scaleProducer} (КБ 0.63:{' '}
              {selectedRecord.oxygenBalance063}%, КБ 0.45: {selectedRecord.oxygenBalance045}%, ср.{' '}
              <b>{selectedRecord.oxygenBalanceAvg}%</b>)
            </p>
            <p><strong>Компоненты:</strong> {selectedRecord.componentChanges}</p>
            {selectedRecord.notes && <p><strong>Примечания:</strong> {selectedRecord.notes}</p>}

            {selectedRecord.chemistry && (
              <div className="wd-modal-chem">
                <strong>Химический состав:</strong>
                <div className="wd-chem-mini-grid">
                  {CHEM_ELEMENTS.map((el) => {
                    const val = selectedRecord.chemistry[el] || '—';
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

            {selectedRecord.fracturePhoto && (
              <div className="wd-modal-photo">
                <strong>Фото излома:</strong>
                <img src={selectedRecord.fracturePhoto} alt="Фото излома" />
              </div>
            )}

                        {selectedRecord.videoUrl && (
              <a
                href={selectedRecord.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="wd-video-btn"
              >
                🎥 Смотреть видео реакции
              </a>
            )}

            {selectedRecord.loadGraphUrl && (
              <a
                href={selectedRecord.loadGraphUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="wd-video-btn wd-pdf-btn"
              >
                📄 Открыть PDF графика нагружения
              </a>
            )}

            <div className="wd-modal-actions">
              <button
                className="wd-edit-btn"
                onClick={() => handleStartEdit(selectedRecord)}
              >
                ✏️ Редактировать
              </button>
              <button
                className="wd-del-btn"
                onClick={() => handleDeleteRecord(selectedRecord.id)}
              >
                Удалить
              </button>
              <button
                className="wf-btn-secondary"
                onClick={() => setSelectedRecord(null)}
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeldingDashboard;


