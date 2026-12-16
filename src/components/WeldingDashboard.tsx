import React, { useState, useEffect } from 'react';
import type { IUser } from '../services/api';
import {
  type WeldingRecord,
  CHEM_ELEMENTS,
  isChemOutOfRange,
  weldingStorage,
} from '../services/weldingStorage';
import { googleSheetsSync } from '../services/googleSheetsSync';
import WeldingForm from './WeldingForm';
import ChemistrySummaryTab from './ChemistrySummaryTab';
import RecordDetailModal from './RecordDetailModal';
import UsersAdminModal from './UsersAdminModal';
import './WeldingDashboard.css';

interface WeldingDashboardProps {
  user: IUser | null;
}

const ADMIN_EMAIL = 'maeestro@list.ru';

const WeldingDashboard: React.FC<WeldingDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'journal' | 'add' | 'chemistry'>('journal');
  const [records, setRecords] = useState<WeldingRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'passed' | 'testing' | 'rejected'>('all');
  const [selectedRecord, setSelectedRecord] = useState<WeldingRecord | null>(null);
  const [editingRecord, setEditingRecord] = useState<WeldingRecord | null>(null);
  const [showUsersAdmin, setShowUsersAdmin] = useState(false);

  const isAdmin =
    user?.email?.toLowerCase() === ADMIN_EMAIL || user?.role === 'Главный инженер';
  const canEdit =
    isAdmin || user?.role === 'Начальник' || user?.role === 'Технолог';
  const authorName = user ? `${user.lastName} ${user.firstName}`.trim() : 'Специалист';

  const loadRecordsFromCloud = async () => {
    setIsLoadingData(true);
    setSyncError(null);
    try {
      const data = await weldingStorage.fetchAll();
      setRecords(data);
    } catch (err: unknown) {
      setSyncError(err instanceof Error ? err.message : 'Ошибка загрузки из облака');
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    loadRecordsFromCloud();
  }, []);

  const handleGoogleSync = async () => {
    if (!isAdmin) return;
    if (!window.confirm('Загрузить и обновить данные из Google Таблиц в общую базу?')) return;
    setIsSaving(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const count = await googleSheetsSync.syncAll(records, authorName);
      await loadRecordsFromCloud();
      setSyncMessage(`✅ Синхронизировано образцов из Google Таблиц: ${count}`);
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (err: unknown) {
      setSyncError(err instanceof Error ? err.message : 'Ошибка синхронизации с Google');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRecord = async (savedRecord: WeldingRecord) => {
    if (!canEdit) return;
    setIsSaving(true);
    try {
      const exists = records.some((r) => r.id === savedRecord.id);
      const recordWithEditor: WeldingRecord = {
        ...savedRecord,
        author:
          exists && savedRecord.author && !savedRecord.author.includes(authorName)
            ? `${savedRecord.author} (доп. ${authorName})`
            : savedRecord.author || authorName,
      };
      await weldingStorage.upsert(recordWithEditor);
      setRecords((prev) =>
        exists
          ? prev.map((r) => (r.id === recordWithEditor.id ? recordWithEditor : r))
          : [recordWithEditor, ...prev]
      );
      setEditingRecord(null);
      setSelectedRecord(null);
      setActiveTab('journal');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ошибка сохранения в базу');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!isAdmin || !window.confirm('Удалить этот образец из общей базы?')) return;
    try {
      await weldingStorage.remove(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setSelectedRecord(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ошибка при удалении');
    }
  };

  const filteredRecords = records.filter((r) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.sampleName.toLowerCase().includes(q) ||
      r.scaleProducer.toLowerCase().includes(q) ||
      r.componentChanges.toLowerCase().includes(q) ||
      r.notes.toLowerCase().includes(q);
    return matchesSearch && (filterStatus === 'all' || r.status === filterStatus);
  });

  const getStatusInfo = (st: WeldingRecord['status']) => {
    if (st === 'passed') return { text: 'Норма', cls: 'badge-passed' };
    if (st === 'rejected') return { text: 'Брак', cls: 'badge-rejected' };
    return { text: 'На испытании', cls: 'badge-testing' };
  };

  return (
    <div className="wd-container">
      <div className="wd-stats">
        <div className="wd-stat-card">
          <span className="wd-stat-num">{records.length}</span>
          <span className="wd-stat-lbl">Образцов</span>
        </div>
        <div className="wd-stat-card">
          <span className="wd-stat-num wd-green">
            {records.filter((r) => r.status === 'passed').length}
          </span>
          <span className="wd-stat-lbl">Норма</span>
        </div>
        <div className="wd-stat-card">
          <span className="wd-stat-num wd-red">
            {records.filter((r) => r.status === 'rejected').length}
          </span>
          <span className="wd-stat-lbl">Брак</span>
        </div>
      </div>

      <div
        className="wd-tabs"
        style={{ gridTemplateColumns: canEdit ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)' }}
      >
        <button
          className={`wd-tab ${activeTab === 'journal' ? 'active' : ''}`}
          onClick={() => { setEditingRecord(null); setActiveTab('journal'); }}
        >
          📋 Испытания
        </button>
        {canEdit && (
          <button
            className={`wd-tab wd-tab-add ${activeTab === 'add' ? 'active' : ''}`}
            onClick={() => { setEditingRecord(null); setActiveTab('add'); }}
          >
            {editingRecord ? '✏️ Правка' : '➕ Добавить'}
          </button>
        )}
        <button
          className={`wd-tab ${activeTab === 'chemistry' ? 'active' : ''}`}
          onClick={() => { setEditingRecord(null); setActiveTab('chemistry'); }}
        >
          🧪 Химанализ
        </button>
      </div>

      {syncMessage && <div className="wd-sync-ok">{syncMessage}</div>}
      {syncError && <div className="wd-chem-warn">⚠️ {syncError}</div>}
      {isSaving && <div className="wd-sync-wait">⏳ Синхронизация с базой...</div>}

      {activeTab === 'journal' && (
        <div>
          <div className="wd-search-bar">
            <input
              type="text"
              className="wd-search"
              placeholder="Поиск по образцу, окалине..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {isAdmin && (
              <>
                <button type="button" className="wd-tab wd-btn-google" onClick={() => setShowUsersAdmin(true)}>
                  👥 Пользователи
                </button>
                <button type="button" className="wd-tab wd-btn-google" onClick={handleGoogleSync} disabled={isSaving}>
                  📥 Из Google
                </button>
              </>
            )}
            <button type="button" className="wd-tab wd-btn-refresh" onClick={loadRecordsFromCloud} disabled={isLoadingData}>
              🔄
            </button>
          </div>

          <div className="wd-filters">
            {(['all', 'passed', 'testing', 'rejected'] as const).map((st) => (
              <button key={st} className={filterStatus === st ? 'active' : ''} onClick={() => setFilterStatus(st)}>
                {st === 'all' && 'Все'}
                {st === 'passed' && 'Норма'}
                {st === 'testing' && 'Испытания'}
                {st === 'rejected' && 'Брак'}
              </button>
            ))}
          </div>

          {isLoadingData ? (
            <div className="wd-sync-wait">⏳ Загрузка из общей базы...</div>
          ) : (
            <div className="wd-list">
              {filteredRecords.map((rec) => {
                const st = getStatusInfo(rec.status);
                const badChem = rec.chemistry ? CHEM_ELEMENTS.filter((el) => isChemOutOfRange(el, rec.chemistry[el])) : [];
                return (
                  <div key={rec.id} className="wd-card" onClick={() => setSelectedRecord(rec)}>
                    <div className="wd-card-top">
                      <div>
                        <span className="wd-date">{rec.date} • Окалина: {rec.scaleProducer} (КБ {rec.oxygenBalanceAvg}%)</span>
                        <h4>{rec.sampleName}</h4>
                      </div>
                      <span className={`wd-badge ${st.cls}`}>{st.text}</span>
                    </div>

                    <div className="wd-timings">
                      <div><span>Нагрузка</span><b>{rec.loadKn} кН</b></div>
                      <div><span>Прогиб</span><b>{rec.deflectionMm} мм</b></div>
                      <div><span>Твердость</span><b>{rec.hardnessAvg} HB</b></div>
                    </div>

                    <div className="wd-timings wd-timings-sub">
                      <div><span>Реакция / Слив</span><b>{rec.reactionTime} с / {rec.pouringTime} с</b></div>
                      <div><span>Нагружение</span><b>{rec.loadingSide}</b></div>
                      <div><span>Дефекты</span><b className={rec.hasDefects === 'Да' ? 'wd-red' : 'wd-green'}>{rec.hasDefects}</b></div>
                    </div>

                    {badChem.length > 0 && (
                      <div className="wd-chem-warn">⚠️ Отклонения по химии: <b>{badChem.join(', ')}</b></div>
                    )}
                    {rec.notes && <p className="wd-comp-text">{rec.notes}</p>}

                    <div className="wd-card-bottom">
                      <div className="wd-media-icons">
                        {rec.fracturePhoto && <span>📷 Фото</span>}
                        {rec.videoUrl && <span>🎥 Видео</span>}
                        {rec.loadGraphUrl && <span>📄 PDF</span>}
                      </div>
                      <span className="wd-author">{rec.author}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'add' && canEdit && (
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

      {activeTab === 'chemistry' && (
        <ChemistrySummaryTab
          records={records}
          onSelectRecord={(rec) => setSelectedRecord(rec)}
        />
      )}

      {selectedRecord && (
        <RecordDetailModal
          record={selectedRecord}
          canEdit={canEdit}
          canDelete={isAdmin}
          onEdit={(rec) => {
            setSelectedRecord(null);
            setEditingRecord(rec);
            setActiveTab('add');
          }}
          onDelete={handleDeleteRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}

      {showUsersAdmin && isAdmin && (
        <UsersAdminModal onClose={() => setShowUsersAdmin(false)} />
      )}
    </div>
  );
};

export default WeldingDashboard;

