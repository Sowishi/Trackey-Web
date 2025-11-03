import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import logo from '../../assets/basud_logo.png';
import hatchLogo from '../../assets/hatch.png';
import { onValue, ref, remove } from 'firebase/database';
import { database } from '../../../firebase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const WaterMonitoring = () => {
  const [selectedTimeframe, setSelectedTimeframe] = useState('realtime');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [latestData, setLatestData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [timeFilter, setTimeFilter] = useState('1min');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoadingScreen, setIsLoadingScreen] = useState(true);
  const [logsData, setLogsData] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const dropdownRef = useRef(null);
  const filterDropdownRef = useRef(null);

  // Filter options
  const timeFilterOptions = [
    { value: '1min', label: 'Last 1 Minute', interval: 1 * 60 * 1000 },
    { value: '30min', label: 'Last 30 Minutes', interval: 30 * 60 * 1000 },
    { value: '1hour', label: 'Last 1 Hour', interval: 60 * 60 * 1000 }
  ];

  // Loading screen timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoadingScreen(false);
    }, 3000); // 3 seconds

    return () => clearTimeout(timer);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setIsFilterDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Function to determine status based on actual values
  const getWaterQualityStatus = (parameter, value) => {
    switch (parameter) {
      case 'do':
        if (value >= 6) return 'excellent';
        if (value >= 4) return 'good';
        if (value >= 2) return 'warning';
        return 'danger';
      case 'ph':
        if (value >= 6.5 && value <= 8.5) return 'excellent';
        if (value >= 6 && value <= 9) return 'good';
        if (value >= 5.5 && value <= 9.5) return 'warning';
        return 'danger';
      case 'temp':
        if (value >= 20 && value <= 25) return 'excellent';
        if (value >= 15 && value <= 30) return 'good';
        if (value >= 10 && value <= 35) return 'warning';
        return 'danger';
      case 'turbidity':
        if (value <= 1) return 'excellent';
        if (value <= 5) return 'good';
        if (value <= 10) return 'warning';
        return 'danger';
      case 'ec':
        if (value <= 500) return 'excellent';
        if (value <= 1000) return 'good';
        if (value <= 2000) return 'warning';
        return 'danger';
      case 'tds':
        if (value <= 300) return 'excellent';
        if (value <= 600) return 'good';
        if (value <= 1000) return 'warning';
        return 'danger';
      case 'salinity':
        if (value <= 0.5) return 'excellent';
        if (value <= 1) return 'good';
        if (value <= 2) return 'warning';
        return 'danger';
      default:
        return 'good';
    }
  };

  const getWaterLevelStatus = (level) => {
    // Assuming water level in cm - adjust thresholds based on your tank/cistern dimensions
    if (level >= 80) return 'excellent';  // 80+ cm
    if (level >= 60) return 'good';       // 60-79 cm
    if (level >= 40) return 'warning';    // 40-59 cm
    return 'danger';                      // Below 40 cm
  };

  // Process latest data to create water quality data
  const getWaterQualityData = () => {
    if (!latestData) return {};

    console.log('Latest data:', latestData);
    
    return {
      'Dissolve Oxygen': { 
        value: `${latestData.do?.val?.toFixed(2) || 'N/A'} ${latestData.do?.unit || 'ppm'}`, 
        status: getWaterQualityStatus('do', latestData.do?.val), 
        icon: '💧' 
      },
      'Electrical Conductivity': { 
        value: `${latestData.ec?.val?.toFixed(2) || 'N/A'} ${latestData.ec?.unit || 'μS/cm'}`, 
        status: getWaterQualityStatus('ec', latestData.ec?.val), 
        icon: '⚡' 
      },
      'Potential of Hydrogen': { 
        value: `${latestData.ph?.val?.toFixed(2) || 'N/A'} ${latestData.ph?.unit || 'pH'}`, 
        status: getWaterQualityStatus('ph', latestData.ph?.val), 
        icon: '🧪' 
      },
      'Salinity': { 
        value: `${latestData.salinity?.val?.toFixed(2) || 'N/A'} ${latestData.salinity?.unit || 'ppt'}`, 
        status: getWaterQualityStatus('salinity', latestData.salinity?.val), 
        icon: '🧂' 
      },
      'Total Dissolve Solids': { 
        value: `${latestData.tds?.val?.toFixed(2) || 'N/A'} ${latestData.tds?.unit || 'mg/L'}`, 
        status: getWaterQualityStatus('tds', latestData.tds?.val), 
        icon: '🔬' 
      },
      'Temperature': { 
        value: `${latestData.temperature?.val?.toFixed(2) || 'N/A'} ${latestData.temperature?.unit || '°C'}`, 
        status: getWaterQualityStatus('temp', latestData.temperature?.val), 
        icon: '🌡️' 
      },
      'Turbidity': { 
        value: `${latestData.turbidity?.val?.toFixed(2) || 'N/A'} ${latestData.turbidity?.unit || 'NTU'}`, 
        status: getWaterQualityStatus('turbidity', latestData.turbidity?.val), 
        icon: '💨' 
      }
    };
  };

  // Process latest data to create water level data
  const getWaterLevelData = () => {
    if (!latestData) return {};
    
    return {
      'Water Basin': { 
        value: `${latestData.waterBasin?.val?.toFixed(1) || 'N/A'} ${latestData.waterBasin?.unit || 'cm'}`, 
        status: getWaterLevelStatus(latestData.waterBasin?.val), 
        icon: '🏺' 
      },
      'Water Tank': { 
        value: `${latestData.waterTank?.val?.toFixed(1) || 'N/A'} ${latestData.waterTank?.unit || 'cm'}`, 
        status: getWaterLevelStatus(latestData.waterTank?.val), 
        icon: '📊' 
      }
    };
  };

  const timeframes = [
    { value: 'realtime', label: 'Real-time' },
    { value: '1hour', label: 'Last Hour' },
    { value: '24hours', label: 'Last 24 Hours' },
    { value: '7days', label: 'Last 7 Days' },
    { value: '30days', label: 'Last 30 Days' }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'excellent': return 'text-green-400';
      case 'good': return 'text-blue-400';
      case 'warning': return 'text-yellow-400';
      case 'danger': return 'text-red-400';
      case 'active': return 'text-cyan-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'excellent': return 'bg-green-500/10 border-green-500/20';
      case 'good': return 'bg-blue-500/10 border-blue-500/20';
      case 'warning': return 'bg-yellow-500/10 border-yellow-500/20';
      case 'danger': return 'bg-red-500/10 border-red-500/20';
      case 'active': return 'bg-cyan-500/10 border-cyan-500/20';
      default: return 'bg-gray-500/10 border-gray-500/20';
    }
  };

  const handleSavePDF = () => {
    setIsPdfModalOpen(true);
    // Fetch logs data when modal opens
    const logsRef = ref(database, '/BNHS-Capiz/logs');
    onValue(logsRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Logs data from Firebase:', data);
      
      if (data) {
        // Convert object to array and sort by timestamp (newest first)
        const logsArray = Object.entries(data).map(([key, value]) => ({
          id: key,
          ...value
        })).sort((a, b) => b.timestamp - a.timestamp);
        
        console.log('Processed logs array:', logsArray);
        setLogsData(logsArray);
      } else {
        console.log('No logs data available');
        setLogsData([]);
      }
    });
  };

  const closePdfModal = () => {
    setIsPdfModalOpen(false);
  };

  const openResetModal = () => {
    setIsResetModalOpen(true);
    setConfirmationText('');
  };

  const closeResetModal = () => {
    setIsResetModalOpen(false);
    setConfirmationText('');
    setIsDeleting(false);
  };

  const handleResetData = async () => {
    if (confirmationText !== 'DELETE DATA') {
      return;
    }

    setIsDeleting(true);
    try {
      const dataRef = ref(database, '/BNHS-Capiz/data');
      await remove(dataRef);
      
      // Clear local state
      setAllData([]);
      setFilteredData([]);
      setLatestData(null);
      
      // Close modal after successful deletion
      setTimeout(() => {
        closeResetModal();
      }, 1000);
    } catch (error) {
      console.error('Error deleting data:', error);
      alert('Error deleting data. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF('landscape', 'mm', 'a4');
    
    // Add header
    doc.setFontSize(20);
    doc.setTextColor(6, 182, 212); // Cyan color
    doc.text('BASUD NATIONAL HIGH SCHOOL', 20, 20);
    
    doc.setFontSize(14);
    doc.setTextColor(100, 100, 100);
    doc.text('Water Quality & Level Monitoring System - Logs Report', 20, 30);
    
    // Add filter info
    const selectedFilter = timeFilterOptions.find(t => t.value === timeFilter);
    doc.setFontSize(12);
    doc.setTextColor(50, 50, 50);
    doc.text(`Data Filter: ${selectedFilter?.label || 'N/A'}`, 20, 40);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 47);
    doc.text(`Total Records: ${filteredLogs.length}`, 20, 54);
    
    // Prepare table data from logs
    const tableData = filteredLogs.map(entry => [
      entry.timestamp ? new Date(entry.timestamp * 1000).toLocaleString() : 'N/A',
      entry.do ? entry.do.toFixed(2) : 'N/A',
      entry.ec ? entry.ec.toFixed(2) : 'N/A',
      entry.ph ? entry.ph.toFixed(2) : 'N/A',
      entry.salinity ? entry.salinity.toFixed(2) : 'N/A',
      entry.tds ? entry.tds.toFixed(2) : 'N/A',
      entry.temperature ? entry.temperature.toFixed(2) : 'N/A',
      entry.turbidity ? entry.turbidity.toFixed(2) : 'N/A',
      entry.waterBasin ? entry.waterBasin.toFixed(1) : 'N/A',
      entry.waterTank ? entry.waterTank.toFixed(1) : 'N/A'
    ]);

    // Define table columns
    const columns = [
      'Timestamp',
      'DO (ppm)',
      'EC (μS/cm)',
      'pH',
      'Salinity (ppt)',
      'TDS (mg/L)',
      'Temp (°C)',
      'Turbidity (NTU)',
      'Basin (cm)',
      'Tank (cm)'
    ];

    // Add table
    autoTable(doc, {
      head: [columns],
      body: tableData,
      startY: 65,
      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: 'linebreak',
        halign: 'center'
      },
      headStyles: {
        fillColor: [30, 41, 59], // slate-800
        textColor: [148, 163, 184], // slate-300
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252] // slate-50
      },
      columnStyles: {
        0: { halign: 'left', cellWidth: 35 }, // Timestamp
        1: { cellWidth: 20 }, // DO
        2: { cellWidth: 20 }, // EC
        3: { cellWidth: 15 }, // pH
        4: { cellWidth: 20 }, // Salinity
        5: { cellWidth: 20 }, // TDS
        6: { cellWidth: 20 }, // Temp
        7: { cellWidth: 20 }, // Turbidity
        8: { cellWidth: 20 }, // Cistern
        9: { cellWidth: 20 }  // Tank
      },
      margin: { left: 20, right: 20 }
    });

    // Add footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Page ${i} of ${pageCount}`, 20, doc.internal.pageSize.height - 10);
      doc.text('Generated by Water Monitoring System', doc.internal.pageSize.width - 80, doc.internal.pageSize.height - 10);
    }

    // Download the PDF
    const fileName = `water_monitoring_logs_${new Date().toISOString().split('T')[0]}_${selectedFilter?.value || 'all'}.pdf`;
    doc.save(fileName);
  };

  // Filter data based on selected time interval
  const filterDataByTime = (data, filterValue) => {
    if (!data || data.length === 0) return [];
    
    const selectedFilter = timeFilterOptions.find(option => option.value === filterValue);
    if (!selectedFilter) return data;
    
    const now = Date.now();
    const cutoffTime = now - selectedFilter.interval;
    
    // Check if timestamp is in seconds (Unix timestamp) or milliseconds
    return data.filter(entry => {
      const timestamp = entry.timestamp > 10000000000 ? entry.timestamp : entry.timestamp * 1000;
      return timestamp >= cutoffTime;
    });
  };

  // Update filtered data when allData or timeFilter changes
  useEffect(() => {
    const filtered = filterDataByTime(allData, timeFilter);
    setFilteredData(filtered);
  }, [allData, timeFilter]);

  // Update filtered logs when logsData or timeFilter changes
  useEffect(() => {
    const filtered = filterDataByTime(logsData, timeFilter);
    setFilteredLogs(filtered);
  }, [logsData, timeFilter]);

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.6,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: "easeOut"
      }
    },
    hover: {
      scale: 1.05,
      transition: {
        duration: 0.2,
        ease: "easeInOut"
      }
    }
  };

  const dropdownVariants = {
    hidden: { opacity: 0, y: -10, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.2,
        ease: "easeOut"
      }
    },
    exit: {
      opacity: 0,
      y: -10,
      scale: 0.95,
      transition: {
        duration: 0.15,
        ease: "easeIn"
      }
    }
  };


  useEffect(() => {
    const dataRef = ref(database, '/BNHS-Capiz/data');
    onValue(dataRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Raw data from Firebase:', data);
      
      if (data) {
        // Convert object to array and sort by timestamp (newest first)
        const dataArray = Object.values(data).sort((a, b) => b.timestamp - a.timestamp);
        
        // Find the latest entry
        const latestEntry = dataArray[0];
        
        console.log('Latest data entry:', latestEntry);
        setLatestData(latestEntry);
        setAllData(dataArray);
        setIsLoading(false);
      } else {
        console.log('No data available');
        setIsLoading(false);
      }
    });
  }, []);

  // Timer for updates in PDF modal based on selected filter
  useEffect(() => {
    if (isPdfModalOpen) {
      const selectedFilter = timeFilterOptions.find(option => option.value === timeFilter);
      const refreshInterval = selectedFilter ? Math.min(selectedFilter.interval, 60000) : 60000; // Max 1 minute
      
      const interval = setInterval(() => {
        const logsRef = ref(database, '/BNHS-Capiz/logs');
        onValue(logsRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const logsArray = Object.entries(data).map(([key, value]) => ({
              id: key,
              ...value
            })).sort((a, b) => b.timestamp - a.timestamp);
            setLogsData(logsArray);
          }
        });
      }, refreshInterval);

      return () => clearInterval(interval);
    }
  }, [isPdfModalOpen, timeFilter]);


  return (
    <>
      {/* Loading Screen */}
      <AnimatePresence>
        {isLoadingScreen && (
          <motion.div
            className="fixed inset-0 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center z-50"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-center">
              <motion.div
                className="mb-8"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 1, ease: "easeOut" }}
              >
                <img 
                  src={hatchLogo} 
                  alt="Hatch IQ Logo" 
                  className="w-32 h-32 mx-auto"
                />
              </motion.div>
              
              <motion.h1 
                className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
              >
                Team Hatch IQ
              </motion.h1>
              
              <motion.p 
                className="text-slate-300 text-lg mb-8"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                Solar-Powered Smart Aquaculture System
              </motion.p>
              
              <motion.div
                className="flex items-center justify-center gap-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.7 }}
              >
                <motion.div
                  className="w-3 h-3 bg-cyan-400 rounded-full"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5]
                  }}
                  transition={{ 
                    duration: 1.5,
                    repeat: Infinity,
                    delay: 0
                  }}
                ></motion.div>
                <motion.div
                  className="w-3 h-3 bg-cyan-400 rounded-full"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5]
                  }}
                  transition={{ 
                    duration: 1.5,
                    repeat: Infinity,
                    delay: 0.2
                  }}
                ></motion.div>
                <motion.div
                  className="w-3 h-3 bg-cyan-400 rounded-full"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5]
                  }}
                  transition={{ 
                    duration: 1.5,
                    repeat: Infinity,
                    delay: 0.4
                  }}
                ></motion.div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <motion.div 
        className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6"
        initial="hidden"
        animate="visible"
        variants={containerVariants}
      >
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute -top-40 -right-40 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.6, 0.3]
          }}
          transition={{ 
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        ></motion.div>
        <motion.div 
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.1, 1],
            opacity: [0.2, 0.5, 0.2]
          }}
          transition={{ 
            duration: 5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1
          }}
        ></motion.div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header with controls */}
        <motion.div 
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4"
          variants={itemVariants}
        >
          <div>
            <motion.div 
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <motion.img 
                width={100} 
                height={100} 
                src={logo} 
                alt=""
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                whileHover={{ scale: 1.1, rotate: 5 }}
              />
              <motion.h1 
                className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }}
              >
                BASUD NATIONAL HIGH SCHOOL
              </motion.h1>
            </motion.div>
            <motion.p 
              className="text-slate-300 text-lg"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.6 }}
            >
              Solar-Powered Smart Aquaculture System 
with Real-time Water Monitoring, Imaging, 
Automated Feeding, {"\n"} and Phytoplankton Culture 
for Sustainable Capiz Shell Farming.
            </motion.p>
            <motion.div 
              className="mt-4 flex items-center gap-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.8 }}
            >
              <span className="text-slate-400 text-sm">Developed by</span>
              <span className="text-cyan-400 font-semibold text-sm">Team Hatch IQ</span>
            </motion.div>
          </div>
          
          <motion.div 
            className="flex flex-col sm:flex-row gap-4 items-end"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.8 }}
          >
            {/* Timeframe Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <motion.button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="bg-slate-800/50 backdrop-blur-sm border border-slate-600 text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-700/50 transition-all duration-200 flex items-center gap-2 min-w-[160px]"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="text-cyan-400">⏱️</span>
                {timeframes.find(t => t.value === selectedTimeframe)?.label}
                <motion.span 
                  className="ml-auto"
                  animate={{ rotate: isDropdownOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  ▼
                </motion.span>
              </motion.button>
              
              <AnimatePresence>
                {isDropdownOpen && (
                  <motion.div 
                    className="absolute top-full left-0 mt-2 w-full bg-slate-800/90 backdrop-blur-sm border border-slate-600 rounded-lg shadow-xl z-50"
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    {timeframes.map((timeframe, index) => (
                      <motion.button
                        key={timeframe.value}
                        onClick={() => {
                          setSelectedTimeframe(timeframe.value);
                          setIsDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-700/50 transition-colors duration-200 first:rounded-t-lg last:rounded-b-lg"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        whileHover={{ x: 5 }}
                      >
                        {timeframe.label}
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Save PDF Button */}
            <motion.button
              onClick={handleSavePDF}
              className="bg-gradient-to-r text-nowrap  from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold py-2 px-6 rounded-lg transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-cyan-500/25"
              whileHover={{ 
                scale: 1.05,
                boxShadow: "0 10px 25px rgba(6, 182, 212, 0.3)"
              }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1 }}
            >
              <motion.span
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: 3 }}
              >
                📄
              </motion.span>
              View Report
            </motion.button>

          

            </motion.div>
          </motion.div>
        
        <motion.div 
          className="grid grid-cols-1 lg:grid-cols-2 gap-8"
          variants={containerVariants}
        >
          {/* Water Quality Container */}
          <motion.div 
            className="bg-slate-800/30 backdrop-blur-sm border border-slate-600/50 rounded-2xl p-6 shadow-2xl"
            variants={itemVariants}
            whileHover={{ scale: 1.02 }}
          >
            <motion.div 
              className="flex items-center gap-3 mb-6"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 1.2 }}
            >
              <motion.div 
                className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center text-2xl"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
              >
                💧
              </motion.div>
              <h2 className="text-2xl font-bold text-cyan-400">
                Water Quality
              </h2>
            </motion.div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {isLoading ? (
                <div className="col-span-2 flex items-center justify-center py-8">
                  <motion.div
                    className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  ></motion.div>
                  <span className="ml-3 text-slate-300">Loading data...</span>
                </div>
              ) : (
                Object.entries(getWaterQualityData()).map(([parameter, data], index) => (
                <motion.div
                  key={parameter}
                  className={`${getStatusBg(data.status)} border rounded-xl p-4 group`}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 1.4 + index * 0.1 }}
                  whileHover="hover"
                >
                  <div className="flex items-center justify-between mb-2">
                    <motion.span 
                      className="text-2xl"
                      whileHover={{ scale: 1.2, rotate: 10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {data.icon}
                    </motion.span>
                    <motion.div 
                      className={`w-3 h-3 rounded-full ${getStatusColor(data.status).replace('text-', 'bg-')}`}
                      animate={{ 
                        scale: [1, 1.2, 1],
                        opacity: [0.5, 1, 0.5]
                      }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        delay: index * 0.2
                      }}
                    ></motion.div>
                  </div>
                  <h3 className="text-sm font-medium text-slate-300 mb-2">
                    {parameter}
                  </h3>
                  <motion.p 
                    className={`text-2xl font-bold ${getStatusColor(data.status)}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1.6 + index * 0.1, type: "spring", stiffness: 200 }}
                  >
                    {data.value}
                  </motion.p>
                </motion.div>
                ))
              )}
            </div>
          </motion.div>

          {/* Water Level Container */}
          <motion.div 
            className="bg-slate-800/30 backdrop-blur-sm border border-slate-600/50 rounded-2xl p-6 shadow-2xl"
            variants={itemVariants}
            whileHover={{ scale: 1.02 }}
          >
            <motion.div 
              className="flex items-center gap-3 mb-6"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 1.4 }}
            >
              <motion.div 
                className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center text-2xl"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
              >
                📊
              </motion.div>
              <h2 className="text-2xl font-bold text-green-400">
                Water Level
              </h2>
            </motion.div>
            <div className="grid grid-cols-1 gap-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <motion.div
                    className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-400"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  ></motion.div>
                  <span className="ml-3 text-slate-300">Loading data...</span>
                </div>
              ) : (
                Object.entries(getWaterLevelData()).map(([parameter, data], index) => (
                <motion.div
                  key={parameter}
                  className={`${getStatusBg(data.status)} border rounded-xl p-6 group`}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 1.6 + index * 0.2 }}
                  whileHover="hover"
                >
                  <div className="flex items-center justify-between mb-3">
                    <motion.span 
                      className="text-3xl"
                      whileHover={{ scale: 1.2, rotate: 10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {data.icon}
                    </motion.span>
                    <motion.div 
                      className={`w-3 h-3 rounded-full ${getStatusColor(data.status).replace('text-', 'bg-')}`}
                      animate={{ 
                        scale: [1, 1.2, 1],
                        opacity: [0.5, 1, 0.5]
                      }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        delay: index * 0.3
                      }}
                    ></motion.div>
                  </div>
                  <h3 className="text-lg font-medium text-slate-300 mb-3">
                    {parameter}
                  </h3>
                  <motion.p 
                    className={`text-3xl font-bold ${getStatusColor(data.status)}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1.8 + index * 0.2, type: "spring", stiffness: 200 }}
                  >
                    {data.value}
                  </motion.p>
                </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* PDF Modal */}
      <AnimatePresence>
        {isPdfModalOpen && (
          <motion.div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <motion.div
              className="bg-slate-900/95 backdrop-blur-sm border border-slate-600/50 rounded-2xl w-full max-w-7xl h-[90vh] flex flex-col"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-slate-600/50">
                <div className="flex items-center gap-3">
                  <motion.div 
                    className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center text-xl"
                    whileHover={{ rotate: 360 }}
                    transition={{ duration: 0.5 }}
                  >
                    📊
                  </motion.div>
                  <div>
                    <h2 className="text-2xl font-bold text-cyan-400">Water Monitoring Logs</h2>
                    <p className="text-slate-400">
                      Historical logs data - Filtered by {timeFilterOptions.find(t => t.value === timeFilter)?.label.toLowerCase()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {/* Time Filter Dropdown */}
                  <div className="relative" ref={filterDropdownRef}>
                    <motion.button
                      onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                      className="bg-slate-700/50 backdrop-blur-sm border border-slate-600 text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-600/50 transition-all duration-200 flex items-center gap-2 min-w-[180px]"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <span className="text-cyan-400">⏱️</span>
                      {timeFilterOptions.find(t => t.value === timeFilter)?.label}
                      <motion.span 
                        className="ml-auto"
                        animate={{ rotate: isFilterDropdownOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        ▼
                      </motion.span>
                    </motion.button>
                    
                    <AnimatePresence>
                      {isFilterDropdownOpen && (
                        <motion.div 
                          className="absolute top-full left-0 mt-2 w-full bg-slate-800/90 backdrop-blur-sm border border-slate-600 rounded-lg shadow-xl z-50"
                          variants={dropdownVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                        >
                          {timeFilterOptions.map((option, index) => (
                            <motion.button
                              key={option.value}
                              onClick={() => {
                                setTimeFilter(option.value);
                                setIsFilterDropdownOpen(false);
                              }}
                              className="w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-700/50 transition-colors duration-200 first:rounded-t-lg last:rounded-b-lg"
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                              whileHover={{ x: 5 }}
                            >
                              {option.label}
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <motion.button
                    onClick={generatePDF}
                    className="bg-green-600/50 hover:bg-green-500/50 text-green-200 px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span>📄</span>
                    Save to PDF
                  </motion.button>

                  <motion.button
                    onClick={openResetModal}
                    className="bg-red-600/50 hover:bg-red-500/50 text-red-200 px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span>🗑️</span>
                    Reset Data
                  </motion.button>

                  <motion.button
                    onClick={closePdfModal}
                    className="bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span>✕</span>
                    Close
                  </motion.button>
                </div>
              </div>

              {/* Modal Content - Table */}
              <div className="flex-1 overflow-hidden p-6">
                <div className="h-full overflow-auto">
                  <div className="bg-slate-800/30 rounded-xl border border-slate-600/30 overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-slate-700/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">Timestamp</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">DO (ppm)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">EC (μS/cm)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">pH</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">Salinity (ppt)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">TDS (mg/L)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">Temp (°C)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">Turbidity (NTU)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">Basin (cm)</th>
                          <th className="px-4 py-3 text-left text-slate-300 font-semibold">Tank (cm)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLogs.length === 0 ? (
                          <tr>
                            <td colSpan="10" className="px-4 py-8 text-center text-slate-400">
                              <motion.div
                                className="flex items-center justify-center gap-3"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.2 }}
                              >
                                {logsData.length === 0 ? (
                                  <>
                                    <motion.div
                                      className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-400"
                                      animate={{ rotate: 360 }}
                                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                    ></motion.div>
                                    Loading logs...
                                  </>
                                ) : (
                                  <>
                                    <span className="text-2xl">📊</span>
                                    No logs in selected time range
                                  </>
                                )}
                              </motion.div>
                            </td>
                          </tr>
                        ) : (
                          filteredLogs.map((entry, index) => (
                            <motion.tr
                              key={entry.id || index}
                              className={`border-b border-slate-600/30 hover:bg-slate-700/20 transition-colors duration-200 ${
                                index === 0 ? 'bg-cyan-500/10' : ''
                              }`}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <td className="px-4 py-3 text-slate-300">
                                {entry.timestamp ? new Date(entry.timestamp * 1000).toLocaleString() : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.do ? entry.do.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.ec ? entry.ec.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.ph ? entry.ph.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.salinity ? entry.salinity.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.tds ? entry.tds.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.temperature ? entry.temperature.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.turbidity ? entry.turbidity.toFixed(2) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.waterBasin ? entry.waterBasin.toFixed(1) : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {entry.waterTank ? entry.waterTank.toFixed(1) : 'N/A'}
                              </td>
                            </motion.tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Data Summary */}
                  <motion.div 
                    className="mt-4 bg-slate-800/30 rounded-xl border border-slate-600/30 p-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-slate-400 text-sm">Filtered Records</p>
                        <p className="text-cyan-400 text-xl font-bold">{filteredLogs.length}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-sm">Latest Update</p>
                        <p className="text-green-400 text-sm font-semibold">
                          {filteredLogs.length > 0 && filteredLogs[0].timestamp 
                            ? new Date(filteredLogs[0].timestamp * 1000).toLocaleTimeString() 
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-sm">Time Filter</p>
                        <p className="text-blue-400 text-sm font-semibold">
                          {timeFilterOptions.find(t => t.value === timeFilter)?.label || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-sm">Auto Refresh</p>
                        <p className="text-yellow-400 text-sm font-semibold">
                          {timeFilter === '1min' ? 'Every 1 min' : 
                           timeFilter === '30min' ? 'Every 30 min' : 
                           'Every 1 hour'}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Data Confirmation Modal */}
      <AnimatePresence>
        {isResetModalOpen && (
          <motion.div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <motion.div
              className="bg-slate-900/95 backdrop-blur-sm border border-red-500/50 rounded-2xl w-full max-w-md"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-red-500/30">
                <div className="flex items-center gap-3">
                  <motion.div 
                    className="w-12 h-12 bg-gradient-to-r from-red-500 to-red-600 rounded-xl flex items-center justify-center text-2xl"
                    animate={{ 
                      scale: [1, 1.1, 1],
                      rotate: [0, 5, -5, 0]
                    }}
                    transition={{ 
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  >
                    ⚠️
                  </motion.div>
                  <div>
                    <h2 className="text-2xl font-bold text-red-400">Reset All Data</h2>
                    <p className="text-slate-400">This action cannot be undone!</p>
                  </div>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                <div className="space-y-4">
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                    <p className="text-red-200 text-sm">
                      <strong>Warning:</strong> This will permanently delete all water monitoring data from the database. 
                      This action cannot be undone and will affect all users.
                    </p>
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-2">
                      Type <span className="text-red-400 font-bold">DELETE DATA</span> to confirm:
                    </label>
                    <motion.input
                      type="text"
                      value={confirmationText}
                      onChange={(e) => setConfirmationText(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-400 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                      placeholder="Type DELETE DATA here..."
                      autoFocus
                      disabled={isDeleting}
                    />
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <span className={`w-2 h-2 rounded-full ${confirmationText === 'DELETE DATA' ? 'bg-green-500' : 'bg-slate-600'}`}></span>
                    {confirmationText === 'DELETE DATA' ? 'Confirmation text matches' : 'Type exactly "DELETE DATA" to enable deletion'}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-600/30">
                <motion.button
                  onClick={closeResetModal}
                  className="bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={isDeleting}
                >
                  Cancel
                </motion.button>
                
                <motion.button
                  onClick={handleResetData}
                  disabled={confirmationText !== 'DELETE DATA' || isDeleting}
                  className={`px-6 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 font-semibold ${
                    confirmationText === 'DELETE DATA' && !isDeleting
                      ? 'bg-red-600 hover:bg-red-500 text-white'
                      : 'bg-slate-600 text-slate-400 cursor-not-allowed'
                  }`}
                  whileHover={confirmationText === 'DELETE DATA' && !isDeleting ? { scale: 1.05 } : {}}
                  whileTap={confirmationText === 'DELETE DATA' && !isDeleting ? { scale: 0.95 } : {}}
                >
                  {isDeleting ? (
                    <>
                      <motion.div
                        className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      ></motion.div>
                      Deleting...
                    </>
                  ) : (
                    <>
                      <span>🗑️</span>
                      Delete All Data
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </motion.div>
    </>
  );
};

export default WaterMonitoring;
