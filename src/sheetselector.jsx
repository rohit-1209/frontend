import React, { useState } from 'react';
import './sheetselector.css';

const SheetSelector = ({ sheetNames, onSelectSheet }) => {
  const [selected, setSelected] = useState('');

  const handleChange = (e) => {
    const selectedSheet = e.target.value;
    setSelected(selectedSheet);
    onSelectSheet(selectedSheet);
  };

  return (
    <div>
      <label htmlFor="sheetDropdown"><strong>Select a Sheet:</strong></label>
      <select
        id="sheetDropdown"
        value={selected}
        onChange={handleChange}
        style={{
          marginLeft: '10px',
          padding: '5px',
          borderRadius: '4px',
          border: '1px solid #ccc',
          minWidth: '200px',
        }}
      >
        <option value="">-- Choose Sheet --</option>
        {sheetNames.map((name, idx) => (
          <option key={idx} value={name}>{name}</option>
        ))}
      </select>
    </div>
  );
};

export default SheetSelector;
