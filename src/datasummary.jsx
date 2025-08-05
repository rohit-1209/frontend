import React from 'react';
import './datasummary.css';

const DataSummary = ({ summary, columnTypes }) => {
  return (
    <div className="data-summary-container">
      <h3 className="summary-heading">Data Summary</h3>

      <div className="summary-box">
        <h4>Basic Information</h4>
        <ul>
          <li><strong>Total Rows:</strong> {summary?.rows}</li>
          <li><strong>Total Columns:</strong> {summary?.columns}</li>
          <li><strong>Duplicate Rows:</strong> {summary?.row_duplicates}</li>
        </ul>
      </div>

      <div className="summary-box">
        <h4>Column Types</h4>
        <div className="column-group">
          <p><strong>Numerical Columns:</strong></p>
          <ul>
            {columnTypes?.numerical?.length ? columnTypes.numerical.map(col => (
              <li key={col}>{col}</li>
            )) : <li>None</li>}
          </ul>
        </div>
        <div className="column-group">
          <p><strong>Categorical Columns:</strong></p>
          <ul>
            {columnTypes?.categorical?.length ? columnTypes.categorical.map(col => (
              <li key={col}>{col}</li>
            )) : <li>None</li>}
          </ul>
        </div>
        <div className="column-group">
          <p><strong>Date Columns:</strong></p>
          <ul>
            {columnTypes?.date?.length ? columnTypes.date.map(col => (
              <li key={col}>{col}</li>
            )) : <li>None</li>}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DataSummary;
