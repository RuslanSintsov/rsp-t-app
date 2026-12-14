import React, { useState, useEffect } from 'react';
import type { IUser } from '../services/api';
import { type WeldingRecord, weldingStorage } from '../services/weldingStorage';
import WeldingForm from './WeldingForm';
import './WeldingDashboard.css';

interface WeldingDashboardProps {
  user: IUser | null;
}

const WeldingDashboard: React.FC<WeldingDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'journal' | 'add' | 'recipes'>('journal');
  const [records, setRecords] = useState<WeldingRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'passed' | 'testing' | 'rejected'>('all');
  const [selectedRecord, setSelectedRecord] = useState<WeldingRecord | null>(null);

  useEffect(() => {
    setRecords(weldingStorage.getAll());
  }, []);

  const handleSaveRecord = (newRecord: WeldingRecord) => {
    const updated = [newRecord, ...records];
    if (weldingStorage.saveAll(updated)) {
      setRecords(updated);
      setActiveTab('journal');
    } else {
      alert('Память браузера переполнена. Попробуйте загрузить фото меньшего размера.');
    }
  };

  const handleDeleteRecord = (id: string) => {
    if (window.confirm('Удалить эту запись из журнала?')) {
      const updated = records.filter((r) => r.id !== id);
      weldingStorage.saveAll(updated);
      setRecords(updated);
      setSelectedRecord(null);
    }
  };

  const filteredRecords = records.filter((r) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.jointNumber.toLowerCase().includes(q) ||
      r.recipeName.toLowerCase().includes(q) ||
      r.componentChanges.toLowerCase().includes(q);
    const matchesStatus = filterStatus === 'all' || r.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusInfo = (st: WeldingRecord['status']) => {
    if (st === 'passed') return { text: 'Годен', cls: 'badge-passed' };
    if (st === 'rejected') return { text: 'Брак', cls: 'badge-rejected' };
    return { text: 'На испытании', cls: 'badge-testing' };
  };

  const authorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Специалист';

  return (
    <div className="wd-container">
      {/* Счетчики сверху */}
      <div className="wd-stats">
        <div className="wd-stat-card">
          <span className="wd-stat-num">{records.length}</span>
          <span className="wd-stat-lbl">Всего сварок</span>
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
          onClick={() => setActiveTab('journal')}
        >
          📋 Журнал
        </button>
        <button
          className={`wd-tab wd-tab-add ${activeTab === 'add' ? 'active' : ''}`}
          onClick={() => setActiveTab('add')}
        >
          ➕ Новая сварка
        </button>
        <button
          className={`wd-tab ${activeTab === 'recipes' ? 'active' : ''}`}
          onClick={() => setActiveTab('recipes')}
        >
          🧪 Рецепты
        </button>
      </div>

      {/* Вкладка 1: Журнал */}
      {activeTab === 'journal' && (
        <div>
          <input
            type="text"
            className="wd-search"
            placeholder="Поиск по стыку, рецепту или компонентам..."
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
              return (
                <div
                  key={rec.id}
                  className="wd-card"
                  onClick={() => setSelectedRecord(rec)}
                >
                  <div className="wd-card-top">
                    <div>
                      <span className="wd-date">{rec.date}</span>
                      <h4>{rec.jointNumber}</h4>
                    </div>
                    <span className={`wd-badge ${st.cls}`}>{st.text}</span>
                  </div>

                  <div className="wd-recipe-line">
                    <strong>Рецепт:</strong> {rec.recipeName} ({rec.railType})
                  </div>

                  <div className="wd-timings">
                    <div>
                      <span>Подогрев</span>
                      <b>{rec.preheatTime} с</b>
                    </div>
                    <div>
                      <span>Реакция</span>
                      <b>{rec.reactionTime} с</b>
                    </div>
                    <div>
                      <span>Слив</span>
                      <b>{rec.pouringTime} с</b>
                    </div>
                  </div>

                  <p className="wd-comp-text">{rec.componentChanges}</p>

                  <div className="wd-card-bottom">
                    <div className="wd-media-icons">
                      {rec.fracturePhoto && <span>📷 Фото</span>}
                      {rec.videoUrl && <span>🎥 Видео</span>}
                    </div>
                    <span className="wd-author">{rec.author}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Вкладка 2: Форма добавления */}
      {activeTab === 'add' && (
        <WeldingForm
          authorName={authorName}
          onSave={handleSaveRecord}
          onCancel={() => setActiveTab('journal')}
        />
      )}

      {/* Вкладка 3: История рецептов */}
      {activeTab === 'recipes' && (
        <div className="wd-recipes">
          <h3>Рецептуры и изменения состава</h3>
          {records.map((rec) => (
            <div key={rec.id} className="wd-recipe-card">
              <div className="wd-recipe-head">
                <strong>{rec.recipeName}</strong>
                <span>{rec.date}</span>
              </div>
              <p>{rec.componentChanges}</p>
              <small>
                Реакция: {rec.reactionTime} с • Слив: {rec.pouringTime} с • {getStatusInfo(rec.status).text}
              </small>
            </div>
          ))}
        </div>
      )}

      {/* Модальное окно деталей */}
      {selectedRecord && (
        <div className="wd-modal" onClick={() => setSelectedRecord(null)}>
          <div className="wd-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="wd-modal-head">
              <h3>{selectedRecord.jointNumber}</h3>
              <button onClick={() => setSelectedRecord(null)}>✕</button>
            </div>
            <p><strong>Дата:</strong> {selectedRecord.date}</p>
            <p><strong>Рельс:</strong> {selectedRecord.railType}</p>
            <p><strong>Рецепт:</strong> {selectedRecord.recipeName}</p>
            <p><strong>Состав:</strong> {selectedRecord.componentChanges}</p>
            <p>
              <strong>Время:</strong> подогрев {selectedRecord.preheatTime} с / реакция{' '}
              {selectedRecord.reactionTime} с / слив {selectedRecord.pouringTime} с
            </p>
            {selectedRecord.notes && <p><strong>Примечания:</strong> {selectedRecord.notes}</p>}

            {selectedRecord.fracturePhoto && (
              <div className="wd-modal-photo">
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
                🎥 Смотреть видео сварки
              </a>
            )}

            <div className="wd-modal-actions">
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
