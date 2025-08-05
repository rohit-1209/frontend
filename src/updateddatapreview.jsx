import React, { useEffect, useState, useCallback, useRef } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';

import 'ag-grid-community/styles/ag-theme-quartz.css';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);

const UpdatedDataPreview = ({ filename, headerText }) => {
  const [previewData, setPreviewData] = useState([]);
  const [previewColumns, setPreviewColumns] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchAttempted, setFetchAttempted] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalRows, setTotalRows] = useState(0);

  // Refs to prevent unnecessary fetches
  const gridApiRef = useRef(null);
  const isInitialLoadRef = useRef(true);
  const lastFetchParamsRef = useRef({ filename: null, page: null, pageSize: null });

  const defaultColDef = {
    sortable: true,
    filter: true,
    resizable: true,
  };

  const fetchDataPreview = useCallback(async (page, size) => {
    if (!filename) return;

    // Prevent duplicate fetches with the same parameters
    const currentParams = { filename, page, size };
    const lastParams = lastFetchParamsRef.current;

    if (
      lastParams.filename === currentParams.filename &&
      lastParams.page === currentParams.page &&
      lastParams.pageSize === currentParams.size &&
      !isInitialLoadRef.current
    ) {
      return; // Skip fetch if parameters haven't changed
    }

    // Update last fetch params
    lastFetchParamsRef.current = { ...currentParams };

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}/updated_display?Filename=${encodeURIComponent(filename)}&page=${page}&pageSize=${size}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await res.json();

      if (res.ok) {
        // Check if the response has the new format with data and totalRows
        if (data.data && Array.isArray(data.data) && data.totalRows !== undefined) {
          // Create a sanitized version of the data for AG Grid
          const sanitizedData = data.data.map(row => {
            const sanitizedRow = {};
            Object.keys(row).forEach(key => {
              // Create a sanitized key by replacing spaces and periods with underscores
              const sanitizedKey = key.replace(/\s+/g, '_').replace(/\./g, '_');
              sanitizedRow[sanitizedKey] = row[key];
            });
            return sanitizedRow;
          });

          // Extract column definitions from the first row with sanitized field names
          const columns = Object.keys(data.data[0]).map(key => ({
            headerName: key, // Original name for display
            field: key.replace(/\s+/g, '_').replace(/\./g, '_') // Sanitized name for internal use
          }));

          console.log('Processed columns:', columns);
          console.log('Processed row data:', sanitizedData);

          setPreviewColumns(columns);
          setPreviewData(sanitizedData);
          setTotalRows(data.totalRows);
        }
        // Handle the old format (direct array of objects)
        else if (Array.isArray(data) && data.length > 0) {
          // Create a sanitized version of the data for AG Grid
          const sanitizedData = data.map(row => {
            const sanitizedRow = {};
            Object.keys(row).forEach(key => {
              // Create a sanitized key by replacing spaces and periods with underscores
              const sanitizedKey = key.replace(/\s+/g, '_').replace(/\./g, '_');
              sanitizedRow[sanitizedKey] = row[key];
            });
            return sanitizedRow;
          });

          // Extract column definitions from the first row with sanitized field names
          const columns = Object.keys(data[0]).map(key => ({
            headerName: key, // Original name for display
            field: key.replace(/\s+/g, '_').replace(/\./g, '_') // Sanitized name for internal use
          }));

          console.log('Processed columns:', columns);
          console.log('Processed row data:', sanitizedData);

          setPreviewColumns(columns);
          setPreviewData(sanitizedData);
          setTotalRows(data.length); // Assume all data is returned
        } else {
          // Handle case where data structure is not as expected
          setError('Invalid data format received from server');
          // Initialize with empty arrays to show the grid
          setPreviewColumns([{ headerName: 'No Data', field: 'noData' }]);
          setPreviewData([{ noData: 'No data available' }]);
        }
      } else {
        setError(data.error || 'Failed to fetch updated data preview');
        // Initialize with empty arrays to show the grid
        setPreviewColumns([{ headerName: 'Error', field: 'error' }]);
        setPreviewData([{ error: data.error || 'Failed to fetch updated data preview' }]);
      }
    } catch (err) {
      console.error('Error fetching updated data preview:', err);
      setError('Error fetching updated data preview');
      // Initialize with empty arrays to show the grid
      setPreviewColumns([{ headerName: 'Error', field: 'error' }]);
      setPreviewData([{ error: 'Error connecting to server' }]);
    } finally {
      setLoading(false);
      setFetchAttempted(true);
      isInitialLoadRef.current = false;
    }
  }, [filename]);

  // Initial data load
  useEffect(() => {
    if (!filename) {
      return;
    }

    isInitialLoadRef.current = true; // Reset for new file
    const timer = setTimeout(() => {
      fetchDataPreview(0, pageSize);
    }, 500);

    return () => clearTimeout(timer);
  }, [filename, fetchDataPreview, pageSize]);

  // Retry mechanism if data is empty after first attempt
  useEffect(() => {
    if (fetchAttempted && previewData.length === 0 && !loading && !error) {
      const retryTimer = setTimeout(() => {
        if (filename) {
          console.log('Retrying updated data fetch...');
          setFetchAttempted(false); // Reset to trigger the fetch again
        }
      }, 2000);

      return () => clearTimeout(retryTimer);
    }
  }, [fetchAttempted, previewData.length, loading, error, filename]);

  // Handle grid ready event
  const onGridReady = (params) => {
    gridApiRef.current = params.api;
  };

  // Create a custom pagination component
  const CustomPaginationPanel = useCallback(() => {
    const totalPages = Math.ceil(totalRows / pageSize);

    const goToPage = (page) => {
      if (page >= 0 && page < totalPages) {
        setCurrentPage(page);
        fetchDataPreview(page, pageSize);
      }
    };

    return (
      <div className="ag-paging-panel" style={{ padding: '10px' }}>
        <span>Page {currentPage + 1} of {totalPages}</span>
        <button
          onClick={() => goToPage(0)}
          disabled={currentPage === 0}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          First
        </button>
        <button
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage === 0}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          Previous
        </button>
        <button
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage >= totalPages - 1}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          Next
        </button>
        <button
          onClick={() => goToPage(totalPages - 1)}
          disabled={currentPage >= totalPages - 1}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          Last
        </button>
        <span className="mx-2">
          Rows per page:
          <select
            value={pageSize}
            onChange={(e) => {
              const newSize = parseInt(e.target.value);
              setPageSize(newSize);
              fetchDataPreview(0, newSize);
            }}
            className="form-select form-select-sm d-inline-block mx-2"
            style={{ width: '80px' }}
          >
            {[10, 20, 50, 100].map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </span>
        <span className="mx-2">
          Total rows: {totalRows}
        </span>
      </div>
    );
  }, [currentPage, pageSize, totalRows, fetchDataPreview]);

  return (
    <div className="mt-5">
      <h3>{headerText}</h3>

      {loading ? (
        <div className="mt-3">
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <div className="text-center mt-2">Loading updated data preview...</div>
        </div>
      ) : error ? (
        <div className="alert alert-warning mt-3" role="alert">
          <strong>Warning:</strong> {error}
          <div className="mt-2">Showing placeholder data instead.</div>
        </div>
      ) : previewData.length === 0 ? (
        <div className="alert alert-info mt-3" role="alert">
          <strong>Info:</strong> No data available to preview.
          <div className="mt-2">This could be because the data is still processing or the file is empty.</div>
        </div>
      ) : null}

      <div className="ag-theme-quartz" style={{ width: '100%', height: 400, marginBottom: '40px', marginTop: '20px' }}>
        <AgGridReact
          rowData={previewData.length > 0 ? previewData : [{ message: 'No data available' }]}
          columnDefs={previewColumns.length > 0 ? previewColumns : [{ headerName: 'Message', field: 'message' }]}
          defaultColDef={defaultColDef}
          onGridReady={onGridReady}
          suppressPaginationPanel={true} // We'll use our custom pagination
          domLayout="normal"
          overlayNoRowsTemplate={loading ? "Loading data..." : "No rows to display"}

          // Add a key to force re-render when totalRows changes
          key={`grid-${totalRows}-${pageSize}-${currentPage}`}
        />

        {/* Custom pagination panel */}
        {!loading && previewData.length > 0 && <CustomPaginationPanel />}
      </div>

    </div>
  );
};

export default UpdatedDataPreview;
