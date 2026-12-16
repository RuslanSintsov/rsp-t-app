import React, { useState, useEffect } from 'react';
import { authApi, type IStoredUser } from '../services/api';

interface UsersAdminModalProps {
  onClose: () => void;
}

const UsersAdminModal: React.FC<UsersAdminModalProps> = ({ onClose }) => {
  const [users, setUsers] = useState<IStoredUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const list = await authApi.fetchAllUsers();
      setUsers(list);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ошибка загрузки пользователей');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleChangeStatus = async (user: IStoredUser, newStatus: 'approved' | 'banned') => {
    setBusyId(user.id);
    try {
      const updated: IStoredUser = {
        ...user,
        status: newStatus,
        isActive: newStatus === 'approved',
      };
      await authApi.saveUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ошибка обновления статуса');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectDelete = async (user: IStoredUser) => {
    if (!window.confirm(`Отклонить и удалить заявку пользователя ${user.lastName} ${user.firstName}?`)) {
      return;
    }
    setBusyId(user.id);
    try {
      await authApi.deleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ошибка удаления');
    } finally {
      setBusyId(null);
    }
  };

  const pendingUsers = users.filter((u) => u.status === 'pending');
  const activeUsers = users.filter((u) => u.status === 'approved');
  const bannedUsers = users.filter((u) => u.status === 'banned');

  return (
    <div className="wd-modal" onClick={onClose}>
      <div className="wd-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }}>
        <div className="wd-modal-head">
          <h3>👥 Управление пользователями и заявками</h3>
          <button onClick={onClose}>✕</button>
        </div>

        {isLoading ? (
          <p style={{ textAlign: 'center', padding: '1.5rem' }}>⏳ Загрузка списка сотрудников...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* 1. Заявки на согласование */}
            <div>
              <h4 style={{ margin: '0 0 0.5rem', color: '#b45309' }}>
                ⏳ Заявки на регистрацию ({pendingUsers.length})
              </h4>
              {pendingUsers.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>Новых заявок нет.</p>
              ) : (
                pendingUsers.map((u) => (
                  <div
                    key={u.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      padding: '0.75rem',
                      background: '#fef3c7',
                      borderRadius: '8px',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <div>
                      <strong>{u.lastName} {u.firstName}</strong> — <b>{u.role}</b>
                      <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                        Тел: {u.phone || '—'} • Email: {u.email}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        disabled={busyId === u.id}
                        onClick={() => handleChangeStatus(u, 'approved')}
                        style={{
                          padding: '0.45rem 0.75rem',
                          background: '#16a34a',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        ✅ Согласовать
                      </button>
                      <button
                        disabled={busyId === u.id}
                        onClick={() => handleRejectDelete(u)}
                        style={{
                          padding: '0.45rem 0.75rem',
                          background: '#dc2626',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        ❌ Отклонить
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 2. Действующие сотрудники */}
            <div>
              <h4 style={{ margin: '0 0 0.5rem', color: '#166534' }}>
                ✅ Действующие сотрудники ({activeUsers.length})
              </h4>
              {activeUsers.map((u) => {
                const isSelf = u.email.toLowerCase() === 'maeestro@list.ru';
                return (
                  <div
                    key={u.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      padding: '0.7rem',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <div>
                      <strong>{u.lastName} {u.firstName}</strong> — <span style={{ color: '#0066cc', fontWeight: 600 }}>{u.role}</span>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Тел: {u.phone || '—'} • {u.email}
                      </div>
                    </div>
                    {isSelf ? (
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0066cc' }}>Администратор</span>
                    ) : (
                      <button
                        disabled={busyId === u.id}
                        onClick={() => handleChangeStatus(u, 'banned')}
                        style={{
                          padding: '0.4rem 0.75rem',
                          background: '#fee2e2',
                          color: '#991b1b',
                          border: 'none',
                          borderRadius: '6px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        🚫 Бан (уволен)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 3. Забаненные */}
            {bannedUsers.length > 0 && (
              <div>
                <h4 style={{ margin: '0 0 0.5rem', color: '#991b1b' }}>
                  🚫 Заблокированные ({bannedUsers.length})
                </h4>
                {bannedUsers.map((u) => (
                  <div
                    key={u.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.65rem',
                      background: '#fef2f2',
                      borderRadius: '8px',
                      marginBottom: '0.4rem',
                    }}
                  >
                    <div>
                      <strong>{u.lastName} {u.firstName}</strong> ({u.role}) — {u.email}
                    </div>
                    <button
                      disabled={busyId === u.id}
                      onClick={() => handleChangeStatus(u, 'approved')}
                      style={{
                        padding: '0.35rem 0.65rem',
                        background: '#e2e8f0',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Разбанить
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="wd-modal-actions" style={{ marginTop: '1.25rem' }}>
          <button className="wf-btn-secondary" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

export default UsersAdminModal;
