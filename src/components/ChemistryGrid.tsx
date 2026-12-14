import React from 'react';
import {
  type ChemicalComposition,
  type ChemElementKey,
  CHEM_ELEMENTS,
  CHEM_TARGETS,
  isChemOutOfRange,
} from '../services/weldingStorage';

interface ChemistryGridProps {
  chemistry: ChemicalComposition;
  onChange: (el: ChemElementKey, value: string) => void;
}

const ChemistryGrid: React.FC<ChemistryGridProps> = ({ chemistry, onChange }) => {
  return (
    <div className="wf-chem-grid">
      {CHEM_ELEMENTS.map((el) => {
        const val = chemistry[el] || '';
        const out = isChemOutOfRange(el, val);
        const target = CHEM_TARGETS[el]?.label;
        return (
          <div key={el} className={`wf-chem-cell ${out ? 'chem-alert' : ''}`}>
            <label>
              {el} {target && <small>({target})</small>}
            </label>
            <input
              type="text"
              placeholder="0.00"
              value={val}
              onChange={(e) => onChange(el, e.target.value)}
            />
          </div>
        );
      })}
    </div>
  );
};

export default ChemistryGrid;
