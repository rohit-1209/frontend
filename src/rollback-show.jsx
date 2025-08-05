import React, { useState } from 'react';

const ShowData = ({ filename, sheetName, onShowData, onRollback }) => {
  const [loadingRollback, setLoadingRollback] = useState(false);
  const [loadingShowData, setLoadingShowData] = useState(false);

  const handleShowData = async () => {
    setLoadingShowData(true);
    try {
      
      await onShowData();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setLoadingShowData(false);
    }
  };

  const handleRollback = async () => {
    setLoadingRollback(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ table_name: filename, sheet_name: sheetName }),
      });
      
      const data = await response.json();
      if (response.ok) {
        console.log('Rollback successful:', data);
        onRollback();  
      } else {
        console.error('Rollback failed:', data.message || data.error);
        alert(`Rollback failed: ${data.message || data.error}`);
      }
    } catch (error) {
      console.error('Error during rollback:', error);
      alert('Error during rollback');
    } finally {
      setLoadingRollback(false);
    }
  };

  return (
    <div className="d-flex gap-3 mt-4">
      <button
        className="btn btn-primary btn-sm mb-3"
        onClick={handleShowData}
        disabled={loadingShowData || loadingRollback}
      >
        {loadingShowData ? 'Loading...' : 'Preview'}
      </button>
      <button
        className="btn btn-danger btn-sm mb-3"
        onClick={handleRollback}
        disabled={loadingRollback || loadingShowData}
      >
        {loadingRollback ? 'Rolling back...' : 'Rollback'}
      </button>
    </div>
  );
};

export default ShowData;






