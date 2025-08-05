import React, { useEffect, useState, useMemo } from 'react';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-theme-quartz.css';
import './updateddatastats.css';

const UpdatedDataStats = ({ filename }) => {
  const [stats, setStats] = useState([]);
  const [error, setError] = useState('');
  const [columnDefs, setColumnDefs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Helper function to format header names
  const formatHeaderName = (key) => {
    // Replace underscores with spaces and capitalize first letter of each word
    return key.split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  useEffect(() => {
    if (!filename) {
      console.log('No filename provided, skipping fetch');
      return;
    }

    console.log('Original filename passed to UpdatedDataStats:', filename);

    const fetchStats = async () => {
      setLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Authentication token not found. Please log in again.');
          console.error('No auth token found in localStorage');
          return;
        }

        // First, get the column types using the datatypes endpoint
        const datatypesUrl = `${process.env.REACT_APP_BASE_URL}/datatypes?table_name=${encodeURIComponent(filename)}_copy&sheet_name=Sheet1`;
        console.log('Fetching column types from URL:', datatypesUrl);

        const datatypesResponse = await fetch(datatypesUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        });

        if (!datatypesResponse.ok) {
          throw new Error(`Failed to fetch column types: ${datatypesResponse.status}`);
        }

        const datatypesData = await datatypesResponse.json();
        console.log('Column types data:', datatypesData);

        // Then, get a sample of the data to calculate statistics
        const dataUrl = `${process.env.REACT_APP_BASE_URL}/updated_display?Filename=${encodeURIComponent(filename)}`;
        console.log('Fetching data sample from URL:', dataUrl);

        const dataResponse = await fetch(dataUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        });

        if (!dataResponse.ok) {
          throw new Error(`Failed to fetch data sample: ${dataResponse.status}`);
        }

        const sampleData = await dataResponse.json();
        console.log('Sample data:', sampleData);

        // Now, generate statistics from the column types and sample data
        const generatedStats = [];

        if (datatypesData && typeof datatypesData === 'object') {
          // Helper function to determine if a type is numeric
          const isNumericType = (type) => {
            const numericTypes = [
              'int', 'int2', 'int4', 'int8', 'integer',
              'float', 'float4', 'float8', 'double',
              'numeric', 'decimal', 'real',
              'bigint', 'smallint', 'money'
            ];

            return numericTypes.some(numType =>
              type.toLowerCase().includes(numType)
            );
          };

          // Helper function to determine if a type is a date/time
          const isDateTimeType = (type) => {
            const dateTimeTypes = [
              'timestamp', 'date', 'time', 'interval', 'datetime'
            ];

            return dateTimeTypes.some(dateType =>
              type.toLowerCase().includes(dateType)
            );
          };

          Object.entries(datatypesData).forEach(([columnName, dataType]) => {
            // Skip the 'id' column
            if (columnName === 'id') return;

            console.log(`Processing column: ${columnName}, type: ${dataType}`);

            // Determine column type
            let columnType = 'categorical';
            if (isNumericType(dataType)) {
              columnType = 'numeric';
              console.log(`Identified ${columnName} as numeric`);
            } else if (isDateTimeType(dataType)) {
              columnType = 'datetime';
              console.log(`Identified ${columnName} as datetime`);
            } else {
              console.log(`Identified ${columnName} as categorical`);
            }

            // Create a basic stats object
            const columnStats = {
              column: columnName,
              type: columnType,
              missing_values: 0,
              missing_percentage: '0%',
              min: 'N/A',
              max: 'N/A',
              mean: 'N/A',
              median: 'N/A'
            };

            // Calculate statistics if we have sample data
            if (Array.isArray(sampleData) && sampleData.length > 0) {
              // Count missing values
              let missingCount = 0;
              let validValues = [];

              sampleData.forEach(row => {
                const value = row[columnName];
                if (value === null || value === undefined || value === '' || String(value).toLowerCase() === 'nan') {
                  missingCount++;
                } else if (columnType === 'numeric') {
                  // Collect numeric values for statistics
                  const numValue = parseFloat(value);
                  if (!isNaN(numValue)) {
                    validValues.push(numValue);
                  }
                }
              });

              // Update missing values stats
              columnStats.missing_values = missingCount;
              columnStats.missing_percentage = `${((missingCount / sampleData.length) * 100).toFixed(1)}%`;

              // Calculate numeric statistics
              if (columnType === 'numeric' && validValues.length > 0) {
                // Sort for min, max, median
                validValues.sort((a, b) => a - b);

                columnStats.min = validValues[0].toString();
                columnStats.max = validValues[validValues.length - 1].toString();

                // Calculate mean
                const sum = validValues.reduce((acc, val) => acc + val, 0);
                columnStats.mean = (sum / validValues.length).toFixed(2);

                // Calculate median
                const mid = Math.floor(validValues.length / 2);
                columnStats.median = (validValues.length % 2 === 0)
                  ? ((validValues[mid - 1] + validValues[mid]) / 2).toFixed(2)
                  : validValues[mid].toFixed(2);
              }

              // For datetime, just get min and max if available
              if (columnType === 'datetime') {
                const dateValues = sampleData
                  .map(row => row[columnName])
                  .filter(val => val !== null && val !== undefined && val !== '');

                if (dateValues.length > 0) {
                  // Sort dates as strings (should work for ISO format)
                  dateValues.sort();
                  columnStats.min = dateValues[0];
                  columnStats.max = dateValues[dateValues.length - 1];
                }
              }
            }

            generatedStats.push(columnStats);
          });
        }

        console.log('Generated statistics:', generatedStats);

        if (generatedStats.length > 0) {
          setStats(generatedStats);

          // Generate column definitions with formatted headers
          const keys = Object.keys(generatedStats[0]);
          const defs = keys.map((key) => {
            if (key.toLowerCase() === 'type') {
              return {
                headerName: formatHeaderName(key), // Format the header name
                field: key,
                flex: 1,
                cellStyle: (params) => {
                  const val = params.value?.toLowerCase();
                  if (val === 'numeric') return { backgroundColor: '#6c6', color: '#fff', fontWeight: 'bold' };
                  if (val === 'categorical') return { backgroundColor: '#69f', color: '#fff', fontWeight: 'bold' };
                  if (val === 'datetime') return { backgroundColor: '#fc0', color: '#000', fontWeight: 'bold' };
                  return null;
                },
              };
            }
            return {
              headerName: formatHeaderName(key), // Format the header name
              field: key,
              flex: 1,
            };
          });

          setColumnDefs(defs);
          setError('');
        } else {
          throw new Error('No columns found for statistics');
        }
      } catch (err) {
        console.error('Error generating statistics:', err);
        setError(err.message || 'Something went wrong while generating statistics.');
        setStats([]);

        // Create placeholder column definitions with formatted headers
        setColumnDefs([
          { headerName: 'Column', field: 'column', flex: 1 },
          { headerName: 'Type', field: 'type', flex: 1 },
          { headerName: 'Missing Values', field: 'missing_values', flex: 1 },
          { headerName: 'Min', field: 'min', flex: 1 },
          { headerName: 'Max', field: 'max', flex: 1 },
          { headerName: 'Mean', field: 'mean', flex: 1 },
          { headerName: 'Median', field: 'median', flex: 1 }
        ]);
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay to ensure the backend has processed the data
    const timer = setTimeout(() => {
      fetchStats();
    }, 1000);

    return () => clearTimeout(timer);
  }, [filename]);

  const defaultColDef = useMemo(() => ({
    sortable: true,
    filter: true,
    resizable: true,
  }), []);

  // Fix AG Grid pagination warning
  const paginationPageSizeSelector = useMemo(() => [10, 20, 50, 100], []);

  return (
    <div className="updated-data-stats-container mt-5">
      <h3>Updated Data Statistics</h3>

      {loading ? (
        <div className="mt-3">
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <div className="text-center mt-2">Loading updated statistics...</div>
        </div>
      ) : error ? (
        <div className="alert alert-warning mt-3" role="alert">
          <strong>Warning:</strong> {error}
          <div className="mt-2">Unable to display statistics.</div>
        </div>
      ) : stats.length === 0 ? (
        <div className="alert alert-info mt-3" role="alert">
          <strong>Info:</strong> No statistics available.
          <div className="mt-2">This could be because the data is still processing or no columns were analyzed.</div>
        </div>
      ) : null}

      <div className="ag-theme-quartz ag-grid-container" style={{ height: '400px', width: '100%', marginTop: '20px' }}>
        <AgGridReact
          rowData={stats.length > 0 ? stats : [{
            column: 'No data available',
            type: '-',
            missing_values: '-',
            missing_percentage: '-',
            min: '-',
            max: '-',
            mean: '-',
            median: '-'
          }]}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          pagination={true}
          paginationPageSize={10}
          paginationPageSizeSelector={paginationPageSizeSelector}
          animateRows={true}
          overlayNoRowsTemplate={loading ? "Loading data..." : "No rows to display"}
        />
      </div>
    </div>
  );
};

export default UpdatedDataStats;
