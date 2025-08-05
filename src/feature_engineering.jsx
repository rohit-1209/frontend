import React, { useState, useEffect } from 'react';
 
const FeatureEngineering = ({ filename, sheetName, onChangesApplied }) => {
  const [activeTab, setActiveTab] = useState('onehot');
  const [selectedOptions, setSelectedOptions] = useState({
    onehot: [],
    splitting: [],
    concat: [],
  });
  const [categoricalColumns, setCategoricalColumns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [oneHotPreviewResponse, setOneHotPreviewResponse] = useState(null);
  const [concatDelimiter, setConcatDelimiter] = useState('');
  const [concatNewColumn, setConcatNewColumn] = useState('');
  const [concatPreviewResponse, setConcatPreviewResponse] = useState(null);

  const [splitDelimiters, setSplitDelimiters] = useState({});
  const [splitPreviewResponse, setSplitPreviewResponse] = useState(null);

  useEffect(() => {
    if (!filename) return;

    setLoading(true);
    setError(null);

    const fetchCategoricalColumns = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(
          `${process.env.REACT_APP_BASE_URL}/updated_overview?Filename=${encodeURIComponent(
            filename.endsWith('_copy') ? filename : `${filename}_copy`
          )}`,
          {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (!res.ok) throw new Error('Failed to fetch column types');

        const data = await res.json();
        const categoricalCols = data.column_types?.categorical || [];
        setCategoricalColumns(categoricalCols);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCategoricalColumns();
  }, [filename]);

  const handleCheckboxChange = (tab, option) => {
    setSelectedOptions((prev) => {
      const isSelected = prev[tab].includes(option);
      return {
        ...prev,
        [tab]: isSelected
          ? prev[tab].filter((item) => item !== option)
          : [...prev[tab], option],
      };
    });
  };

  const handleSplitDelimiterChange = (column, value) => {
    setSplitDelimiters((prev) => ({ ...prev, [column]: value }));
  };

  // Helper function to notify parent component of changes
  const notifyChangesApplied = () => {
    if (onChangesApplied && typeof onChangesApplied === 'function') {
      onChangesApplied();
    }
  };

  const handleOneHotPreview = async () => {
    if (selectedOptions.onehot.length === 0) {
      alert('Please select at least one column for one-hot encoding');
      return;
    }

    setLoading(true);
    setOneHotPreviewResponse(null);
    setError(null);

    const payload = {
      table_name: filename,
      sheet_name: sheetName,
      operation: 'one_hot',
      columns: selectedOptions.onehot,
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.REACT_APP_BASE_URL}/feature_engineering`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setOneHotPreviewResponse({
          error: data.error || 'Unknown error',
          available_categorical_columns: data.available_categorical_columns,
        });
      } else {
        setOneHotPreviewResponse({
          success: true,
          message: data.message,
          processed_columns: data.processed_columns,
        });

        // Notify parent component that changes were applied
        notifyChangesApplied();
      }
    } catch (err) {
      setOneHotPreviewResponse({ error: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleConcatPreview = async () => {
    const selected = selectedOptions.concat;

    if (selected.length < 2) {
      alert('Please select at least two columns to concatenate');
      return;
    }

    if (!concatDelimiter || !concatNewColumn) {
      alert('Please provide both delimiter and new column name');
      return;
    }

    setLoading(true);
    setConcatPreviewResponse(null);

    const payload = {
      table_name: filename,
      sheet_name: sheetName,
      operation: 'concatenate',
      columns: [
        {
          columns: selected,
          new_column: concatNewColumn,
          delimiter: concatDelimiter,
        },
      ],
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.REACT_APP_BASE_URL}/feature_engineering`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setConcatPreviewResponse({
          error: data.error || 'Unknown error',
          available_categorical_columns: data.available_categorical_columns,
        });
      } else {
        setConcatPreviewResponse({
          success: true,
          message: data.message,
          selectedColumns: selected,
          delimiter: concatDelimiter,
          newColumn: concatNewColumn,
        });

        // Notify parent component that changes were applied
        notifyChangesApplied();
      }
    } catch (err) {
      setConcatPreviewResponse({ error: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSplitPreview = async () => {
    const selected = selectedOptions.splitting;

    if (selected.length === 0) {
      alert('Please select at least one column to split');
      return;
    }

    const missingDelimiters = selected.filter((col) => !splitDelimiters[col]);
    if (missingDelimiters.length > 0) {
      alert(`Please provide delimiters for: ${missingDelimiters.join(', ')}`);
      return;
    }

    setLoading(true);
    setSplitPreviewResponse(null);

    const payload = {
      table_name: filename,
      sheet_name: sheetName,
      operation: 'split',
      columns: selected.map((col) => ({
        column: col,
        delimiter: splitDelimiters[col],
      })),
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.REACT_APP_BASE_URL}/feature_engineering`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setSplitPreviewResponse({
          error: data.error || 'Unknown error',
          available_categorical_columns: data.available_categorical_columns,
        });
      } else {
        setSplitPreviewResponse({
          preview_data: data.preview_data,
          columns: payload.columns,
        });

        // Notify parent component that changes were applied
        notifyChangesApplied();
      }
    } catch (err) {
      setSplitPreviewResponse({ error: err.message });
    } finally {
      setLoading(false);
    }
  };

  if (error) return <div className="text-danger">Error: {error}</div>;

  return (
    <div className="tabs-container mt-5">
      <h3>Feature Engineering</h3>
      {loading && (
        <div className="alert alert-info p-2 mt-2" style={{ fontSize: '0.85rem' }}>
          Loading...
        </div>
      )}

      <ul className="nav nav-tabs mt-3">
        {['onehot', 'splitting', 'concat'].map((key) => (
          <li className="nav-item" key={key}>
            <button
              className={`nav-link ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              {key === 'onehot' ? 'One Hot Encoding' : key === 'splitting' ? 'Splitting' : 'Concatenation'}
            </button>
          </li>
        ))}
      </ul>

      <div className="tab-content p-3" style={{ border: 'none', borderTop: '1px solid #dee2e6' }}>
        {activeTab === 'onehot' && (
          <div>
            <TabContent
              tabName="One Hot Encoding"
              options={categoricalColumns}
              selected={selectedOptions.onehot}
              onChange={(option) => handleCheckboxChange('onehot', option)}
            />
            <button
              className="btn btn-primary btn-sm mt-2"
              onClick={handleOneHotPreview}
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Preview'}
            </button>

            {oneHotPreviewResponse && (
              // <div className={`mt-3 p-3  ${oneHotPreviewResponse.error ? 'bg-danger' : 'bg-success'} text-white`}>
              <div
  className="mt-3 p-3"
  style={{fontFamily: 'Helvetica, Arial, sans-serif',padding: '16px',marginTop: '16px',backgroundColor: 'rgb(238, 250, 240)',   color: 'rgb(40, 125, 60)',border: '1px solid rgb(90, 202, 117)', }}
>
                {oneHotPreviewResponse.error ? (
                  <>
                    <h5>Error</h5>
                    <p>{oneHotPreviewResponse.error}</p>
                    {oneHotPreviewResponse.available_categorical_columns && (
                      <p>
                        Available categorical columns:{' '}
                        {oneHotPreviewResponse.available_categorical_columns.join(', ')}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h5>Success</h5>
                    <p>{oneHotPreviewResponse.message}</p>
                    <ul>
                      {oneHotPreviewResponse.processed_columns.map((col, idx) => (
                        <li key={idx}>{col}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'splitting' && (
          <div>
            <TabContent
              tabName="Splitting"
              options={categoricalColumns}
              selected={selectedOptions.splitting}
              onChange={(option) => handleCheckboxChange('splitting', option)}
            />
            {selectedOptions.splitting.length > 0 && (
              <div className="mt-3">
                {selectedOptions.splitting.map((col, idx) => (
                  <div className="form-group mb-2" key={idx}>
                    <label>Delimiter for <strong>{col}</strong></label>
                    <input
                      type="text"
                      className="form-control"
                      value={splitDelimiters[col] || ''}
                      onChange={(e) => handleSplitDelimiterChange(col, e.target.value)}
                      placeholder="e.g., - or |"
                    />
                  </div>
                ))}
                <button
                  className="btn btn-primary btn-sm mt-2"
                  onClick={handleSplitPreview}
                  disabled={loading}
                >
                  {loading ? 'Processing...' : 'Preview'}
                </button>
              </div>
            )}
       {splitPreviewResponse && (
  // <div className={`mt-3 p-3 rounded ${splitPreviewResponse.error ? 'bg-danger' : 'bg-success'} text-white`}>
  <div
  className="mt-3 p-3"
  style={{fontFamily: 'Helvetica, Arial, sans-serif',padding: '16px',marginTop: '16px',backgroundColor: 'rgb(238, 250, 240)',   color: 'rgb(40, 125, 60)',border: '1px solid rgb(90, 202, 117)', }}
>
    {splitPreviewResponse.error ? (
      <>
        <h5>Error</h5>
        <p>{splitPreviewResponse.error}</p>
        {splitPreviewResponse.available_categorical_columns && (
          <p>
            Available categorical columns:{' '}
            {splitPreviewResponse.available_categorical_columns.join(', ')}
          </p>
        )}
      </>
    ) : (
      <>
        <h5>Preview of Split Results</h5>
        <div className="table-responsive bg-light p-2 rounded text-dark">
          <table className="table table-bordered table-sm">
            <thead>
              <tr>
                <th>Original Column</th>
                {splitPreviewResponse.columns?.flatMap((col) =>
                  (col.new_columns || ['Split 1', 'Split 2', 'Split 3']).map((newCol, i) => (
                    <th key={`${col.column}-${i}`}>{newCol}</th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {Array.isArray(splitPreviewResponse.preview_data) &&
                splitPreviewResponse.preview_data.slice(0, 3).map((row, idx) => (
                  <tr key={idx}>
                    <td>{row.original}</td>
                    {splitPreviewResponse.columns?.flatMap((col) =>
                      (col.new_columns || []).map((newCol, i) => (
                        <td key={`${idx}-${newCol}`}>{row[newCol] || ''}</td>
                      ))
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2">Showing first 3 rows of split data</p>
      </>
    )}
  </div>
)}

          </div>
        )}

        {activeTab === 'concat' && (
          <div>
            <TabContent
              tabName="Concatenation"
              options={categoricalColumns}
              selected={selectedOptions.concat}
              onChange={(option) => handleCheckboxChange('concat', option)}
            />

            {selectedOptions.concat.length >= 2 && (
              <div className="mt-3">
                <div className="form-group">
                  <label>Delimiter</label>
                  <input
                    type="text"
                    className="form-control"
                    value={concatDelimiter}
                    onChange={(e) => setConcatDelimiter(e.target.value)}
                    placeholder="e.g., _ or - or space"
                  />
                </div>
                <div className="form-group mt-2">
                  <label>New Column Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={concatNewColumn}
                    onChange={(e) => setConcatNewColumn(e.target.value)}
                    placeholder="e.g., full_name"
                  />
                </div>
                <button
                  className="btn btn-primary btn-sm mt-2"
                  onClick={handleConcatPreview}
                  disabled={loading}
                >
                  {loading ? 'Processing...' : 'Preview'}
                </button>
              </div>
            )}

            {concatPreviewResponse && (
              // <div className={`mt-3 p-3 rounded ${concatPreviewResponse.error ? 'bg-danger' : 'bg-success'} text-white`}>
              <div
  className="mt-3 p-3"
  style={{fontFamily: 'Helvetica, Arial, sans-serif',padding: '16px',marginTop: '16px',backgroundColor: 'rgb(238, 250, 240)',   color: 'rgb(40, 125, 60)',border: '1px solid rgb(90, 202, 117)', }}
>
                {concatPreviewResponse.error ? (
                  <>
                    <h5>Error</h5>
                    <p>{concatPreviewResponse.error}</p>
                    {concatPreviewResponse.available_categorical_columns && (
                      <p>
                        Available categorical columns:{' '}
                        {concatPreviewResponse.available_categorical_columns.join(', ')}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h5>Concatenation Preview</h5>
                    <p>{concatPreviewResponse.message}</p>
                    <ul>
                      <li>New column: <strong>{concatPreviewResponse.newColumn}</strong></li>
                      <li>Selected columns: {concatPreviewResponse.selectedColumns.join(', ')}</li>
                      <li>Delimiter: "{concatPreviewResponse.delimiter}"</li>
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const TabContent = ({ tabName, options, selected, onChange }) => (
  <div>
    <h5>{tabName}</h5>
    <div className="form-group mt-3">
      <label>Select columns:</label>
      <div
        style={{
          maxHeight: '200px',
          overflowY: 'auto',
          border: '1px solid #ccc',
          padding: '10px',
        }}
      >
        {options.length === 0 ? (
          <p>No categorical columns available</p>
        ) : (
          options.map((opt, index) => (
            <div key={index} className="form-check d-flex align-items-center" style={{ gap: '6px' }}>
              <input
                type="checkbox"
                className="form-check-input"
                style={{ transform: 'scale(0.6)', margin: '2px', cursor: 'pointer' }}
                id={`${tabName}-${index}`}
                value={opt}
                checked={selected.includes(opt)}
                onChange={() => onChange(opt)}
              />
              <label className="form-check-label" htmlFor={`${tabName}-${index}`} style={{ fontSize: '0.85rem' }}>
                {opt}
              </label>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);

export default FeatureEngineering;
