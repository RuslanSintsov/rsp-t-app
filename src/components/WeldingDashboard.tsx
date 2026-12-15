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
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'passed' | 'testing' | 'rejected'>('all');
  const [selectedRecord, setSelectedRecord] = useState<ExtendedRecord | null>(null);
  const [editingRecord, setEditingRecord] = useState<ExtendedRecord | null>(null);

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

  const handleSaveRecord = async (savedRecord: ExtendedRecord) => {
    setIsSaving(true);
    setSyncError(null);
    try {
      await weldingStorage.upsert(savedRecord);
      const exists = records.some((r) => r.id === savedRecord.id);
      const updated = exists
        ? records.map((r) => (r.id === savedRecord.id ? savedRecord : r))
        : [savedRecord, ...records];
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
    if (st === 'passed') return { text: 'Годен', cls: 'badge-passed' };
    if (st === 'rejected') return { text: 'Брак', cls: 'badge-rejected' };
    return { text: 'На испытании', cls: 'badge-testing' };
  };

  const getOutOfRangeElements = (rec: ExtendedRecord) => {
    if (!rec.chemistry) return [];
    return CHEM_ELEMENTS.filter((el) => isChemOutOfRange(el, rec.chemistry[el]));
  };

  const authorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Специалист';
