import React, { useState } from 'react';
function HandleMissingValues({ columns, filename, sheetName }) {
  const [selectedColumns, setSelectedColumns] = useState([]);
  const [strategy, setStrategy] = useState('remove');
  const [isLoading, setIsLoading] = useState(false);
  const [operationResult, setOperationResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const orangeStyles = {
    messageContainer: {
      fontFamily: 'Helvetica, Arial, sans-serif',
      padding: '16px',
      marginTop: '16px'
    },
    success: {
      backgroundColor: '#EEFAF0',
      color: '#287D3C',
      border: '1px solid #5ACA75'
    },
    error: {
      backgroundColor: '#FEEFEF',
      color: '#DA1414',
      border: '1px solid #F48989'
    }
  };

  const handleColumnsChange = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions).map(option => option.value);
    setSelectedColumns(selectedOptions);
  };

  const handleStrategyChange = (e) => {
    setStrategy(e.target.value);
  };


  const handleCheckboxChange = (e, column) => {
  if (e.target.checked) {
    setSelectedColumns(prev => [...prev, column]);
  } else {
    setSelectedColumns(prev => prev.filter(c => c !== column));
  }
};


  const handleApplyStrategy = async () => {
    if (selectedColumns.length === 0) {
      setErrorMessage('Please select at least one column.');
      return;
    }

    setIsLoading(true);
    setOperationResult(null);
    setErrorMessage('');

    try {
      const token = localStorage.getItem('token');

      // Map the UI strategy options to API values
      let action, method;
      
      if (strategy === 'remove') {
        action = 'remove';
        method = null;
      } else {
        action = 'fill';
        
        // Map UI strategy options to API method values
        switch (strategy) {
          case 'mean': method = 'mean'; break;
          case 'median': method = 'median'; break;
          case 'mode': method = 'mode'; break;
          case 'forward': method = 'ffill'; break;
          case 'backward': method = 'bfill'; break;
          case 'zero': method = 'zero'; break;
          default: method = 'mean';
        }
      }

      // Prepare the payload
      const payload = {
        table_name: filename,
        columns: selectedColumns,
        action: action,
        method: method
      };

      console.log('Sending payload:', payload);

      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/handle/fill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to handle missing values');
      }

      setOperationResult({
        success: true,
        message: data.message,
        columnsProcessed: data.columns_processed || selectedColumns
      });

    } catch (error) {
      console.error('Error handling missing values:', error);
      setErrorMessage(error.message || 'Error handling missing values');
      setOperationResult({
        success: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-body">
        <h6 className="card-title">Handle Missing Values</h6>
        {/* <div className="form-group">
          <label htmlFor="missingValuesColumn">Select column(s):</label>
          <select 
            className="form-control" 
            id="missingValuesColumn" 
            multiple 
            style={{ height: '150px' }}
            value={selectedColumns}
            onChange={handleColumnsChange}
          >
            {columns.length > 0 ? (
              columns.map((column, index) => (
                <option key={index} value={column}>{column}</option>
              ))
            ) : (
              <option disabled>Loading columns...</option>
            )}
          </select>
        </div>
         */}

        <div className="form-group">
          <label>Select column(s):</label>
          {columns.length > 0 ? (
            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ccc', padding: '10px' }}>
              {columns.map((column, index) => (
                // <div key={index} className="form-check">
                <div key={index} className="form-check d-flex align-items-center" style={{ gap: '6px' }}>
                  <input
                    type="checkbox"
                    className="form-check-input"
                    style={{ transform: 'scale(0.8)' }}
                    id={`missing-${index}`}
                    value={column}
                    checked={selectedColumns.includes(column)}
                    onChange={(e) => handleCheckboxChange(e, column)}
                  />
                  <label className="form-check-label" style={{ fontSize: '0.85rem' }} htmlFor={`missing-${index}`}>
                    {column}
                  </label>
                </div>
              ))}
            </div>
          ) : (
            <p>Loading columns...</p>
          )}
        </div>

        <div className="form-group mt-2">
          <label htmlFor="missingValuesStrategy">Strategy:</label>
          <select 
            className="form-control" 
            id="missingValuesStrategy"
            value={strategy}
            onChange={handleStrategyChange}
          >
            <option value="remove">Remove rows</option>
            <option value="mean">Replace with mean</option>
            <option value="median">Replace with median</option>
            <option value="mode">Replace with mode</option>
            <option value="forward">Forward fill</option>
            <option value="backward">Backward fill</option>
            <option value="zero">Replace with zero</option>
          </select>
        </div>
        
        <button 
          className="btn btn-primary btn-sm mt-2" 
          onClick={handleApplyStrategy}
          disabled={isLoading || selectedColumns.length === 0}
        >
          {isLoading ? 'Processing...' : 'Apply Strategy'}
        </button>
        
        {errorMessage && (
          <div 
            style={{...orangeStyles.messageContainer, ...orangeStyles.error}}
            role="alert"
          >
            {errorMessage}
          </div>
        )}
        
        {operationResult && operationResult.success && (
          <div 
            style={{...orangeStyles.messageContainer, ...orangeStyles.success}}
          >
            <p>{operationResult.message}</p>
            {operationResult.columnsProcessed && (
              <p><strong>Columns processed:</strong> {operationResult.columnsProcessed.join(', ')}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default HandleMissingValues;

