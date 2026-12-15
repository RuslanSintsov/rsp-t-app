import React, { useState, useEffect } from 'react';
import type { IUser } from '../services/api';
import {
  type WeldingRecord,
  CHEM_ELEMENTS,
  CHEM_TARGETS,
  isChemOutOfRange,
  weldingStorage,
} from '../services/weldingStorage';
import { googleSheetsSync } from '../services/googleSheetsSync';
import WeldingForm from './WeldingForm';
import './WeldingDashboard.css';

interface WeldingDashboardProps {
  user: IUser | null;
}

type ExtendedRecord = WeldingRecord & { loadGraphUrl?: string };

const ADMIN_EMAIL = 'maeestro@list.ru';

const WeldingDashboard: React.FC<WeldingDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'journal' | 'add' | 'chemistry'>('journal');
  const [records, setRecords] = useState<ExtendedRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'passed' | 'testing' | 'rejected'>('all');
  const [selectedRecord, setSelectedRecord] = useState<ExtendedRecord | null>(null);
  const [editingRecord, setEditingRecord] = useState<ExtendedRecord | null>(null);

  const canDelete = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const authorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Специалист';

  const loadRecordsFromCloud = async () => {
    setIsLoadingData(true);
    setSyncError(null);
    try {
      const data = await weldingStorage.fetchAll();
      setRecords(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить данные из облака';
      setSyncError(msg);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    loadRecordsFromCloud();
  }, []);

  const handleGoogleSync = async () => {
    if (!window.confirm('Загрузить и обновить данные из Google Таблиц в общую базу?')) return;
    setIsSaving(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const importedCount = await googleSheetsSync.syncAll(records, authorName);
      await loadRecordsFromCloud();
      setSyncMessage(`✅ Синхронизировано образцов из Google Таблиц: ${importedCount}`);
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ошибка синхронизации с Google Таблицами';
      setSyncError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRecord = async (savedRecord: ExtendedRecord) => {
    setIsSaving(true);
    setSyncError(null);
    try {
      const exists = records.some((r) => r.id === savedRecord.id);
      const recordWithEditor: ExtendedRecord = {
        ...savedRecord,
        author:
          exists && savedRecord.author && !savedRecord.author.includes(authorName)
            ? `${savedRecord.author} (доп. ${authorName})`
            : savedRecord.author || authorName,
      };

      await weldingStorage.upsert(recordWithEditor);
      const updated = exists
        ? records.map((r) => (r.id === recordWithEditor.id ? recordWithEditor : r))
        : [recordWithEditor, ...records];
      setRecords(updated);
      setEditingRecord(null);
      setSelectedRecord(null);
      setActiveTab('journal');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ошибка сохранения в базу';
      alert(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartEdit = (rec: ExtendedRecord) => {
    setSelectedRecord(null);
    setEditingRecord(rec);
    setActiveTab('add');
  };

  const handleDeleteRecord = async (id: string) => {
    if (!canDelete) {
      alert('Удалять записи может только администратор проекта.');
      return;
    }
    if (!window.confirm('Удалить этот образец из общей базы?')) return;
    try {
      await weldingStorage.remove(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setSelectedRecord(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ошибка при удалении';
      alert(msg);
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
    if (st === 'passed') return { text: 'Норма', cls: 'badge-passed' };
    if (st === 'rejected') return { text: 'Брак', cls: 'badge-rejected' };
    return { text: 'На испытании', cls: 'badge-testing' };
  };

  const getOutOfRangeElements = (rec: ExtendedRecord) => {
    if (!rec.chemistry) return [];
    return CHEM_ELEMENTS.filter((el) => isChemOutOfRange(el, rec.chemistry[el]));
  };

    return matchesSearch && matchesStatus;
  });

  const getStatusInfo = (st: WeldingRecord['status']) => {
    if (st === 'passed') return { text: 'НОРМА', cls: 'badge-passed' };
    if (st === 'rejected') return { text: 'БРАК', cls: 'badge-rejected' };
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
          <span className="wd-stat-lbl">НОРМА</span>
        </div>
        <div className="wd-stat-card">
          <span className="wd-stat-num wd-red">
            {records.filter((r) => r.status === 'rejected').length}
          </span>
          <span className="wd-stat-lbl">БРАК</span>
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

      {/* Ошибка или статус облачной базы */}
      {syncError && (
        <div className="wd-chem-warn" style={{ marginBottom: '0.75rem' }}>
          ⚠️ {syncError}{' '}
          <button
            type="button"
            onClick={loadRecordsFromCloud}
            style={{ textDecoration: 'underline', background: 'none', border: 'none', color: 'inherit', fontWeight: 700 }}
          >
            Повторить
          </button>
        </div>
      )}

      {isSaving && (
        <div style={{ textAlign: 'center', padding: '0.5rem', color: '#0066cc', fontWeight: 600 }}>
          ⏳ Сохраняем в общую базу Supabase...
        </div>
      )}

      {/* Вкладка 1: Журнал испытаний */}
      {activeTab === 'journal' && (
        <div>
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
            <input
              type="text"
              className="wd-search"
              style={{ marginBottom: 0 }}
              placeholder="Поиск по образцу, окалине или примечанию..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className="wd-tab"
              onClick={loadRecordsFromCloud}
              title="Обновить из базы"
              style={{ width: 'auto', padding: '0 0.85rem' }}
            >
              🔄
            </button>
          </div>

          <div className="wd-filters">
            {(['all', 'passed', 'testing', 'rejected'] as const).map((st) => (
              <button
                key={st}
                className={filterStatus === st ? 'active' : ''}
                onClick={() => setFilterStatus(st)}
              >
                {st === 'all' && 'Все'}
                {st === 'passed' && 'НОРМА'}
                {st === 'testing' && 'Испытания'}
                {st === 'rejected' && 'БРАК'}
              </button>
            ))}
          </div>

          {isLoadingData ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              ⏳ Загрузка образцов из общей базы...
            </div>
          ) : (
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
                        <span className="wd-date">
                          {rec.date} • Окалина: {rec.scaleProducer} (КБ {rec.oxygenBalanceAvg}%)
                        </span>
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
          )}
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
              <strong>Процесс:</strong> литник {selectedRecord.gateCount} пыж • реакция{' '}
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

      {/* Модальное окно деталей с кнопкой РЕДАКТИРОВАТЬ и правами на УДАЛЕНИЕ */}
      {selectedRecord && (
        <div className="wd-modal" onClick={() => setSelectedRecord(null)}>
          <div className="wd-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="wd-modal-head">
              <h3>{selectedRecord.sampleName}</h3>
              <button onClick={() => setSelectedRecord(null)}>✕</button>
            </div>

            <p><strong>Дата сварки:</strong> {selectedRecord.date}</p>
            <p>
              <strong>Процесс:</strong> литник (пыж) {selectedRecord.gateCount} • реакция{' '}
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
              {canDelete && (
                <button
                  className="wd-del-btn"
                  onClick={() => handleDeleteRecord(selectedRecord.id)}
                >
                  Удалить
                </button>
              )}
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
