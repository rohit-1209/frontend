import React, { useState, useEffect } from 'react';

function ChangeDataTypes({ columns, filename, sheetName }) {
  const [selectedColumns, setSelectedColumns] = useState([]);
  const [dataTypeChanges, setDataTypeChanges] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [operationResult, setOperationResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [columnTypes, setColumnTypes] = useState({});
  const [hasActiveWarning, setHasActiveWarning] = useState(false);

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
    },
    warning: {
      backgroundColor: '#FFF3CD',
      color: '#856404',
      border: '1px solid #FFEAA7'
    }
  };

  useEffect(() => {
    if (filename && sheetName) {
      checkTableExists();
    }
  }, [filename, sheetName]);

  const checkTableExists = async () => {
    try {
      const token = localStorage.getItem('token');
      const tableName = `${filename}_${sheetName.toLowerCase()}_copy`;

      console.log(`Checking table ${tableName}...`);

      const response = await fetch(
        `${process.env.REACT_APP_BASE_URL}/check_table/${encodeURIComponent(tableName)}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await response.json();
      console.log("Table check response:", data);

      if (response.ok && data.exists) {
        const types = {};
        data.columns.forEach(col => {
          types[col.name] = col.type;
        });
        console.log("Setting column types:", types);
        setColumnTypes(types);
      } else {
        console.warn("Table does not exist or other error:", data);
      }
    } catch (error) {
      console.error('Error checking table:', error);
    }
  };

  const handleColumnSelection = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions).map(option => option.value);
    setSelectedColumns(selectedOptions);

    const newDataTypeChanges = { ...dataTypeChanges };
    selectedOptions.forEach(column => {
      if (!newDataTypeChanges[column]) {
        newDataTypeChanges[column] = 'string';
      }
    });

    Object.keys(newDataTypeChanges).forEach(column => {
      if (!selectedOptions.includes(column)) {
        delete newDataTypeChanges[column];
      }
    });

    setDataTypeChanges(newDataTypeChanges);
    // Reset warning when selection changes
    setHasActiveWarning(false);
    setOperationResult(null);
  };

  const handleDataTypeChange = (column, newType) => {
    setDataTypeChanges(prev => ({
      ...prev,
      [column]: newType
    }));

    // Reset warning when data type changes
    setHasActiveWarning(false);
    setOperationResult(null);
  };

  const getDataTypeMapping = (selectedType) => {
    const mapping = {
      'Text': 'string',
      'Integer': 'int',
      'Float': 'float',
      'Date': 'datetime'
    };
    return mapping[selectedType] || 'string';
  };

// Alternative validateDataTypeChanges function that's more cautious
const validateDataTypeChanges = () => {
  console.log("Validating data type changes...");
  console.log("Data type changes:", dataTypeChanges);

  const invalidConversions = [];
  selectedColumns.forEach(column => {
    const newType = dataTypeChanges[column];
    const isNumericTarget = newType === 'int' || newType === 'float';

    // Always warn when converting to numeric types unless we're sure it's already numeric
    if (isNumericTarget) {
      const currentType = columnTypes[column];
      const isDefinitelyNumeric =
        currentType &&
        (currentType.includes('int') ||
         currentType.includes('float') ||
         currentType.includes('double') ||
         currentType.includes('decimal') ||
         currentType.includes('numeric'));

      if (!isDefinitelyNumeric) {
        console.log(`Warning for conversion: ${column} to ${newType}`);
        invalidConversions.push({
          column: column,
          currentType: currentType || '(assuming text/categorical)',
          attemptedType: newType
        });
      }
    }
  });

  console.log("Invalid conversions:", invalidConversions);
  return invalidConversions;
};


  const excelDateToJSDate = (serial) => {
    return new Date((serial - 25569) * 86400 * 1000);
  };

  const preprocessDateValues = (column, value) => {
    if (typeof value === 'number' && value > 25569) {
      return excelDateToJSDate(value).toISOString();
    }
    const parsed = new Date(value);
    return isNaN(parsed) ? null : parsed.toISOString();
  };

  const handleCheckboxChange = (e, column) => {
    if (e.target.checked) {
      setSelectedColumns(prev => {
        const updated = [...prev, column];
        setDataTypeChanges(dtc => ({
          ...dtc,
          [column]: dtc[column] || 'string'
        }));
        return updated;
      });
    } else {
      setSelectedColumns(prev => {
        const updated = prev.filter(c => c !== column);
        const newChanges = { ...dataTypeChanges };
        delete newChanges[column];
        setDataTypeChanges(newChanges);
        return updated;
      });
    }

    // Reset warning when selection changes
    setHasActiveWarning(false);
    setOperationResult(null);
  };

  const handleChangeDataTypes = async () => {
    if (selectedColumns.length === 0) {
      setErrorMessage('Please select at least one column to change.');
      return;
    }

    setIsLoading(true);
    setOperationResult(null);
    setErrorMessage('');
    setHasActiveWarning(false);

    // Check for invalid conversions first
    const invalidConversions = validateDataTypeChanges();
    if (invalidConversions.length > 0) {
      console.log("Found invalid conversions:", invalidConversions);
      setOperationResult({
        success: false,
        isWarning: true,
        message: 'Converting categorical columns to numeric data types is not recommended as it may lead to loss of meaningful information.',
        invalidConversions: invalidConversions
      });
      setHasActiveWarning(true);
      setIsLoading(false);
      return;
    }

    // If no invalid conversions, proceed with the API call
    await performDataTypeChange();
  };

  const performDataTypeChange = async () => {
    try {
      const token = localStorage.getItem('token');
      const tableName = `${filename}_copy`;

      const columns = {};
      selectedColumns.forEach(column => {
        columns[column] = dataTypeChanges[column];
      });

      const payload = {
        table_name: tableName,
        columns: columns
      };

      console.log('Sending payload for data type change:', payload);

      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/manage_datatype`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      console.log('Data type change response:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Failed to change data types');
      }

      setOperationResult({
        success: true,
        message: 'Data types updated successfully!',
        updatedColumns: data.updated_columns
      });

      setSelectedColumns([]);
      setDataTypeChanges({});
    } catch (error) {
      console.error('Error changing data types:', error);
      setOperationResult({
        success: false,
        message: error.message || 'Failed to change data types. Please try with another datatype.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleProceedAnyway = () => {
    setHasActiveWarning(false);
    setOperationResult(null);
    performDataTypeChange();
  };

  const handleResetSelections = () => {
    // Reset problematic selections to string type
    if (operationResult && operationResult.invalidConversions) {
      const updatedChanges = {...dataTypeChanges};
      operationResult.invalidConversions.forEach(conv => {
        updatedChanges[conv.column] = 'string';
      });
      setDataTypeChanges(updatedChanges);
    }
    setHasActiveWarning(false);
    setOperationResult(null);
  };

  return (
    <div className="card">
      <div className="card-body">
        <h6 className="card-title">Change Data Types</h6>

        <div className="form-group">
          <label>Select columns:</label>
          {columns.length > 0 ? (
            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ccc', padding: '10px' }}>
              {columns.map((column, index) => (
                <div key={index} className="form-check d-flex align-items-center" style={{ gap: '6px' }}>
                  <input
                    type="checkbox"
                    className="form-check-input"
                    style={{ transform: 'scale(0.8)' }}
                    id={`datatype-${index}`}
                    checked={selectedColumns.includes(column)}
                    onChange={(e) => handleCheckboxChange(e, column)}
                  />
                  <label className="form-check-label" style={{ fontSize: '0.85rem' }} htmlFor={`datatype-${index}`}>
                    {column} {columnTypes[column] ? `(${columnTypes[column]})` : ''}
                  </label>
                </div>
              ))}
            </div>
          ) : (
            <p>Loading columns...</p>
          )}
        </div>

        {selectedColumns.length > 0 && (
          <div className="mt-3">
            <h6>Select new data types:</h6>
            {selectedColumns.map(column => (
              <div key={column} className="form-group row">
                <label className="col-sm-4 col-form-label">
                  <strong>{column}</strong>
                  {columnTypes[column] && (
                    <small className="d-block text-muted">
                      Current: {columnTypes[column]}
                    </small>
                  )}
                </label>
                <div className="col-sm-8">
                  <select
                    className="form-control"
                    value={
                      dataTypeChanges[column] === 'string' ? 'Text' :
                        dataTypeChanges[column] === 'int' ? 'Integer' :
                          dataTypeChanges[column] === 'float' ? 'Float' :
                            dataTypeChanges[column] === 'datetime' ? 'Date' :
                              'Text'
                    }
                    onChange={(e) => handleDataTypeChange(column, getDataTypeMapping(e.target.value))}
                  >
                    <option value="Text">Text</option>
                    <option value="Integer">Integer</option>
                    <option value="Float">Float</option>
                    <option value="Date">Date</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          className="btn btn-primary btn-sm mt-3"
          onClick={handleChangeDataTypes}
          disabled={isLoading || selectedColumns.length === 0 || hasActiveWarning}
        >
          {isLoading ? 'Processing...' : 'Change Data Types'}
        </button>

        {/* Only show the errorMessage if there's no operationResult */}
        {errorMessage && !operationResult && (
          <div
            style={{ ...orangeStyles.messageContainer, ...orangeStyles.error }}
            role="alert"
          >
            {errorMessage}
          </div>
        )}

        {operationResult && (
          <div
            style={{
              ...orangeStyles.messageContainer,
              ...(operationResult.success ? orangeStyles.success :
                operationResult.isWarning ? orangeStyles.warning : orangeStyles.error)
            }}
          >
            {operationResult.success ? (
              <>
                <h6>Success!</h6>
                <p>{operationResult.message}</p>
                {operationResult.updatedColumns && (
                  <>
                    <p><strong>Updated columns:</strong></p>
                    <ul>
                      {Object.entries(operationResult.updatedColumns).map(([column, type]) => (
                        <li key={column}>{column}: Changed to {type}</li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            ) : operationResult.isWarning ? (
              <>
                <h6>Warning:</h6>
                <p>{operationResult.message}</p>
                <ul>
                  {operationResult.invalidConversions && operationResult.invalidConversions.map((conv, index) => (
                    <li key={index}>
                      {conv.column} ({conv.currentType} → {conv.attemptedType})
                    </li>
                  ))}
                </ul>
                <div className="mt-3">
                  <button
                    className="btn btn-secondary btn-sm mr-2"
                    onClick={handleResetSelections}
                    style={{ marginRight: '10px' }}
                  >
                    Reset Selections
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={handleProceedAnyway}
                  >
                    Proceed Anyway (Not Recommended)
                  </button>
                </div>
              </>
            ) : (
              <>
                <h6>Error:</h6>
                <p>{operationResult.message || 'Failed to change datatype'}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ChangeDataTypes;
