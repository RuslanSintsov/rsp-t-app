import React from 'react';
import {
  type WeldingRecord,
  CHEM_ELEMENTS,
  CHEM_TARGETS,
  isChemOutOfRange,
} from '../services/weldingStorage';

interface ChemistrySummaryTabProps {
  records: WeldingRecord[];
  onSelectRecord: (rec: WeldingRecord) => void;
}

const ChemistrySummaryTab: React.FC<ChemistrySummaryTabProps> = ({
  records,
  onSelectRecord,
}) => {
  return (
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
          onClick={() => onSelectRecord(rec)}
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
  );
};

export default ChemistrySummaryTab;
