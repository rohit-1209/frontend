import React, { useState, useEffect, useRef } from 'react';
import { Bar, Line, Scatter, Pie } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';

// Register Chart.js components
Chart.register(...registerables);

// Custom Heatmap Component for Correlation Matrix
const CorrelationHeatmap = ({ data, options }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !data || !data.correlationMatrix) return;

    const ctx = canvasRef.current.getContext('2d');
    const cellSize = 50;
    const padding = 100;
    const legendHeight = 20;
    const legendWidth = 200;
    const legendPadding = 10;

    const columns = data.columns;
    const matrix = data.correlationMatrix;
    const n = columns.length;

    // Set canvas size
    canvasRef.current.width = padding + n * cellSize + 100;
    canvasRef.current.height = padding + n * cellSize + legendHeight + 2 * legendPadding + 40;

    // Clear canvas
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    // Draw column labels
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '12px Arial';

    columns.forEach((col, i) => {
      ctx.fillText(col, padding - 5, padding + i * cellSize + cellSize / 2);
    });

    // Draw row labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    columns.forEach((col, i) => {
      ctx.save();
      ctx.translate(padding + i * cellSize + cellSize / 2, padding - 5);
      ctx.rotate(-Math.PI / 4); // Rotate labels for better readability
      ctx.fillText(col, 0, 0);
      ctx.restore();
    });

    // Draw cells
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const value = matrix[i][j];

        // Set color based on correlation value
        let color;
        if (value >= 0) {
          const intensity = Math.min(Math.abs(value), 1);
          color = `rgba(0, 0, 255, ${intensity * 0.8 + 0.2})`;
        } else {
          const intensity = Math.min(Math.abs(value), 1);
          color = `rgba(255, 0, 0, ${intensity * 0.8 + 0.2})`;
        }

        // Draw cell
        ctx.fillStyle = color;
        ctx.fillRect(padding + j * cellSize, padding + i * cellSize, cellSize, cellSize);

        // Draw correlation value
        ctx.fillStyle = Math.abs(value) > 0.5 ? 'white' : 'black';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 12px Arial';
        ctx.fillText(
          value.toFixed(2),
          padding + j * cellSize + cellSize / 2,
          padding + i * cellSize + cellSize / 2
        );
      }
    }

    // Draw border
    ctx.strokeStyle = '#ccc';
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        ctx.strokeRect(padding + j * cellSize, padding + i * cellSize, cellSize, cellSize);
      }
    }

    // Draw legend
    const legendY = padding + n * cellSize + legendPadding + 10;

    // Draw legend title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#000';
    ctx.font = 'bold 14px Arial';
    ctx.fillText('Correlation Strength', padding, legendY - 15);

    // Draw gradient bar
    const gradient = ctx.createLinearGradient(
      padding,
      legendY,
      padding + legendWidth,
      legendY
    );
    gradient.addColorStop(0, 'rgba(255, 0, 0, 1)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
    gradient.addColorStop(1, 'rgba(0, 0, 255, 1)');

    ctx.fillStyle = gradient;
    ctx.fillRect(padding, legendY, legendWidth, legendHeight);
    ctx.strokeStyle = '#000';
    ctx.strokeRect(padding, legendY, legendWidth, legendHeight);

    // Draw legend labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#000';
    ctx.font = '12px Arial';

    ctx.fillText('-1', padding, legendY + legendHeight + 5);
    ctx.fillText('0', padding + legendWidth / 2, legendY + legendHeight + 5);
    ctx.fillText('+1', padding + legendWidth, legendY + legendHeight + 5);

    ctx.restore();
  }, [data, options]);

  return (
    <div className="correlation-heatmap-container" style={{ overflowX: 'auto' }}>
      <canvas ref={canvasRef} style={{ maxWidth: '100%' }} />
    </div>
  );
};

function Visualization({ filename, sheetName, featureEngineeringVersion }) {
  // Custom color palette from your specified colors
  const colorPalette = [
    '#b5e8f7', '#80ceef', '#4bb4e6', '#3e9dd6', '#237eca', '#085ebd',
    '#b8ebd6', '#84d5af', '#50be87', '#27a971', '#198c51', '#0a6e31',
    '#ffe8f7', '#ffceef', '#ffb4e6', '#ff8ad4', '#d573bb', '#bc4d9a',
    '#d9c2f0', '#c1a4e4', '#a885d8', '#9373bd', '#6e4aa7', '#492191',
    '#fff6b6', '#ffe45b', '#ffd200', '#ffb400', '#b98f11', '#9d6e06',
    '#fc0', '#69f', '#4170d8', '#ff4d4d', '#cd3c14', '#6c6',
    '#228722', '#999', '#595959'
  ];

  // Function to get colors with opacity
  const getColorWithOpacity = (colorHex, opacity = 0.6) => {
    // Convert hex to RGB
    const r = parseInt(colorHex.slice(1, 3), 16);
    const g = parseInt(colorHex.slice(3, 5), 16);
    const b = parseInt(colorHex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  // Get a subset of colors for a specific chart
  const getChartColors = (count, startIndex = 0) => {
    const colors = [];
    for (let i = 0; i < count; i++) {
      const colorIndex = (startIndex + i) % colorPalette.length;
      colors.push(colorPalette[colorIndex]);
    }
    return colors;
  };

  const [activeTab, setActiveTab] = useState('numerical');
  const [columns, setColumns] = useState({
    numerical: [],
    categorical: [],
    datetime: [],
    all: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [chartData, setChartData] = useState(null);
  const [chartOptions, setChartOptions] = useState({});
  const [tableData, setTableData] = useState([]);
  const [dataUpdated, setDataUpdated] = useState(false);

  // Updated numerical selection to include multiple column selection for correlation
  const [numericalSelection, setNumericalSelection] = useState({
    chartType: 'bar',
    column: '',
    secondColumn: '',
    correlationColumns: [] // Added for correlation matrix
  });

  const [categoricalSelection, setCategoricalSelection] = useState({
    column: ''
  });

  const [datetimeSelection, setDatetimeSelection] = useState({
    column: '',
    interval: 'daily'
  });

  const [numCatSelection, setNumCatSelection] = useState({
    numericalColumn: '',
    categoricalColumn: ''
  });

  // Updated trend selection to include aggregation and interval
  const [trendSelection, setTrendSelection] = useState({
    datetimeColumn: '',
    valueColumn: '',
    aggregation: 'average', // 'average' or 'sum'
    interval: 'daily'       // 'hourly', 'daily', 'monthly', 'yearly'
  });

  // Styling consistent with your example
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

  // Function to calculate Pearson correlation coefficient between two arrays
  const calculateCorrelation = (x, y) => {
    const n = x.length;
    if (n !== y.length || n === 0) return 0;

    // Calculate means
    const xMean = x.reduce((sum, val) => sum + val, 0) / n;
    const yMean = y.reduce((sum, val) => sum + val, 0) / n;

    // Calculate covariance and standard deviations
    let covariance = 0;
    let xVariance = 0;
    let yVariance = 0;

    for (let i = 0; i < n; i++) {
      const xDiff = x[i] - xMean;
      const yDiff = y[i] - yMean;
      covariance += xDiff * yDiff;
      xVariance += xDiff * xDiff;
      yVariance += yDiff * yDiff;
    }

    // Avoid division by zero
    if (xVariance === 0 || yVariance === 0) return 0;

    // Calculate correlation coefficient
    return covariance / (Math.sqrt(xVariance) * Math.sqrt(yVariance));
  };

  // Function to generate correlation matrix for selected columns
  const generateCorrelationMatrix = (selectedColumns) => {
    // Extract numerical data for each selected column
    const columnData = {};

    selectedColumns.forEach(column => {
      columnData[column] = tableData
        .map(row => parseFloat(row[column]))
        .filter(val => !isNaN(val));
    });

    // Calculate correlation matrix
    const correlationMatrix = [];

    selectedColumns.forEach((column1, i) => {
      correlationMatrix[i] = [];
      selectedColumns.forEach((column2, j) => {
        if (i === j) {
          // Correlation of a column with itself is always 1
          correlationMatrix[i][j] = 1;
        } else {
          // Calculate correlation between two columns
          correlationMatrix[i][j] = calculateCorrelation(
            columnData[column1],
            columnData[column2]
          );
        }
      });
    });

    return correlationMatrix;
  };

  // Effect to fetch data when component mounts or when filename changes
  useEffect(() => {
    if (filename && sheetName) {
      fetchData();
    }
  }, [filename, sheetName]);

  // Effect to re-fetch data when featureEngineeringVersion changes
  useEffect(() => {
    if (filename && sheetName && featureEngineeringVersion) {
      console.log("Feature engineering changes detected, refreshing visualization data");
      fetchData();
      setDataUpdated(true);

      // Reset the dataUpdated flag after 5 seconds
      const timer = setTimeout(() => {
        setDataUpdated(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [featureEngineeringVersion]);

  const fetchData = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const token = localStorage.getItem('token');

      // First, get the updated column information from updated_overview
      const overviewRes = await fetch(
        `${process.env.REACT_APP_BASE_URL}/updated_overview?Filename=${encodeURIComponent(filename)}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const overviewData = await overviewRes.json();

      if (overviewRes.ok) {
        // Extract column types from the overview response
        // The API returns column_types with numerical, categorical, and dates arrays
        const columnTypes = overviewData.column_types || {};

        setColumns({
          numerical: columnTypes.numerical || [],
          categorical: columnTypes.categorical || [],
          datetime: columnTypes.dates || [], // Note: API uses 'dates' but we use 'datetime' in our component
          all: [
            ...(columnTypes.numerical || []),
            ...(columnTypes.categorical || []),
            ...(columnTypes.dates || [])
          ]
        });

        console.log("Updated column information loaded successfully");
      } else {
        console.warn("Column data fetch error:", overviewData.error);

        // Fallback to original get_data endpoint if updated_overview fails
        const columnsRes = await fetch(
          `${process.env.REACT_APP_BASE_URL}/get_data?table_name=${encodeURIComponent(filename)}&sheet_name=${encodeURIComponent(sheetName)}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        const columnsData = await columnsRes.json();

        if (columnsRes.ok) {
          setColumns({
            numerical: columnsData.numerical_columns || [],
            categorical: columnsData.categorical_columns || [],
            datetime: columnsData.datetime_columns || [],
            all: [
              ...(columnsData.numerical_columns || []),
              ...(columnsData.categorical_columns || []),
              ...(columnsData.datetime_columns || [])
            ]
          });
          console.log("Original column information loaded as fallback");
        } else {
          setErrorMessage(columnsData.error || "Failed to fetch column information");
          setIsLoading(false);
          return;
        }
      }

      // Now fetch the updated data
      const dataRes = await fetch(
        `${process.env.REACT_APP_BASE_URL}/updated_display?Filename=${encodeURIComponent(filename)}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const actualData = await dataRes.json();

            if (dataRes.ok && Array.isArray(actualData)) {
        console.log("Updated data fetched successfully:", actualData.length, "rows");
        setTableData(actualData);

        // Reset selections when data changes
        resetSelections();
      } else {
        console.warn("Data fetch error:", actualData.error || "Unknown error");
        setErrorMessage(actualData.error || "Failed to fetch updated data");
        setIsLoading(false);
        return;
      }

      // Try to fetch statistics but don't block if it fails
      try {
        const statsRes = await fetch(
          `${process.env.REACT_APP_BASE_URL}/updated_statistics?Filename=${encodeURIComponent(filename)}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        const statsData = await statsRes.json();

        if (statsRes.ok) {
          console.log("Updated statistics loaded successfully");
          // You can use statsData here if needed for additional visualization options
        } else {
          console.warn("Statistics fetch warning:", statsData.error);
          // Continue even if statistics fetch fails
        }
      } catch (statsError) {
        console.warn("Statistics fetch error (caught):", statsError);
        // Silently continue if statistics fetch fails
      }

    } catch (err) {
      console.error("Error fetching updated data:", err);
      setErrorMessage("Error connecting to server");
    } finally {
      setIsLoading(false);
    }
  };

  const resetSelections = () => {
    setNumericalSelection({
      chartType: 'bar',
      column: '',
      secondColumn: '',
      correlationColumns: [] // Reset correlation columns too
    });
    setCategoricalSelection({ column: '' });
    setDatetimeSelection({ column: '', interval: 'daily' });
    setNumCatSelection({ numericalColumn: '', categoricalColumn: '' });
    setTrendSelection({
      datetimeColumn: '',
      valueColumn: '',
      aggregation: 'average',
      interval: 'daily'
    });
    setChartData(null);
  };

  const handleTabClick = (tabName, e) => {
    e.preventDefault();
    setActiveTab(tabName);
    setChartData(null); // Reset chart when changing tabs
  };

  // Generate visualization based on current tab and selections
  const generateVisualization = async () => {
    setIsLoading(true);
    setErrorMessage('');
    setChartData(null);

    try {
      // Use the data we already have instead of making new API calls
      if (tableData.length === 0) {
        throw new Error("No data available for visualization");
      }

      // Process the data based on the active tab and selections
      let processedData;

      switch(activeTab) {
        case 'numerical':
          processedData = processNumericalData();
          break;

        case 'categorical':
          processedData = processCategoricalData();
          break;

        case 'datetime':
          processedData = processDatetimeData();
          break;

        case 'numcat':
          processedData = processNumCatData();
          break;

        case 'trends':
          processedData = processTrendsData();
          break;

        default:
          throw new Error('Invalid tab selection');
      }

      setChartData(processedData.data);
      setChartOptions(processedData.options);

    } catch (error) {
      console.error('Error generating visualization:', error);
      setErrorMessage(error.message || 'Error generating visualization');
    } finally {
      setIsLoading(false);
    }
  };

  // Process data for numerical visualization
 const processNumericalData = () => {
  const column = numericalSelection.column;
  const chartType = numericalSelection.chartType;
  const secondColumn = numericalSelection.secondColumn;

    if (chartType === 'correlation') {
      // For correlation matrix, use the selected columns
      const selectedColumns = numericalSelection.correlationColumns;

      if (selectedColumns.length < 2) {
        throw new Error("Please select at least 2 columns for correlation analysis");
      }

      // Generate correlation matrix
      const correlationMatrix = generateCorrelationMatrix(selectedColumns);

      // Return data in a format our custom component can use
      return {
        data: {
          correlationMatrix: correlationMatrix,
          columns: selectedColumns
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      };
    }

    // Extract the data for the selected column
  const values = tableData.map(row => parseFloat(row[column])).filter(val => !isNaN(val));

  if (values.length === 0) {
    throw new Error("No valid numerical data found for the selected column");
  }

  if (chartType === 'bar') {
    // For bar chart, group data into bins/ranges
    const min = Math.min(...values);
    const max = Math.max(...values);

    // Determine if we're dealing with integers or continuous values
    const isIntegerData = values.every(val => Number.isInteger(val));
    const uniqueValues = [...new Set(values)];
    const hasSmallRange = uniqueValues.length <= 10;

    let bins, binLabels;

    // If we have integer data with a small range of unique values, use those directly
    if (isIntegerData && hasSmallRange) {
      // Sort unique values
      const sortedValues = uniqueValues.sort((a, b) => a - b);

      // Create a bin for each unique value
      bins = sortedValues.map(val => values.filter(v => v === val).length);
      binLabels = sortedValues.map(val => val.toString());
    }
    // For years or other integer data with a larger range
    else if (isIntegerData && max - min <= 20) {
      // Create bins for each integer in the range
      const range = Math.ceil(max) - Math.floor(min) + 1;
      bins = Array(range).fill(0);
      binLabels = Array(range).fill(0).map((_, i) => (Math.floor(min) + i).toString());

      // Count values in each bin
      values.forEach(val => {
        const binIndex = Math.floor(val) - Math.floor(min);
        if (binIndex >= 0 && binIndex < bins.length) {
          bins[binIndex]++;
        }
      });
    }
    // For continuous data or large integer ranges, use smart binning
    else {
      // Determine a reasonable bin size based on data range
      const range = max - min;
      let binCount = 10; // Default
      let binSize;

      // For larger ranges, use nice round numbers for bin size
      if (range > 100) {
        binSize = Math.ceil(range / binCount / 10) * 10;
      } else if (range > 10) {
        binSize = Math.ceil(range / binCount);
      } else {
        // For small ranges, use appropriate decimal precision
        const decimalPlaces = Math.max(0, 2 - Math.floor(Math.log10(range)));
        binSize = parseFloat((range / binCount).toFixed(decimalPlaces));
        if (binSize === 0) binSize = range / binCount; // Fallback if rounding makes it zero
      }

      // Adjust min and max to nice round numbers
      const adjustedMin = Math.floor(min / binSize) * binSize;
      const adjustedMax = Math.ceil(max / binSize) * binSize;

      // Recalculate bin count based on adjusted range
      binCount = Math.ceil((adjustedMax - adjustedMin) / binSize);

      // Initialize bins
      bins = Array(binCount).fill(0);
      binLabels = Array(binCount).fill(0).map((_, i) => {
        const start = adjustedMin + i * binSize;
        const end = start + binSize;

        // Format with appropriate precision
        const formatNumber = (num) => {
          if (Number.isInteger(num) || num > 100) {
            return num.toFixed(0);
          } else {
            return num.toFixed(1);
          }
        };

        return `${formatNumber(start)} - ${formatNumber(end)}`;
      });

      // Count values in each bin
      values.forEach(val => {
        const binIndex = Math.min(
          Math.floor((val - adjustedMin) / binSize),
          binCount - 1
        );
        if (binIndex >= 0) {
          bins[binIndex]++;
        }
      });
    }

    return {
      data: {
        labels: binLabels,
        datasets: [{
          label: column,
          data: bins,
          backgroundColor: Array(bins.length).fill(getColorWithOpacity(colorPalette[0])),
          borderColor: Array(bins.length).fill(colorPalette[0]),
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: `Distribution of ${column}`
          }
        },
        scales: {
          x: {
            barPercentage: 0.6,
            categoryPercentage: 0.7
          }
        }
      }
    };
    } else if (chartType === 'scatter') {
      // For scatter plot, we need two numerical columns
      if (!secondColumn) {
        throw new Error("Please select a second numerical column for the scatter plot");
      }

      // Extract data for both columns
      const scatterData = tableData
        .map(row => {
          const x = parseFloat(row[column]);
          const y = parseFloat(row[secondColumn]);
          if (!isNaN(x) && !isNaN(y)) {
            return { x, y };
          }
          return null;
        })
        .filter(point => point !== null);

      if (scatterData.length === 0) {
        throw new Error("No valid data points found for the selected columns");
      }

      return {
        data: {
          datasets: [{
            label: `${column} vs ${secondColumn}`,
            data: scatterData,
            backgroundColor: getColorWithOpacity(colorPalette[12]),
            pointRadius: 5,
            pointHoverRadius: 7
          }]
        },
        options: {
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: `Scatter Plot: ${column} vs ${secondColumn}`
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  return `(${context.parsed.x.toFixed(2)}, ${context.parsed.y.toFixed(2)})`;
                }
              }
            }
          },
          scales: {
            x: {
              title: {
                display: true,
                text: column
              }
            },
            y: {
              title: {
                display: true,
                text: secondColumn
              }
            }
          }
        }
      };
    }
  };

  // Process data for categorical visualization
  const processCategoricalData = () => {
    const column = categoricalSelection.column;

    // Count occurrences of each category
    const categoryCounts = {};

    tableData.forEach(row => {
      const value = row[column];
      if (value !== undefined && value !== null && value !== '') {
        categoryCounts[value] = (categoryCounts[value] || 0) + 1;
      }
    });

    const categories = Object.keys(categoryCounts);
    const counts = categories.map(cat => categoryCounts[cat]);

    // Limit to top 10 categories if there are too many
    let displayCategories = categories;
    let displayCounts = counts;

    if (categories.length > 10) {
      // Sort by count and take top 10
      const categoryData = categories.map((cat, i) => ({ category: cat, count: counts[i] }));
      categoryData.sort((a, b) => b.count - a.count);

      displayCategories = categoryData.slice(0, 10).map(item => item.category);
      displayCounts = categoryData.slice(0, 10).map(item => item.count);
    }

    // Get colors for the chart - one for each category
    const chartColors = getChartColors(displayCategories.length, 18);

    return {
      data: {
        labels: displayCategories,
        datasets: [{
          label: column,
          data: displayCounts,
          backgroundColor: Array(displayCategories.length).fill(getColorWithOpacity(colorPalette[18])),
          borderColor: Array(displayCategories.length).fill(colorPalette[18]),
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: `Distribution of ${column}`
          }
        }
      }
    };
  };

  // Process data for datetime visualization
  const processDatetimeData = () => {
    const column = datetimeSelection.column;
    const interval = datetimeSelection.interval;

    // Parse dates and group by the selected interval
    const dateGroups = {};

    tableData.forEach(row => {
      const dateValue = row[column];
      if (!dateValue) return;

      try {
        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return; // Skip invalid dates

        let groupKey;

        switch(interval) {
          case 'hourly':
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:00`;
            break;
          case 'daily':
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
            break;
          case 'monthly':
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}`;
            break;
          case 'yearly':
            groupKey = `${date.getFullYear()}`;
            break;
          default:
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        }

        dateGroups[groupKey] = (dateGroups[groupKey] || 0) + 1;
      } catch (e) {
        console.error("Error parsing date:", e);
      }
    });

    // Sort dates chronologically
    const sortedDates = Object.keys(dateGroups).sort();
    const counts = sortedDates.map(date => dateGroups[date]);

    // Format date labels based on interval
    const formattedLabels = sortedDates.map(date => {
      if (interval === 'monthly') {
        const [year, month] = date.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month)-1]} ${year}`;
      } else if (interval === 'yearly') {
        return date;
      } else {
        return date;
      }
    });

    return {
      data: {
        labels: formattedLabels,
        datasets: [{
          label: `${column} (${interval})`,
          data: counts,
          borderColor: colorPalette[5],
          backgroundColor: getColorWithOpacity(colorPalette[3], 0.2),
          tension: 0.1,
          fill: true
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: `${interval.charAt(0).toUpperCase() + interval.slice(1)} Distribution for ${column}`
          }
        }
      }
    };
  };

  // Process data for numerical vs categorical visualization
  const processNumCatData = () => {
    const numCol = numCatSelection.numericalColumn;
    const catCol = numCatSelection.categoricalColumn;

    // Group numerical values by category
    const categoryGroups = {};

    tableData.forEach(row => {
      const catValue = row[catCol];
      const numValue = parseFloat(row[numCol]);

      if (catValue && !isNaN(numValue)) {
        if (!categoryGroups[catValue]) {
          categoryGroups[catValue] = [];
        }
        categoryGroups[catValue].push(numValue);
      }
    });

    // Calculate average for each category
    const categories = Object.keys(categoryGroups);
    const averages = categories.map(cat => {
      const values = categoryGroups[cat];
      return values.reduce((sum, val) => sum + val, 0) / values.length;
    });

    // Limit to top 10 categories if there are too many
    let displayCategories = categories;
    let displayAverages = averages;

    if (categories.length > 10) {
      // Sort by average value and take top 10
      const categoryData = categories.map((cat, i) => ({ category: cat, average: averages[i] }));
      categoryData.sort((a, b) => b.average - a.average);

      displayCategories = categoryData.slice(0, 10).map(item => item.category);
      displayAverages = categoryData.slice(0, 10).map(item => item.average);
    }

    // Get colors for the chart
    const chartColors = getChartColors(displayCategories.length, 6);

    return {
      data: {
        labels: displayCategories,
        datasets: [{
          label: `Average ${numCol} by ${catCol}`,
          data: displayAverages,
          backgroundColor: Array(displayCategories.length).fill(getColorWithOpacity(colorPalette[6])),
          borderColor: Array(displayCategories.length).fill(colorPalette[6]),
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: `Average ${numCol} by ${catCol}`
          }
        }
      }
    };
  };

  // Enhanced process data for datetime trends visualization
  const processTrendsData = () => {
    const dateCol = trendSelection.datetimeColumn;
    const valueCol = trendSelection.valueColumn;
    const aggregation = trendSelection.aggregation;
    const interval = trendSelection.interval;

    // Check if value column is categorical or numerical
    const isValueColumnCategorical = columns.categorical.includes(valueCol);

    // Group data by date and category (if applicable)
    const dateGroups = {};

    tableData.forEach(row => {
      const dateValue = row[dateCol];
      if (!dateValue) return;

      try {
        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return; // Skip invalid dates

                // Format date key based on selected interval
        let groupKey;
        switch(interval) {
          case 'hourly':
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:00`;
            break;
          case 'daily':
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
            break;
          case 'monthly':
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}`;
            break;
          case 'yearly':
            groupKey = `${date.getFullYear()}`;
            break;
          default:
            groupKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        }

        if (isValueColumnCategorical) {
          // For categorical columns, track each category separately
          const categoryValue = row[valueCol] || 'Unknown';

          if (!dateGroups[groupKey]) {
            dateGroups[groupKey] = {};
          }

          if (!dateGroups[groupKey][categoryValue]) {
            dateGroups[groupKey][categoryValue] = {
              count: 0
            };
          }

          dateGroups[groupKey][categoryValue].count += 1;
        } else {
          // For numerical columns, track sum and count for aggregation
          const numValue = valueCol === dateCol ? 1 : // If same column selected, count occurrences
            isNaN(parseFloat(row[valueCol])) ? null : parseFloat(row[valueCol]);

          if (numValue === null) return;

          if (!dateGroups[groupKey]) {
            dateGroups[groupKey] = {
              sum: 0,
              count: 0
            };
          }

          dateGroups[groupKey].sum += numValue;
          dateGroups[groupKey].count += 1;
        }
      } catch (e) {
        console.error("Error processing date:", e);
      }
    });

    // Sort dates chronologically
    const sortedDates = Object.keys(dateGroups).sort();

    // Format date labels based on interval
    const formattedLabels = sortedDates.map(date => {
      if (interval === 'monthly') {
        const [year, month] = date.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month)-1]} ${year}`;
      } else if (interval === 'yearly') {
        return date;
      } else {
        return date;
      }
    });

    if (isValueColumnCategorical) {
      // For categorical columns, create a dataset for each category
      const categories = new Set();

      // Find all unique categories
      sortedDates.forEach(date => {
        Object.keys(dateGroups[date]).forEach(category => {
          categories.add(category);
        });
      });

      // Convert to array and limit to top 10 if there are too many
      let categoryList = Array.from(categories);
      if (categoryList.length > 10) {
        // Count total occurrences of each category
        const categoryCounts = {};
        categoryList.forEach(cat => {
          categoryCounts[cat] = 0;
          sortedDates.forEach(date => {
            if (dateGroups[date][cat]) {
              categoryCounts[cat] += dateGroups[date][cat].count;
            }
          });
        });

        // Sort by count and take top 10
        categoryList = Object.entries(categoryCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(item => item[0]);
      }

      // Create a dataset for each category
      const datasets = categoryList.map((category, index) => {
        const color = colorPalette[index % colorPalette.length];

        // Get counts for this category across all dates
        const data = sortedDates.map(date => {
          if (dateGroups[date][category]) {
            return dateGroups[date][category].count;
          }
          return 0;
        });

        return {
          label: category,
          data: data,
          borderColor: color,
          backgroundColor: getColorWithOpacity(color, 0.1),
          tension: 0.1,
          fill: false
        };
      });

      return {
        data: {
          labels: formattedLabels,
          datasets: datasets
        },
        options: {
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: `${valueCol} Trends by ${interval.charAt(0).toUpperCase() + interval.slice(1)}`
            },
            tooltip: {
              mode: 'index',
              intersect: false
            }
          },
          scales: {
            y: {
              title: {
                display: true,
                text: 'Count'
              }
            },
            x: {
              title: {
                display: true,
                text: interval.charAt(0).toUpperCase() + interval.slice(1)
              }
            }
          }
        }
      };
    } else {
      // For numerical columns, create a single dataset with the selected aggregation
      const aggregatedData = sortedDates.map(date => {
        if (aggregation === 'sum') {
          return dateGroups[date].sum;
        } else { // average
          return dateGroups[date].sum / dateGroups[date].count;
        }
      });

      return {
        data: {
          labels: formattedLabels,
          datasets: [{
            label: `${aggregation === 'sum' ? 'Sum of' : 'Average'} ${valueCol}`,
            data: aggregatedData,
            borderColor: colorPalette[33],
            backgroundColor: getColorWithOpacity(colorPalette[33], 0.2),
            tension: 0.1,
            fill: true
          }]
        },
        options: {
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: `${aggregation === 'sum' ? 'Sum of' : 'Average'} ${valueCol} by ${interval.charAt(0).toUpperCase() + interval.slice(1)}`
            }
          },
          scales: {
            y: {
              title: {
                display: true,
                text: aggregation === 'sum' ? 'Sum' : 'Average'
              }
            },
            x: {
              title: {
                display: true,
                text: interval.charAt(0).toUpperCase() + interval.slice(1)
              }
            }
          }
        }
      };
    }
  };

// Render the appropriate chart based on active tab and chart type
const renderChart = () => {
  if (!chartData) return null;

  switch(activeTab) {
    case 'numerical':
      if (numericalSelection.chartType === 'bar') {
        // Make sure we have the right data structure for a bar chart
        if (!chartData.datasets) return null;
        return <Bar data={chartData} options={chartOptions} />;
      } else if (numericalSelection.chartType === 'scatter') {
        // Make sure we have the right data structure for a scatter plot
        if (!chartData.datasets) return null;
        return <Scatter data={chartData} options={chartOptions} />;
      } else {
        // For correlation matrix, check for the right data structure
        if (!chartData.correlationMatrix && !chartData.columns) return null;
        return <CorrelationHeatmap data={chartData} options={chartOptions} />;
      }

    case 'categorical':
      if (!chartData.datasets) return null;
      return <Bar data={chartData} options={chartOptions} />;

    case 'datetime':
      if (!chartData.datasets) return null;
      return <Line data={chartData} options={chartOptions} />;

    case 'numcat':
      if (!chartData.datasets) return null;
      return <Bar data={chartData} options={chartOptions} />;

    case 'trends':
      if (!chartData.datasets) return null;
      return <Line data={chartData} options={chartOptions} />;

    default:
      if (!chartData.datasets) return null;
      return <Bar data={chartData} options={chartOptions} />;
  }
};


  return (
    <div className="visualization-container mt-4 mb-4">
      <h3 className="mb-3">Visualizations</h3>

      {/* Show notification when data is updated due to feature engineering changes */}
      {dataUpdated && (
        <div className="alert alert-info mb-3">
          <i className="bi bi-info-circle me-2"></i>
          Visualization data has been updated with the latest feature engineering changes.
        </div>
      )}

      <ul className="nav nav-tabs">
        <li className="nav-item">
          <a
            className={`nav-link ${activeTab === 'numerical' ? 'active' : ''}`}
            onClick={(e) => handleTabClick('numerical', e)}
            href="#numerical"
            role="button"
          >
            Numerical Columns
          </a>
        </li>
        <li className="nav-item">
          <a
            className={`nav-link ${activeTab === 'categorical' ? 'active' : ''}`}
            onClick={(e) => handleTabClick('categorical', e)}
            href="#categorical"
            role="button"
          >
            Categorical Columns
          </a>
        </li>
        <li className="nav-item">
          <a
            className={`nav-link ${activeTab === 'datetime' ? 'active' : ''}`}
            onClick={(e) => handleTabClick('datetime', e)}
            href="#datetime"
            role="button"
          >
            Date-time Columns
          </a>
        </li>
        <li className="nav-item">
          <a
            className={`nav-link ${activeTab === 'numcat' ? 'active' : ''}`}
            onClick={(e) => handleTabClick('numcat', e)}
            href="#numcat"
            role="button"
          >
            Numerical vs Categorical
          </a>
        </li>
        <li className="nav-item">
          <a
            className={`nav-link ${activeTab === 'trends' ? 'active' : ''}`}
            onClick={(e) => handleTabClick('trends', e)}
            href="#trends"
            role="button"
          >
            Date-time Trends
          </a>
        </li>
      </ul>
      {/* Content for each tab */}
      <div className="tab-content mt-3" style={{ border: 'none', borderTop: '1px solid #dee2e6' }}>
        <div className="card">
          <div className="card-body">
            {isLoading ? (
              <div className="d-flex justify-content-center mt-3">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <div className="ms-2">Loading...</div>
              </div>
            ) : (
              <>
              {/* Numerical Columns Tab Content */}
              {activeTab === 'numerical' && (
                <div>
                  <h6 className="card-title">Numerical Column Visualization</h6>

                  <div className="row mb-3">
                    <div className="col-md-6">
                      <label htmlFor="numericalChartType" className="form-label">Chart Type:</label>

<select
  id="numericalChartType"
  className="form-select"
  value={numericalSelection.chartType}
  onChange={(e) => {
    // Reset chart data when changing chart type
    setChartData(null);
    setChartOptions({});

    setNumericalSelection({
      ...numericalSelection,
      chartType: e.target.value,
      // Reset second column when changing chart type
      secondColumn: e.target.value === 'scatter' ? numericalSelection.secondColumn : '',
      // Reset correlation columns when changing chart type
      correlationColumns: e.target.value === 'correlation' ? numericalSelection.correlationColumns : []
    });
  }}
>
  <option value="bar">Bar Chart</option>
  <option value="scatter">Scatter Plot</option>
  {/* <option value="correlation">Correlation Heatmap</option> */}
</select>

                    </div>

                    {/* Show column selector for bar chart and scatter plot (X-axis) */}
                    {(numericalSelection.chartType === 'bar' || numericalSelection.chartType === 'scatter') && (
                      <div className="col-md-6">
                        <label htmlFor="numericalColumn" className="form-label">
                          {numericalSelection.chartType === 'scatter' ? 'X-Axis Column:' : 'Select Column:'}
                        </label>
                        <select
                          id="numericalColumn"
                          className="form-select"
                          value={numericalSelection.column}
                          onChange={(e) => setNumericalSelection({...numericalSelection, column: e.target.value})}
                        >
                          <option value="">-- Select a numerical column --</option>
                          {columns.numerical.map((column, index) => (
                            <option key={index} value={column}>{column}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Show second column selector only for scatter plots */}
                  {numericalSelection.chartType === 'scatter' && (
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label htmlFor="secondNumericalColumn" className="form-label">Y-Axis Column:</label>
                        <select
                          id="secondNumericalColumn"
                          className="form-select"
                          value={numericalSelection.secondColumn}
                          onChange={(e) => setNumericalSelection({...numericalSelection, secondColumn: e.target.value})}
                        >
                          <option value="">-- Select a numerical column --</option>
                          {columns.numerical
                            .filter(col => col !== numericalSelection.column) // Exclude the first selected column
                            .map((column, index) => (
                              <option key={index} value={column}>{column}</option>
                            ))
                          }
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Show multi-select for correlation matrix */}
                  {numericalSelection.chartType === 'correlation' && (
                    <div className="row mb-3">
                      <div className="col-12">
                        <label htmlFor="correlationColumns" className="form-label">Select Columns for Correlation Analysis:</label>
                        <div className="border p-2 rounded" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                          {columns.numerical.map((column, index) => (
                            <div key={index} className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                id={`corr-${index}`}
                                checked={numericalSelection.correlationColumns.includes(column)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setNumericalSelection({
                                      ...numericalSelection,
                                      correlationColumns: [...numericalSelection.correlationColumns, column]
                                    });
                                  } else {
                                    setNumericalSelection({
                                      ...numericalSelection,
                                      correlationColumns: numericalSelection.correlationColumns.filter(col => col !== column)
                                    });
                                  }
                                }}
                              />
                              <label className="form-check-label" htmlFor={`corr-${index}`}>
                                {column}
                              </label>
                            </div>
                          ))}
                        </div>
                                                <small className="text-muted">
                          Select at least 2 columns. For better visualization, limit to 10 columns.
                        </small>
                        {numericalSelection.correlationColumns.length > 10 && (
                          <div className="alert alert-warning mt-2 p-2 small">
                            <i className="bi bi-exclamation-triangle me-2"></i>
                            Large correlation matrices may be difficult to read. Consider selecting fewer columns.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

                {/* Categorical Columns Tab Content */}
                {activeTab === 'categorical' && (
                  <div>
                    <h6 className="card-title">Categorical Column Visualization</h6>

                    <div className="mb-3">
                      <label htmlFor="categoricalColumn" className="form-label">Select Column:</label>
                      <select
                        id="categoricalColumn"
                        className="form-select"
                        value={categoricalSelection.column}
                        onChange={(e) => setCategoricalSelection({...categoricalSelection, column: e.target.value})}
                      >
                        <option value="">-- Select a categorical column --</option>
                        {columns.categorical.map((column, index) => (
                          <option key={index} value={column}>{column}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                {/* Date-time Columns Tab Content */}
                {activeTab === 'datetime' && (
                  <div>
                    <h6 className="card-title">Date-time Column Visualization</h6>

                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label htmlFor="datetimeColumn" className="form-label">Select Date-time Column:</label>
                        <select
                          id="datetimeColumn"
                          className="form-select"
                          value={datetimeSelection.column}
                          onChange={(e) => setDatetimeSelection({...datetimeSelection, column: e.target.value})}
                        >
                          <option value="">-- Select a date-time column --</option>
                          {columns.datetime.map((column, index) => (
                            <option key={index} value={column}>{column}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label htmlFor="datetimeInterval" className="form-label">Select Interval:</label>
                        <select
                          id="datetimeInterval"
                          className="form-select"
                          value={datetimeSelection.interval}
                          onChange={(e) => setDatetimeSelection({...datetimeSelection, interval: e.target.value})}
                        >
                          <option value="hourly">Hourly</option>
                          <option value="daily">Daily</option>
                          <option value="monthly">Monthly</option>
                          <option value="yearly">Yearly</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
                {/* Numerical vs Categorical Tab Content */}
                {activeTab === 'numcat' && (
                  <div>
                    <h6 className="card-title">Numerical vs Categorical Analysis</h6>

                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label htmlFor="numCatNumerical" className="form-label">Select Numerical Column:</label>
                        <select
                          id="numCatNumerical"
                          className="form-select"
                          value={numCatSelection.numericalColumn}
                          onChange={(e) => setNumCatSelection({...numCatSelection, numericalColumn: e.target.value})}
                        >
                          <option value="">-- Select a numerical column --</option>
                          {columns.numerical.map((column, index) => (
                            <option key={index} value={column}>{column}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label htmlFor="numCatCategorical" className="form-label">Select Categorical Column:</label>
                        <select
                          id="numCatCategorical"
                          className="form-select"
                          value={numCatSelection.categoricalColumn}
                          onChange={(e) => setNumCatSelection({...numCatSelection, categoricalColumn: e.target.value})}
                        >
                          <option value="">-- Select a categorical column --</option>
                          {columns.categorical.map((column, index) => (
                            <option key={index} value={column}>{column}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
                {/* Date-time Trends Tab Content - Enhanced Version */}
                {activeTab === 'trends' && (
                  <div>
                    <h6 className="card-title">Date-time Trends Analysis</h6>

                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label htmlFor="trendDatetime" className="form-label">Select Date-time Column:</label>
                        <select
                          id="trendDatetime"
                          className="form-select"
                          value={trendSelection.datetimeColumn}
                          onChange={(e) => setTrendSelection({...trendSelection, datetimeColumn: e.target.value})}
                        >
                          <option value="">-- Select a date-time column --</option>
                          {columns.datetime.map((column, index) => (
                            <option key={index} value={column}>{column}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label htmlFor="trendValue" className="form-label">Select Value Column:</label>
                        <select
                          id="trendValue"
                          className="form-select"
                          value={trendSelection.valueColumn}
                          onChange={(e) => setTrendSelection({...trendSelection, valueColumn: e.target.value})}
                        >
                          <option value="">-- Select a value column --</option>
                          {columns.all.map((column, index) => (
                            <option key={index} value={column}>{column}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label htmlFor="trendInterval" className="form-label">Time Interval:</label>
                        <select
                          id="trendInterval"
                          className="form-select"
                          value={trendSelection.interval}
                          onChange={(e) => setTrendSelection({...trendSelection, interval: e.target.value})}
                        >
                          <option value="hourly">Hourly</option>
                          <option value="daily">Daily</option>
                          <option value="monthly">Monthly</option>
                          <option value="yearly">Yearly</option>
                        </select>
                      </div>

                      {/* Only show aggregation options for numerical columns */}
                      {trendSelection.valueColumn && !columns.categorical.includes(trendSelection.valueColumn) && (
                        <div className="col-md-6">
                          <label htmlFor="trendAggregation" className="form-label">Aggregation Method:</label>
                          <select
                            id="trendAggregation"
                            className="form-select"
                            value={trendSelection.aggregation}
                            onChange={(e) => setTrendSelection({...trendSelection, aggregation: e.target.value})}
                          >
                            <option value="average">Average</option>
                            <option value="sum">Sum</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Show explanation based on column type */}
                    {trendSelection.valueColumn && (
                      <div className="alert alert-info small">
                        {columns.categorical.includes(trendSelection.valueColumn) ? (
                          <p>
                            <i className="bi bi-info-circle me-2"></i>
                            For categorical columns, a separate trend line will be shown for each unique value (limited to top 10 if there are many).
                          </p>
                        ) : (
                          <p>
                            <i className="bi bi-info-circle me-2"></i>
                            For numerical columns, you can choose to display either the sum or average over time.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {/* Generate Button - shown for all tabs */}
                <button
                  className="btn btn-primary mt-3"
                  onClick={generateVisualization}
                  disabled={
                    isLoading ||
                    (activeTab === 'numerical' && numericalSelection.chartType === 'bar' && !numericalSelection.column) ||
                    (activeTab === 'numerical' && numericalSelection.chartType === 'scatter' && (!numericalSelection.column || !numericalSelection.secondColumn)) ||
                    (activeTab === 'numerical' && numericalSelection.chartType === 'correlation' && numericalSelection.correlationColumns.length < 2) ||
                    (activeTab === 'categorical' && !categoricalSelection.column) ||
                    (activeTab === 'datetime' && !datetimeSelection.column) ||
                    (activeTab === 'numcat' && (!numCatSelection.numericalColumn || !numCatSelection.categoricalColumn)) ||
                    (activeTab === 'trends' && (!trendSelection.datetimeColumn || !trendSelection.valueColumn))
                  }
                >
                  Generate Visualization
                </button>

                {errorMessage && (
                  <div
                    style={{...orangeStyles.messageContainer, ...orangeStyles.error}}
                    role="alert"
                  >
                    {errorMessage}
                  </div>
                )}

                {/* Chart Display Area */}
                {chartData && (
                  <div className="chart-container mt-4" style={{
                    height: activeTab === 'numerical' && numericalSelection.chartType === 'correlation' ? 'auto' : '350px',
                    width: '100%',
                    margin: '0 auto'
                  }}>
                    {renderChart()}
                  </div>
                )}

              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Visualization;
