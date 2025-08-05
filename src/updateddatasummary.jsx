// UpdatedDataSummary.js
import React, { useEffect, useState } from 'react';
import './datasummary.css'; // Reuse same styles

const UpdatedDataSummary = ({ filename }) => {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [columnTypes, setColumnTypes] = useState(null);

  useEffect(() => {
    const fetchOverview = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(
          `${process.env.REACT_APP_BASE_URL}/updated_overview?Filename=${encodeURIComponent(filename)}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );
        const data = await res.json();

        if (res.ok) {
          console.log("Updated overview data:", data);
          setOverview(data);

          // Fetch column types for the updated data
          fetchUpdatedColumnTypes();
        } else {
          setError(data.error || 'Failed to fetch updated data summary');
          setLoading(false);
        }
      } catch (err) {
        console.error("Fetch error:", err);
        setError("An error occurred while fetching updated summary.");
        setLoading(false);
      }
    };

    // Fetch column types specifically for the updated data
    const fetchUpdatedColumnTypes = async () => {
      try {
        const token = localStorage.getItem('token');

        // Try with the _copy suffix first (this should be the updated data)
        const res = await fetch(
          `${process.env.REACT_APP_BASE_URL}/datatypes?table_name=${encodeURIComponent(filename)}_copy&sheet_name=Sheet1`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (res.ok) {
          const data = await res.json();
          console.log("Updated data column types:", data);
          setColumnTypes(data);
        } else {
          console.log("Updated data endpoint failed, trying alternative");

          // If that fails, try with the updated table name directly
          const updatedTableName = `${filename}_updated_Sheet1`;
          const res2 = await fetch(
            `${process.env.REACT_APP_BASE_URL}/datatypes?table_name=${encodeURIComponent(updatedTableName)}`,
            {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            }
          );

          if (res2.ok) {
            const data2 = await res2.json();
            console.log("Alternative updated data column types:", data2);
            setColumnTypes(data2);
          } else {
            // As a last resort, try the original table name
            const res3 = await fetch(
              `${process.env.REACT_APP_BASE_URL}/datatypes?table_name=${encodeURIComponent(filename)}&sheet_name=Sheet1`,
              {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              }
            );

            if (res3.ok) {
              const data3 = await res3.json();
              console.log("Original data column types (fallback):", data3);
              setColumnTypes(data3);
            }
          }
        }
      } catch (err) {
        console.error("Column types fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (filename) {
      fetchOverview();
    } else {
      setLoading(false);
    }
  }, [filename]);

  if (loading) {
    return (
      <div className="data-summary-container">
        <h3 className="summary-heading">Updated Data Summary</h3>
        <div className="mt-3">
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <div className="text-center mt-2">Loading updated data summary...</div>
        </div>
      </div>
    );
  }

  if (error) {

    return <div className="text-danger mt-4"> {error}</div>;

    return (
      <div className="data-summary-container">
        <h3 className="summary-heading">Updated Data Summary</h3>
        <div className="alert alert-danger mt-3"> {error}</div>
      </div>
    );

  }

  if (!overview) {
    return (
      <div className="data-summary-container">
        <h3 className="summary-heading">Updated Data Summary</h3>
        <div className="alert alert-info mt-3">No updated data summary available.</div>
      </div>
    );
  }

  // Process column types from the raw data
  const numericalCols = [];
  const categoricalCols = [];
  const dateCols = [];

  if (columnTypes) {
    // Process the column types based on the data type strings
    Object.entries(columnTypes).forEach(([column, type]) => {
      // Check if it's a numerical type
      if (type.includes('int') ||
          type.includes('float') ||
          type.includes('double') ||
          type.includes('decimal') ||
          type.includes('numeric') ||
          type.includes('real') ||
          type.includes('bigint')) {
        numericalCols.push(column);
      }
      // Check if it's a date type
      else if (type.includes('date') ||
               type.includes('time') ||
               type.includes('timestamp')) {
        dateCols.push(column);
      }
      // Everything else is categorical
      else {
        categoricalCols.push(column);
      }
    });
  }

  return (
    <div className="data-summary-container">
      <h3 className="summary-heading">Updated Data Summary</h3>

      <div className="summary-box">
        <h4>Basic Information</h4>
        <ul>
          <li>Total Rows: {overview.total_rows || 'N/A'}</li>
          <li>Total Columns: {overview.total_columns || 'N/A'}</li>
          <li>Duplicate Rows: {overview.duplicate_rows || 'N/A'}</li>
          <li>Unique Rows: {overview.unique_rows || 'N/A'}</li>
        </ul>
      </div>

      <div className="summary-box">
        <h4>Column Types</h4>
        <p><strong>Numerical Columns:</strong> {numericalCols.length ? numericalCols.join(', ') : 'None'}</p>
        <p><strong>Categorical Columns:</strong> {categoricalCols.length ? categoricalCols.join(', ') : 'None'}</p>
        <p><strong>Date Columns:</strong> {dateCols.length ? dateCols.join(', ') : 'None'}</p>
      </div>
    </div>
  );
};

export default UpdatedDataSummary;
