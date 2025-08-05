import React, { useState, useEffect } from 'react';
import HandleMissingValues from './HandleMissingValues';
import ChangeDataTypes from './ChangeDataType';

function DataOperation({ filename, sheetName, reloadTrigger }) {
  const [activeTab, setActiveTab] = useState('removeColumns');
  const [columns, setColumns] = useState([]);
  const [selectedColumnsToRemove, setSelectedColumnsToRemove] = useState([]);
  const [selectedDuplicateColumns, setSelectedDuplicateColumns] = useState([]);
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
  
  useEffect(() => {
    // Fetch column names when component mounts or when filename/sheetName/reloadTrigger changes
    if (filename && sheetName) {
      fetchDataSummary();
    }
  }, [filename, sheetName, reloadTrigger]);
  
  const fetchDataSummary = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}/get_data?table_name=${encodeURIComponent(filename)}&sheet_name=${encodeURIComponent(sheetName)}`,
        { 
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await res.json();
      if (res.ok) {
        
        const allColumns = [
          ...(data.numerical_columns || []),
          ...(data.categorical_columns || []),
          ...(data.datetime_columns || [])
        ];
        
        // Remove duplicates if any
        const uniqueColumns = [...new Set(allColumns)];
        setColumns(uniqueColumns);
      } else {
        console.warn("Data summary error:", data.error);
      }
    } catch (err) {
      console.error("Error fetching data summary:", err);
    }
  };
  
  const handleTabClick = (tabName, e) => {
    e.preventDefault(); 
    setActiveTab(tabName);
    // Reset operation results when changing tabs
    setOperationResult(null);
    setErrorMessage('');
  };

  const handleRemoveColumnsChange = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions).map(option => option.value);
    setSelectedColumnsToRemove(selectedOptions);
  };

  const handleRemoveColumnsCheckboxChange = (e, column) => {
    if (e.target.checked) {
      setSelectedColumnsToRemove(prev => [...prev, column]);
    } else {
      setSelectedColumnsToRemove(prev => prev.filter(c => c !== column));
    }
  };

  // Handle duplicate columns checkbox change
  const handleDuplicateColumnsCheckboxChange = (e, column) => {
    if (e.target.checked) {
      setSelectedDuplicateColumns(prev => [...prev, column]);
    } else {
      setSelectedDuplicateColumns(prev => prev.filter(c => c !== column));
    }
  };

  // Handle "All" checkbox for duplicate columns
  const handleSelectAllDuplicateColumns = (e) => {
    if (e.target.checked) {
      setSelectedDuplicateColumns([...columns]);
    } else {
      setSelectedDuplicateColumns([]);
    }
  };

  const handleRemoveColumns = async () => {
    if (selectedColumnsToRemove.length === 0) {
      setErrorMessage('Please select at least one column to remove.');
      return;
    }
    
    setIsLoading(true);
    setOperationResult(null);
    setErrorMessage('');
    
    try {
      const token = localStorage.getItem('token');
      
      // Prepare the payload
      const payload = {
        table_name: filename,
        sheet_name: sheetName,
        columns: selectedColumnsToRemove
      };
      
      console.log('Sending payload:', payload);
      
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/manage_columns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove columns');
      }
      
      // Update the columns state with the remaining columns
      setColumns(data.remaining_columns);
      setOperationResult({
        success: true,
        message: 'Columns removed successfully!',
        remainingColumns: data.remaining_columns
      });
      
      // Reset selection
      setSelectedColumnsToRemove([]);
      
    } catch (error) {
      console.error('Error removing columns:', error);
      setErrorMessage(error.message || 'Error removing columns');
      setOperationResult({
        success: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle remove duplicates
  const handleRemoveDuplicates = async () => {
    if (selectedDuplicateColumns.length === 0) {
      setErrorMessage('Please select at least one column to check for duplicates.');
      return;
    }
    
    setIsLoading(true);
    setOperationResult(null);
    setErrorMessage('');
    
    try {
      const token = localStorage.getItem('token');
      
      // Prepare the payload
      const payload = {
        table_name: filename,
        sheet_name: sheetName,
        duplicate_columns: selectedDuplicateColumns
      };
      
      console.log('Sending remove duplicates payload:', payload);
      
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/remove_duplicates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove duplicates');
      }
      
      setOperationResult({
        success: true,
        message: data.message,
        originalCount: data.original_count,
        dedupedCount: data.deduped_count
      });
      
      // Reset selection
      setSelectedDuplicateColumns([]);
      
    } catch (error) {
      console.error('Error removing duplicates:', error);
      setErrorMessage(error.message || 'Error removing duplicates');
      setOperationResult({
        success: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="data-operation-container mt-4 mb-4" >
      <h3 className="mb-3">Data Operation</h3>
      
      <ul className="nav nav-tabs"  >
        <li className="nav-item">
          <a 
            className={`nav-link ${activeTab === 'removeColumns' ? 'active' : ''}`} 
            onClick={(e) => handleTabClick('removeColumns', e)}
            href="#removeColumns"
            role="button"
          >
            Remove Columns
          </a>
        </li>
        <li className="nav-item">
          <a 
            className={`nav-link ${activeTab === 'changeDataTypes' ? 'active' : ''}`} 
            onClick={(e) => handleTabClick('changeDataTypes', e)}
            href="#changeDataTypes"
            role="button"
          >
            Change Data Types
          </a>
        </li>
        <li className="nav-item">
          <a 
            className={`nav-link ${activeTab === 'handleMissingValues' ? 'active' : ''}`} 
            onClick={(e) => handleTabClick('handleMissingValues', e)}
            href="#handleMissingValues"
            role="button"
          >
            Handle Missing Values
          </a>
        </li>
        <li className="nav-item">
          <a 
            className={`nav-link ${activeTab === 'removeDuplicates' ? 'active' : ''}`} 
            onClick={(e) => handleTabClick('removeDuplicates', e)}
            href="#removeDuplicates"
            role="button"
          >
            Remove Duplicates
          </a>
        </li>
      </ul>
      
      {/* Content for each tab */}
    
      <div className="tab-content mt-3"  style={{ border: 'none', borderTop: '1px solid #dee2e6' }}>
        {/* Remove Columns Tab Content */}
        {activeTab === 'removeColumns' && (
          <div className="card"   >
            <div className="card-body">
              <h6 className="card-title">Remove Columns</h6>
              
              
              <div className="form-group">
        <label>Select columns to remove:</label>
        {columns.length > 0 ? (
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ccc', padding: '10px' }}>
            {columns.map((column, index) => (
              // <div key={index} className="form-check">
              <div key={index} className="form-check d-flex align-items-center" style={{ gap: '6px' }}>
                
                <input
                  type="checkbox"
                  className="form-check-input "
                  style={{ transform: 'scale(0.8)' }}
                  id={`column-${index}`}
                  value={column}
                  checked={selectedColumnsToRemove.includes(column)}
                  onChange={(e) => handleRemoveColumnsCheckboxChange(e, column)}
                />
                <label className="form-check-label" style={{ fontSize: '0.85rem' }} htmlFor={`column-${index}`}>
                  {column}
                </label>
              </div>
            ))}
          </div>
        ) : (
          <p>Loading columns...</p>
        )}
        </div>

              <button 
                className="btn btn-primary btn-sm mt-2" 
                

                onClick={handleRemoveColumns}
                disabled={isLoading || selectedColumnsToRemove.length === 0}
              >
                {isLoading ? 'Processing...' : 'Remove Selected Columns'}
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
                  <h6>Success!</h6>
                  <p>{operationResult.message}</p>
                  <p><strong>Remaining columns:</strong> {operationResult.remainingColumns.join(', ')}</p>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Change Data Types Tab Content */}
        {activeTab === 'changeDataTypes' && (
          <ChangeDataTypes 
            columns={columns} 
            filename={filename} 
            sheetName={sheetName}
          />
        )}
        
        {/* Handle Missing Values Tab Content */}
        {activeTab === 'handleMissingValues' && (
          <HandleMissingValues 
            columns={columns} 
            filename={filename} 
            sheetName={sheetName} 
          />
        )}

        {/* Remove Duplicates Tab Content */}
        {activeTab === 'removeDuplicates' && (
          <div className="card">
            <div className="card-body">
              <h6 className="card-title">Remove Duplicates</h6>
              
              <div className="form-group">
                <label>Select columns to check for duplicates:</label>
                {columns.length > 0 ? (
                  <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ccc', padding: '10px' }}>
                    {/* Select All Option */}
                    <div className="form-check d-flex align-items-center" style={{ gap: '6px', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '8px' }}>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        style={{ transform: 'scale(0.8)' }}
                        id="select-all-duplicates"
                        checked={selectedDuplicateColumns.length === columns.length && columns.length > 0}
                        onChange={handleSelectAllDuplicateColumns}
                      />
                      <label className="form-check-label" style={{ fontSize: '0.85rem', fontWeight: 'bold' }} htmlFor="select-all-duplicates">
                        All
                      </label>
                    </div>
                    
                    {/* Individual Column Options */}
                    {columns.map((column, index) => (
                      <div key={index} className="form-check d-flex align-items-center" style={{ gap: '6px' }}>
                        <input
                          type="checkbox"
                          className="form-check-input"
                          style={{ transform: 'scale(0.8)' }}
                          id={`duplicate-column-${index}`}
                          value={column}
                          checked={selectedDuplicateColumns.includes(column)}
                          onChange={(e) => handleDuplicateColumnsCheckboxChange(e, column)}
                        />
                        <label className="form-check-label" style={{ fontSize: '0.85rem' }} htmlFor={`duplicate-column-${index}`}>
                          {column}
                        </label>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>Loading columns...</p>
                )}
              </div>

              <button 
                className="btn btn-primary btn-sm mt-2" 
                onClick={handleRemoveDuplicates}
                disabled={isLoading || selectedDuplicateColumns.length === 0}
              >
                {isLoading ? 'Processing...' : 'Remove Duplicate Rows'}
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
                  <h6>Success!</h6>
                  <p>{operationResult.message}</p>
                  <p><strong>Original count:</strong> {operationResult.originalCount}</p>
                  <p><strong>After removing duplicates:</strong> {operationResult.dedupedCount}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DataOperation;
