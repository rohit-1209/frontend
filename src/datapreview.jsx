import React, { useEffect, useState, useCallback, useRef } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';

import 'ag-grid-community/styles/ag-theme-quartz.css';

ModuleRegistry.registerModules([AllCommunityModule]);

const DataPreview = ({ filename, sheetName, isLoading }) => {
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
  const lastFetchParamsRef = useRef({ filename: null, sheetName: null, page: null, pageSize: null });

  const defaultColDef = {
    sortable: true,
    filter: true,
    resizable: true,
  };

  // Create a fake dataset that represents all rows
  // This is a workaround to make AG Grid enable pagination
  const createFakeFullDataset = useCallback(() => {
    if (totalRows <= 0) return [];

    // Create an array with empty objects to represent all rows
    // We only need the length to be correct, not the actual data
    return Array(totalRows).fill().map((_, i) => ({
      _id: i,
      _isPlaceholder: i >= previewData.length || i < 0
    }));
  }, [totalRows, previewData.length]);

  const fetchDataPreview = useCallback(async (page, size) => {
    if (!filename || !sheetName) return;

    // Prevent duplicate fetches with the same parameters
    const currentParams = { filename, sheetName, page, size };
    const lastParams = lastFetchParamsRef.current;

    if (
      lastParams.filename === currentParams.filename &&
      lastParams.sheetName === currentParams.sheetName &&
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
        `${process.env.REACT_APP_BASE_URL}/data?Filename=${encodeURIComponent(filename)}&sheetName=${encodeURIComponent(sheetName)}&page=${page}&pageSize=${size}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await res.json();

      if (res.ok) {
        if (data.columns && data.data && Array.isArray(data.columns) && Array.isArray(data.data)) {
          // Create sanitized column IDs for AG Grid
          const columnIds = data.columns.map(col => ({
            original: col,
            sanitized: col.replace(/\s+/g, '_').replace(/\./g, '_')
          }));

          // Create column definitions with sanitized field names
          const columns = columnIds.map(col => ({
            headerName: col.original,
            field: col.sanitized
          }));

          // Create row data with sanitized property names
          const rowData = data.data.map(row => {
            const rowObj = {};
            columnIds.forEach((col, i) => {
              rowObj[col.sanitized] = row[i];
            });
            return rowObj;
          });

          setPreviewColumns(columns);
          setPreviewData(rowData);

          // Store the total row count from the API response
          const totalRowCount = data.totalRows || 0;
          setTotalRows(totalRowCount);

          console.log(`Fetched page ${page}, size ${size}, total rows: ${totalRowCount}`);

          // If we have a grid API reference, manually update pagination
          if (gridApiRef.current) {
            // Force refresh the grid
            gridApiRef.current.refreshCells({ force: true });
          }
        } else {
          setError('Invalid data format received from server');
          setPreviewColumns([{ headerName: 'No Data', field: 'noData' }]);
          setPreviewData([{ noData: 'No data available' }]);
        }
      } else {
        setError(data.error || 'Failed to fetch preview data');
        setPreviewColumns([{ headerName: 'Error', field: 'error' }]);
        setPreviewData([{ error: data.error || 'Failed to fetch preview data' }]);
      }
    } catch (err) {
      console.error('Error fetching preview data:', err);
      setError('Error fetching preview data');
      setPreviewColumns([{ headerName: 'Error', field: 'error' }]);
      setPreviewData([{ error: 'Error connecting to server' }]);
    } finally {
      setLoading(false);
      setFetchAttempted(true);
      isInitialLoadRef.current = false;
    }
  }, [filename, sheetName]);

  // Initial data load
  useEffect(() => {
    isInitialLoadRef.current = true; // Reset for new file/sheet
    const timer = setTimeout(() => {
      fetchDataPreview(0, pageSize);
    }, 500);

    return () => clearTimeout(timer);
  }, [filename, sheetName, fetchDataPreview, pageSize]);

  // Handle grid ready event
  const onGridReady = (params) => {
    gridApiRef.current = params.api;
  };

  // Handle pagination changes
  const onPaginationChanged = useCallback((params) => {
    if (!gridApiRef.current || isInitialLoadRef.current) return;

    // Get the current page and page size from the event
    const api = params.api;
    let newPage = 0;
    let newPageSize = pageSize;

    // Try to get pagination info from the API
    try {
      if (typeof api.paginationGetCurrentPage === 'function') {
        newPage = api.paginationGetCurrentPage();
      }

      if (typeof api.paginationGetPageSize === 'function') {
        newPageSize = api.paginationGetPageSize();
      }
    } catch (e) {
      console.warn("Error accessing pagination methods:", e);
    }

    console.log(`Pagination changed: page ${newPage}, size ${newPageSize}`);

    // Only fetch if page or page size has changed
    if (newPage !== currentPage || newPageSize !== pageSize) {
      setCurrentPage(newPage);
      setPageSize(newPageSize);
      fetchDataPreview(newPage, newPageSize);
    }
  }, [currentPage, pageSize, fetchDataPreview]);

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
      <h3>Data Preview</h3>

      {loading || isLoading ? (
        <div className="mt-3">
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <div className="text-center mt-2">Loading data preview...</div>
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
          rowModelType="clientSide"
          suppressModelUpdateAfterUpdateTransaction={true}

          // Add a key to force re-render when totalRows changes
          key={`grid-${totalRows}-${pageSize}-${currentPage}`}
        />

        {/* Custom pagination panel */}
        {!loading && previewData.length > 0 && <CustomPaginationPanel />}
      </div>


    </div>
  );
};

export default DataPreview;
