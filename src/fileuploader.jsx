import React, { useState, useRef, useEffect } from 'react';
import './fileuploader.css';
import SheetSelector from './sheetselector';
import DataPreview from './datapreview';
import DataStatistics from './datastatistics';
import UpdatedDataSummary from './updateddatasummary';
import UpdatedDataPreview from './updateddatapreview';
import 'boosted/dist/css/boosted.min.css';
import 'boosted/dist/css/orange-helvetica.min.css';
import Visualization from './visualization';
import DataOperation from './dataoperation';
import ShowData from './rollback-show';
import UpdatedDataStats from './updateddatastats';

import FeatureEngineering from './feature_engineering'

const App = () => {
  return (
    <>
      <div className="page-content">
        <FileUploader />
      </div>
    </>
  );
};

const LoadingSpinner = ({ message = "Loading..." }) => (
  <div className="mt-3">
    <div className="d-flex justify-content-center">
      <div className="spinner-border" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
    {message && (
      <div className="text-center mt-2">{message}</div>
    )}
  </div>
);

const FileUploader = () => {
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [showUpdatedPreview, setShowUpdatedPreview] = useState(false);
  const [sheetNames, setSheetNames] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [tableName, setTableName] = useState('');
  const [dataSummary, setDataSummary] = useState(null);
  const [columnTypes, setColumnTypes] = useState(null);
  const [showUpdatedData, setShowUpdatedData] = useState(false);
  const [dataRefreshTrigger, setDataRefreshTrigger] = useState(0);
  const [previewRefreshTrigger, setPreviewRefreshTrigger] = useState(0);
  const [featureEngineeringVersion, setFeatureEngineeringVersion] = useState(0);
  const [reloadDataOperation, setReloadDataOperation] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [dataSummaryLoading, setDataSummaryLoading] = useState(false);
  const [columnTypesLoading, setColumnTypesLoading] = useState(false);
  const fileInputRef = useRef();
  const uploadedFileRef = useRef(null);
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState({ title: '', body: '', showFooter: false });
  const [showRefreshModal, setShowRefreshModal] = useState(false);

  
  useEffect(() => {
    
    const timer = setTimeout(() => {
      setPageLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const openModal = (title, body, showFooter = false) => {
    setModalContent({ title, body, showFooter });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  // Function to handle feature engineering changes
  const handleFeatureEngineeringApplied = () => {
    // Increment the version to trigger a refresh in the Visualization component
    setFeatureEngineeringVersion(prev => prev + 1);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      setFileName(file.name);
      setUploading(true);
      uploadedFileRef.current = file;

      const formData = new FormData();
      formData.append('file', file);

      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${process.env.REACT_APP_BASE_URL}/upload/`, {
          method: 'POST',
          body: formData,
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (response.ok) {
          if (data.sheetNames) {
            setSheetNames(data.sheetNames);
          } else {
            openModal('Upload Info', 'File uploaded successfully, but no sheet names returned.');
          }
        } else {
          openModal('Upload Failed', data.error || 'Upload failed');
        }
      } catch (error) {
        console.error('Upload error:', error);
        openModal('Error', 'Error uploading file');
      } finally {
        setUploading(false);
      }
    }
  };

  const handleShowData = async () => {
    try {
      
      setDataRefreshTrigger(prev => prev + 1);
      
      setShowUpdatedData(true);
      setShowUpdatedPreview(false);
      setFeatureEngineeringVersion(prev => prev + 1);
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  };

  const handleSheetSelect = async (sheetName) => {
    setSelectedSheet(sheetName);
    setShowUpdatedData(false);
    setSheetLoading(true);

    const file = uploadedFileRef.current;

    if (!file) {
      openModal('Missing File', ' No file found to upload.');
      setSheetLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('sheetName', sheetName);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/upload/`, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        openModal('Success', ' File and sheet processed successfully.');
        setTableName(data.tableName);
        fetchDataSummary(data.tableName, sheetName);
        fetchColumnTypes(data.tableName, sheetName);
      } else {
        openModal('Sheet Processing Failed', data.error || ' Sheet processing failed.');
      }
    } catch (error) {
      console.error('Sheet submit error:', error);
      openModal('Error', 'Error processing selected sheet');
    } finally {
      setSheetLoading(false);
    }
  };

  const fetchDataSummary = async (tableName, sheetName) => {
    setDataSummaryLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}/get_data?table_name=${encodeURIComponent(tableName)}&sheet_name=${encodeURIComponent(sheetName)}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await res.json();
      if (res.ok) {
        setDataSummary(data);
      } else {
        setDataSummary(null);
        console.warn("Data summary error:", data.error);
      }
    } catch (err) {
      console.error("Error fetching data summary:", err);
    } finally {
      setDataSummaryLoading(false);
    }
  };

  const fetchColumnTypes = async (tableName, sheetName) => {
    setColumnTypesLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}/datatypes?table_name=${encodeURIComponent(tableName)}&sheet_name=${encodeURIComponent(sheetName)}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      const data = await res.json();
      if (res.ok) {
        setColumnTypes(data);
      } else {
        setColumnTypes(null);
        console.warn("Column types fetch failed:", data.error);
      }
    } catch (err) {
      console.error("Error fetching column types:", err);
    } finally {
      setColumnTypesLoading(false);
    }
  };

  // Reload DataOperation when reloadDataOperation flag toggles (you can handle side effects if needed)
  useEffect(() => {
    if (reloadDataOperation) {
      if (tableName && selectedSheet) {
        fetchDataSummary(tableName, selectedSheet);
        fetchColumnTypes(tableName, selectedSheet);
      }
    }
  }, [reloadDataOperation, tableName, selectedSheet]);

 
  const onRollbackComplete = () => {
    setShowUpdatedData(false); 
    setReloadDataOperation(prev => !prev); 
  };

  // FIXED: Handle "Show Updated Data Preview" button click
  const handleShowUpdatedPreview = () => {
    setShowUpdatedPreview(true);
    setPreviewRefreshTrigger(prev => prev + 1); 
  };

  const refreshPage = () => {
    setShowRefreshModal(true);
  };

  const confirmRefresh = () => {
    setShowRefreshModal(false);
    window.location.reload();
  };

  return (
    <div className="container mt-4" id="fileUploadSection">
      {pageLoading ? (
        <div className="mt-5">
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <div className="text-center mt-2">Loading application...</div>
        </div>
      ) : (
        <>
          <h3>File Upload</h3>

          <div className="mb-3">
            <label htmlFor="formFile" className="form-label">Select Excel file to upload</label>
            <input
              className="form-control"
              type="file"
              id="formFile"
              accept=".xlsx, .xls"
              onChange={handleFileUpload}
              ref={fileInputRef}
            />
          </div>

          <button type="button" className="btn btn-primary btn-sm mb-3" onClick={refreshPage}>
            Reset
          </button>

          <p className="note mt-2">
            Note: Uploading very large files may cause system performance issues or errors. Please ensure your file has less than 50K rows.
          </p>

          {fileName && (
            <div id="fileNameDisplay" className="mt-2">
              <strong>Selected File:</strong> {fileName}
            </div>
          )}

          {uploading && <LoadingSpinner message="Uploading file..." />}

          {sheetNames.length > 0 && (
            <div className="mt-4">
              <SheetSelector
                sheetNames={sheetNames}
                onSelectSheet={handleSheetSelect}
              />
            </div>
          )}

          {sheetLoading && <LoadingSpinner message="Processing sheet..." />}

          {dataSummaryLoading && <LoadingSpinner message="Loading data summary..." />}

          {dataSummary && !dataSummaryLoading && (
            <div id="dataSummaryContainer" className="mt-5">
              <h3>Data Summary</h3>
              <div className="summary-box">
                <h4>Basic Information</h4>
                <div id="basicInfo">
                  <p>Total Rows: {dataSummary.rows}</p>
                  <p>Total Columns: {dataSummary.columns}</p>
                  <p>Duplicate Rows: {dataSummary.row_duplicates}</p>
                  <p>Unique Rows: {dataSummary.rows - dataSummary.row_duplicates}</p>
                </div>
              </div>

              <div className="summary-box mt-3" id="columnTypesBox">
                <h4>Column Types</h4>
                <div id="numericalColumns">
                  <strong>Numerical Columns:</strong> {dataSummary.numerical_columns.join(', ') || 'None'}
                </div>
                <div id="categoricalColumns" className="mt-2">
                  <strong>Categorical Columns:</strong> {dataSummary.categorical_columns.join(', ') || 'None'}
                </div>
                <div id="dateColumns" className="mt-2">
                  <strong>Date Columns:</strong> {dataSummary.datetime_columns.join(', ') || 'None'}
                </div>
              </div>
            </div>
          )}

          {columnTypesLoading && <LoadingSpinner message="Loading column types..." />}

          {tableName && selectedSheet && !columnTypesLoading && !dataSummaryLoading && (
            <>
              <DataPreview
                filename={tableName}
                sheetName={selectedSheet}
                isLoading={dataSummaryLoading}
              />
              <DataStatistics
                tableName={tableName}
                sheetName={selectedSheet}
                isLoading={columnTypesLoading}
              />

              {/* Pass reloadTrigger to DataOperation */}
              <DataOperation
                filename={tableName}
                sheetName={selectedSheet}
                reloadTrigger={reloadDataOperation}
              />

              <ShowData
                filename={tableName}
                sheetName={selectedSheet}
                onShowData={handleShowData}
                onRollback={onRollbackComplete}
              />
            </>
          )}

          {tableName && showUpdatedData && (
            <>
              
              <UpdatedDataSummary 
                filename={tableName} 
                key={`summary-${dataRefreshTrigger}`}
                refreshTrigger={dataRefreshTrigger}
              />
              <UpdatedDataPreview 
                filename={tableName} 
                headerText="Updated Data Preview" 
                key={`preview-${dataRefreshTrigger}`}
                refreshTrigger={dataRefreshTrigger}
              />
              <UpdatedDataStats 
                filename={tableName} 
                key={`stats-${dataRefreshTrigger}`}
                refreshTrigger={dataRefreshTrigger}
              />

              {/* Pass the callback to FeatureEngineering */}
              <FeatureEngineering
                filename={tableName}
                sheetName={selectedSheet}
                onChangesApplied={handleFeatureEngineeringApplied}
              />

    
              <button
                className="btn btn-secondary mt-3"
                onClick={handleShowUpdatedPreview}
              >
                Show Updated Data Preview
              </button>

              
              {showUpdatedPreview && (
                <UpdatedDataPreview 
                  filename={tableName} 
                  headerText="Updated Data Preview" 
                  key={`preview-btn-${previewRefreshTrigger}`}
                  refreshTrigger={previewRefreshTrigger}
                />
              )}
            </>
          )}

          {showModal && (
            <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
              <div className="modal-dialog" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">{modalContent.title}</h5>
                    <button type="button" className="btn-close" onClick={closeModal} aria-label="Close">
                      <span className="visually-hidden">Close</span>
                    </button>
                  </div>
                  <div className="modal-body">
                    <p>{modalContent.body}</p>
                  </div>
                  {modalContent.showFooter && (
                    <div className="modal-footer">
                      <button type="button" className="btn btn-outline-secondary" onClick={closeModal}>Close</button>
                      <button type="button" className="btn btn-primary">Save changes</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {showRefreshModal && (
            <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
              <div className="modal-dialog" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">Confirm Refresh</h5>
                    <button type="button" className="btn-close" onClick={() => setShowRefreshModal(false)} aria-label="Close">
                      <span className="visually-hidden">Close</span>
                    </button>
                  </div>
                  <div className="modal-body">
                    <p>Are you sure you want to refresh? This will delete all your data.</p>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setShowRefreshModal(false)}>Cancel</button>
                    <button type="button" className="btn btn-danger" onClick={confirmRefresh}>Yes, I want to refresh</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Only show Visualization when tableName exists and showUpdatedData is true */}
      {tableName && showUpdatedData && (
        <Visualization
          filename={tableName}
          sheetName={selectedSheet}
          featureEngineeringVersion={featureEngineeringVersion}
        />
      )}

    </div>
  );
};

export default FileUploader;
