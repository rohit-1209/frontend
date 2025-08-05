import React, { useEffect, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-theme-quartz.css';
import './datastatistics.css';

const DataStatistics = ({ tableName, sheetName }) => {
  const [rowData, setRowData] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchAttempted, setFetchAttempted] = useState(false);

  const columnDefs = [
    { headerName: 'Column', field: 'column', flex: 1 },
    {
      headerName: 'Type',
      field: 'type',
      flex: 1,
      cellStyle: params => {
        if (params.value === 'numeric') return { backgroundColor: '#6c6', color: '#fff', fontWeight: 'bold' };
        if (params.value === 'categorical') return { backgroundColor: '#69f', color: '#fff', fontWeight: 'bold' };
        if (params.value === 'datetime') return { backgroundColor: '#fc0', color: '#fff', fontWeight: 'bold' };
        return null;
      }
    },
    { headerName: 'Missing Values', field: 'missing_values', flex: 1 },
    { headerName: 'Missing %', field: 'missing_percentage', flex: 1 },
    { headerName: 'Min', field: 'min', flex: 1 },
    { headerName: 'Max', field: 'max', flex: 1 },
    { headerName: 'Mean', field: 'mean', flex: 1 },
    { headerName: 'Median', field: 'median', flex: 1 },
  ];

  const defaultColDef = {
    filter: true,
    sortable: true,
    resizable: true,
  };

  useEffect(() => {
    const fetchStats = async () => {
      if (!tableName || !sheetName) return;

      setLoading(true);
      setError(null);

      try {
        const token = localStorage.getItem('token');
        const res = await fetch(
          `${process.env.REACT_APP_BASE_URL}/stats?Filename=${encodeURIComponent(tableName)}&sheet_name=${encodeURIComponent(sheetName)}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Failed to fetch statistics');
        }

        if (data.columns && Array.isArray(data.columns)) {
          setRowData(data.columns);
        } else {
          setRowData([]);
          setError('Invalid data format received from server');
        }
      } catch (error) {
        console.error('Error fetching statistics:', error);
        setError(error.message || 'Error connecting to server');
        setRowData([]);
      } finally {
        setLoading(false);
        setFetchAttempted(true);
      }
    };

    // Add a small delay to ensure the backend has processed the data
    const timer = setTimeout(() => {
      fetchStats();
    }, 500);

    return () => clearTimeout(timer);
  }, [tableName, sheetName]);

  // Retry mechanism if data is empty after first attempt
  useEffect(() => {
    if (fetchAttempted && rowData.length === 0 && !loading && !error) {
      const retryTimer = setTimeout(() => {
        if (tableName && sheetName) {
          console.log('Retrying statistics fetch...');
          setFetchAttempted(false); // Reset to trigger the fetch again
        }
      }, 2000);

      return () => clearTimeout(retryTimer);
    }
  }, [fetchAttempted, rowData.length, loading, error, tableName, sheetName]);

  return (
    <div className="mt-5">
      <h3>Data Statistics</h3>

      {loading ? (
        <div className="mt-3">
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <div className="text-center mt-2">Loading data statistics...</div>
        </div>
      ) : error ? (
        <div className="alert alert-warning mt-3" role="alert">
          <strong>Warning:</strong> {error}
          <div className="mt-2">Unable to display statistics.</div>
        </div>
      ) : rowData.length === 0 ? (
        <div className="alert alert-info mt-3" role="alert">
          <strong>Info:</strong> No statistics available.
          <div className="mt-2">This could be because the data is still processing or the file has no analyzable columns.</div>
        </div>
      ) : null}

      <div className="ag-theme-quartz" style={{ width: '100%', height: 400, marginBottom: '40px', marginTop: '20px' }}>
        <AgGridReact
          rowData={rowData.length > 0 ? rowData : [{ column: 'No data available', type: '-', missing_values: '-', missing_percentage: '-', min: '-', max: '-', mean: '-', median: '-' }]}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          pagination={true}
          paginationPageSize={10}
          paginationPageSizeSelector={[10, 20, 50, 100]}
          domLayout="normal"
          overlayNoRowsTemplate={loading ? "Loading data..." : "No statistics available"}
        />
      </div>
    </div>
  );
};

export default DataStatistics;
