import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { onValue, ref, set } from 'firebase/database';
import { database } from '../../../firebase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logo from '../../assets/basud_logo.png';

const WaterMonitoringV2 = () => {
  const [latestData, setLatestData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [logsData, setLogsData] = useState([]);
  const [selectedGrowthStage, setSelectedGrowthStage] = useState('egg');
  const [isGrowthStageDropdownOpen, setIsGrowthStageDropdownOpen] = useState(false);
  const growthStageDropdownRef = useRef(null);
  const [inputPumpState, setInputPumpState] = useState(false);
  const [outputPumpState, setOutputPumpState] = useState(false);
  const [logsTimeFilter, setLogsTimeFilter] = useState('all');
  const [showPumpModal, setShowPumpModal] = useState(false);
  const [pumpModalStatus, setPumpModalStatus] = useState('loading'); // 'loading' or 'success'
  const [activePumpName, setActivePumpName] = useState('');

  // Growth stages data
  const growthStages = [
    {
      id: 'egg',
      label: 'Egg',
      duration: '0',
      params: {
        temperature: { from: 28, to: 28 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'd-shape',
      label: 'D-Shape',
      duration: '18h 45 mins',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'early-umbo',
      label: 'Early Umbo',
      duration: 'Day 3',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'umbo',
      label: 'Umbo',
      duration: 'Day 4',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'pediveliger',
      label: 'Pediveliger',
      duration: 'Day 7',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'plantigrade',
      label: 'Plantigrade',
      duration: 'Day 8',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'spat',
      label: 'Spat',
      duration: 'Day 10',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 34.6, to: 35.2 },
        ph: { from: 6.5, to: 8.0 }
      }
    },
    {
      id: 'juvenile',
      label: 'Juvenile Stage',
      duration: 'Day 135',
      params: {
        temperature: { from: 28, to: 30 },
        salinity: { from: 30, to: 35 },
        ph: { from: 6.5, to: 8.0 }
      }
    }
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (growthStageDropdownRef.current && !growthStageDropdownRef.current.contains(event.target)) {
        setIsGrowthStageDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch data from Firebase
  useEffect(() => {
    const dataRef = ref(database, '/BNHS-Capiz/data');
    const unsubscribe = onValue(dataRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Fetched data from Firebase:', data);
      
      if (data) {
        setLatestData(data);
        setIsLoading(false);
      } else {
        console.log('No data available');
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to input pump state from Firebase
  useEffect(() => {
    const inputPumpRef = ref(database, '/BNHS-Capiz/relays/input');
    const unsubscribe = onValue(inputPumpRef, (snapshot) => {
      const state = snapshot.val();
      console.log('Input pump state from Firebase:', state);
      setInputPumpState(state === true);
    });

    return () => unsubscribe();
  }, []);

  // Listen to output pump state from Firebase
  useEffect(() => {
    const outputPumpRef = ref(database, '/BNHS-Capiz/relays/output');
    const unsubscribe = onValue(outputPumpRef, (snapshot) => {
      const state = snapshot.val();
      console.log('Output pump state from Firebase:', state);
      setOutputPumpState(state === true);
    });

    return () => unsubscribe();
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
    if (level === undefined || level === null || level < 0) return 'danger';
    if (level >= 80) return 'excellent';
    if (level >= 60) return 'good';
    if (level >= 40) return 'warning';
    return 'danger';
  };

  // Process latest data to create water quality data
  const getWaterQualityData = () => {
    if (!latestData) return {};
    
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
    
    const basinVal = latestData.waterBasin?.val;
    const tankVal = latestData.waterTank?.val;
    
    return {
      'Water Basin': { 
        value: basinVal !== undefined && basinVal !== null && basinVal >= 0 
          ? `${basinVal.toFixed(1)} ${latestData.waterBasin?.unit || 'cm'}` 
          : 'N/A', 
        status: getWaterLevelStatus(basinVal), 
        icon: '🏺' 
      },
      'Water Tank': { 
        value: tankVal !== undefined && tankVal !== null && tankVal >= 0 
          ? `${tankVal.toFixed(1)} ${latestData.waterTank?.unit || 'cm'}` 
          : 'N/A', 
        status: getWaterLevelStatus(tankVal), 
        icon: '📊' 
      }
    };
  };

  const waterQualityData = getWaterQualityData();
  const waterLevelData = getWaterLevelData();

  // Helper function to safely format numbers
  const formatNumber = (value, decimals = 2) => {
    if (value === null || value === undefined) return 'N/A';
    const numValue = typeof value === 'number' ? value : parseFloat(value);
    if (isNaN(numValue)) return 'N/A';
    return numValue.toFixed(decimals);
  };

  // Filter logs by time range
  const getFilteredLogs = () => {
    if (logsTimeFilter === 'all') {
      return logsData;
    }

    const now = Date.now() / 1000; // Convert to seconds (Firebase timestamp format)
    let timeThreshold;

    switch (logsTimeFilter) {
      case '1hour':
        timeThreshold = now - (60 * 60); // 1 hour ago
        break;
      case '24hours':
        timeThreshold = now - (24 * 60 * 60); // 24 hours ago
        break;
      case '7days':
        timeThreshold = now - (7 * 24 * 60 * 60); // 7 days ago
        break;
      case '30days':
        timeThreshold = now - (30 * 24 * 60 * 60); // 30 days ago
        break;
      default:
        return logsData;
    }

    return logsData.filter(entry => entry.timestamp >= timeThreshold);
  };

  // Handle opening logs modal and fetch logs data
  const handleViewReport = () => {
    setIsLogsModalOpen(true);
    
    // Fetch logs data from Firebase
    const logsRef = ref(database, '/BNHS-Capiz/logs');
    const unsubscribe = onValue(logsRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Logs data from Firebase:', data);
      
      if (data) {
        // Convert object to array and sort by timestamp (newest first)
        const logsArray = Object.entries(data).map(([key, value]) => ({
          id: key,
          ...value
        })).sort((a, b) => {
          // Handle timestamp comparison (ensure both are numbers)
          const timestampA = typeof a.timestamp === 'number' ? a.timestamp : 0;
          const timestampB = typeof b.timestamp === 'number' ? b.timestamp : 0;
          return timestampB - timestampA;
        });
        
        console.log('Processed logs array:', logsArray);
        setLogsData(logsArray);
      } else {
        console.log('No logs data available');
        setLogsData([]);
      }
    }, (error) => {
      console.error('Error fetching logs from Firebase:', error);
      setLogsData([]);
    });
    
    // Store unsubscribe function for cleanup (optional, as modal controls this)
    // Return cleanup function if needed
    return () => {
      // Cleanup will be handled when component unmounts or modal closes
    };
  };

  const closeLogsModal = () => {
    setIsLogsModalOpen(false);
  };

  // Handle growth stage selection
  const handleGrowthStageSelect = async (stageId) => {
    const selectedStage = growthStages.find(stage => stage.id === stageId);
    setSelectedGrowthStage(stageId);
    setIsGrowthStageDropdownOpen(false);
    
    // Console log the selected stage data
    console.log('Selected Growth Stage:', selectedStage.label);
    console.log('Duration:', selectedStage.duration);
    console.log('Parameters:', selectedStage.params);
    console.log('Temperature Range:', `${selectedStage.params.temperature.from}°C - ${selectedStage.params.temperature.to}°C`);
    console.log('Salinity Range:', `${selectedStage.params.salinity.from} - ${selectedStage.params.salinity.to} ppt`);
    console.log('pH Range:', `${selectedStage.params.ph.from} - ${selectedStage.params.ph.to}`);
    
    // Write to Firebase at /BNHS-Capiz/param (only parameters)
    try {
      const paramRef = ref(database, '/BNHS-Capiz/param');
      await set(paramRef, selectedStage.params);
      console.log('✅ Successfully written to Firebase at /BNHS-Capiz/param');
      console.log('Data written:', selectedStage.params);
    } catch (error) {
      console.error('❌ Error writing to Firebase:', error);
    }
  };

  // Handle input pump toggle
  const handleInputPump = async () => {
    try {
      const inputPumpRef = ref(database, '/BNHS-Capiz/relays/input');
      const newState = !inputPumpState;
      
      // Show modal for both ON and OFF
      setActivePumpName('Input Pump');
      setPumpModalStatus('loading');
      setShowPumpModal(true);
      
      // Store the new state for the modal
      window.tempPumpState = newState;
      
      // Wait 2 seconds before showing success
      setTimeout(() => {
        setPumpModalStatus('success');
        // Auto close after 1.5 more seconds
        setTimeout(() => {
          setShowPumpModal(false);
        }, 1500);
      }, 2000);
      
      await set(inputPumpRef, newState);
      console.log(`✅ Input pump ${newState ? 'ON' : 'OFF'} at /BNHS-Capiz/relays/input`);
    } catch (error) {
      console.error('❌ Error toggling input pump:', error);
      setShowPumpModal(false);
    }
  };

  // Handle output pump toggle
  const handleOutputPump = async () => {
    try {
      const outputPumpRef = ref(database, '/BNHS-Capiz/relays/output');
      const newState = !outputPumpState;
      
      // Show modal for both ON and OFF
      setActivePumpName('Output Pump');
      setPumpModalStatus('loading');
      setShowPumpModal(true);
      
      // Store the new state for the modal
      window.tempPumpState = newState;
      
      // Wait 2 seconds before showing success
      setTimeout(() => {
        setPumpModalStatus('success');
        // Auto close after 1.5 more seconds
        setTimeout(() => {
          setShowPumpModal(false);
        }, 1500);
      }, 2000);
      
      await set(outputPumpRef, newState);
      console.log(`✅ Output pump ${newState ? 'ON' : 'OFF'} at /BNHS-Capiz/relays/output`);
    } catch (error) {
      console.error('❌ Error toggling output pump:', error);
      setShowPumpModal(false);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF('landscape', 'mm', 'a4');
    const filteredLogs = getFilteredLogs();
    
    // Add header
    doc.setFontSize(20);
    doc.setTextColor(6, 182, 212); // Cyan color
    doc.text('BASUD NATIONAL HIGH SCHOOL', 20, 20);
    
    doc.setFontSize(14);
    doc.setTextColor(100, 100, 100);
    doc.text('Water Quality & Level Monitoring System - Logs Report', 20, 30);
    
    // Add generation info
    doc.setFontSize(12);
    doc.setTextColor(50, 50, 50);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 40);
    doc.text(`Records in Report: ${filteredLogs.length}`, 20, 47);
    const filterText = logsTimeFilter === 'all' ? 'All Time' :
                       logsTimeFilter === '1hour' ? 'Last Hour' :
                       logsTimeFilter === '24hours' ? 'Last 24 Hours' :
                       logsTimeFilter === '7days' ? 'Last 7 Days' : 'Last 30 Days';
    doc.text(`Time Filter: ${filterText}`, 20, 54);
    
    // Prepare table data from filtered logs
    const tableData = filteredLogs.map(entry => [
      entry.timestamp ? new Date(entry.timestamp * 1000).toLocaleString() : 'N/A',
      formatNumber(entry.do, 2),
      formatNumber(entry.ec, 2),
      formatNumber(entry.ph, 2),
      formatNumber(entry.salinity, 2),
      formatNumber(entry.tds, 2),
      formatNumber(entry.temperature, 2),
      formatNumber(entry.turbidity, 2),
      formatNumber(entry.waterBasin, 1),
      formatNumber(entry.waterTank, 1)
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
      startY: 67,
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
        8: { cellWidth: 20 }, // Basin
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
      doc.text('Generated by Water Monitoring System V2', doc.internal.pageSize.width - 85, doc.internal.pageSize.height - 10);
    }

    // Download the PDF
    const fileName = `water_monitoring_logs_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
  };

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

  return (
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
            <motion.div 
              className="mt-2 inline-block px-4 py-2 bg-purple-500/20 border border-purple-500/40 rounded-lg"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 1 }}
            >
              <span className="text-purple-300 font-semibold text-sm">📱 Version 2.0 - Real-time Data</span>
            </motion.div>
          </div>
          
          <motion.div 
            className="flex flex-col items-center justify-between"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.8 }}
          >
            <div className="div flex justify-center items-center gap-5">
              {/* Growth Stage Dropdown */}
            <div className="relative" ref={growthStageDropdownRef}>
              <motion.button
                onClick={() => setIsGrowthStageDropdownOpen(!isGrowthStageDropdownOpen)}
                className="bg-slate-800/50 backdrop-blur-sm border border-slate-600 text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-700/50 transition-all duration-200 flex items-center gap-2 min-w-[200px]"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="text-purple-400">🐚</span>
                <div className="flex-1 text-left">
                  <div className="text-xs text-slate-400">Growth Stage</div>
                  <div className="text-sm font-semibold">
                    {growthStages.find(s => s.id === selectedGrowthStage)?.label}
                  </div>
                </div>
                <motion.span 
                  className="ml-auto"
                  animate={{ rotate: isGrowthStageDropdownOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  ▼
                </motion.span>
              </motion.button>
              
              <AnimatePresence>
                {isGrowthStageDropdownOpen && (
                  <motion.div 
                    className="absolute top-full left-0 mt-2 w-full bg-slate-800/90 backdrop-blur-sm border border-slate-600 rounded-lg shadow-xl z-50 max-h-[400px] overflow-y-auto"
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    {growthStages.map((stage, index) => (
                      <motion.button
                        key={stage.id}
                        onClick={() => handleGrowthStageSelect(stage.id)}
                        className={`w-full text-left px-4 py-3 transition-colors duration-200 first:rounded-t-lg last:rounded-b-lg border-b border-slate-600/30 last:border-b-0 ${
                          selectedGrowthStage === stage.id 
                            ? 'bg-purple-500/20 text-purple-300' 
                            : 'text-slate-200 hover:bg-slate-700/50'
                        }`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        whileHover={{ x: 5 }}
                      >
                        <div className="font-semibold">{stage.label}</div>
                        <div className="text-xs text-slate-400 mt-1">{stage.duration}</div>
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          

            {/* Save PDF Button */}
            <motion.button
              onClick={handleViewReport}
              className="bg-gradient-to-r text-nowrap from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold py-2 px-6 rounded-lg flex items-center gap-2 shadow-lg"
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
            </div>

            <div className="flex mt-5 gap-5">
                  {/* Pump Control Buttons */}
            <motion.button
              onClick={handleInputPump}
              className={`${
                inputPumpState 
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500' 
                  : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500'
              } text-white font-semibold py-2 px-6 rounded-lg flex items-center gap-2 shadow-lg transition-all duration-300`}
              whileHover={{ 
                scale: 1.05,
                boxShadow: inputPumpState 
                  ? "0 10px 25px rgba(34, 197, 94, 0.4)" 
                  : "0 10px 25px rgba(220, 38, 38, 0.4)"
              }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.1 }}
            >
              <motion.span
                animate={inputPumpState ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 0.5, repeat: inputPumpState ? Infinity : 0, repeatDelay: 1 }}
              >
                💧
              </motion.span>
              <div className="flex flex-col items-start">
                <span>Input Pump</span>
                
              </div>
            </motion.button>

            <motion.button
              onClick={handleOutputPump}
              className={`${
                outputPumpState 
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500' 
                  : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500'
              } text-white font-semibold py-2 px-6 rounded-lg flex items-center gap-2 shadow-lg transition-all duration-300`}
              whileHover={{ 
                scale: 1.05,
                boxShadow: outputPumpState 
                  ? "0 10px 25px rgba(34, 197, 94, 0.4)" 
                  : "0 10px 25px rgba(220, 38, 38, 0.4)"
              }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.2 }}
            >
              <motion.span
                animate={outputPumpState ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 0.5, repeat: outputPumpState ? Infinity : 0, repeatDelay: 1 }}
              >
                🚰
              </motion.span>
              <div className="flex flex-col items-start">
                <span>Output Pump</span>
                
              </div>
            </motion.button>
            </div>

        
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
                Object.entries(waterQualityData).map(([parameter, data], index) => (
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
                Object.entries(waterLevelData).map(([parameter, data], index) => (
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

      {/* Logs Modal */}
      <AnimatePresence>
        {isLogsModalOpen && (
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
                      Historical logs data from Firebase
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {/* Time Filter Dropdown */}
                  <select
                    value={logsTimeFilter}
                    onChange={(e) => setLogsTimeFilter(e.target.value)}
                    className="bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 px-4 py-2 rounded-lg border border-slate-500/50 transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="all">All Time</option>
                    <option value="1hour">Last Hour</option>
                    <option value="24hours">Last 24 Hours</option>
                    <option value="7days">Last 7 Days</option>
                    <option value="30days">Last 30 Days</option>
                  </select>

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
                    onClick={closeLogsModal}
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
                      <thead className="bg-slate-700/50 sticky top-0">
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
                        {getFilteredLogs().length === 0 ? (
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
                                  <div>
                                    <p className="text-lg">No logs found for the selected time range.</p>
                                    <p className="text-sm mt-2">Try selecting a different time filter.</p>
                                  </div>
                                )}
                              </motion.div>
                            </td>
                          </tr>
                        ) : (
                          getFilteredLogs().map((entry, index) => (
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
                                {formatNumber(entry.do, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.ec, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.ph, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.salinity, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.tds, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.temperature, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.turbidity, 2)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.waterBasin, 1)}
                              </td>
                              <td className="px-4 py-3 text-slate-200">
                                {formatNumber(entry.waterTank, 1)}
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
                        <p className="text-slate-400 text-sm">Showing Records</p>
                        <p className="text-cyan-400 text-xl font-bold">{getFilteredLogs().length}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-sm">Total Records</p>
                        <p className="text-purple-400 text-xl font-bold">{logsData.length}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-sm">Latest Update</p>
                        <p className="text-green-400 text-sm font-semibold">
                          {getFilteredLogs().length > 0 && getFilteredLogs()[0].timestamp 
                            ? new Date(getFilteredLogs()[0].timestamp * 1000).toLocaleTimeString() 
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-sm">Time Filter</p>
                        <p className="text-blue-400 text-sm font-semibold">
                          {logsTimeFilter === 'all' ? 'All Time' :
                           logsTimeFilter === '1hour' ? 'Last Hour' :
                           logsTimeFilter === '24hours' ? 'Last 24 Hours' :
                           logsTimeFilter === '7days' ? 'Last 7 Days' : 'Last 30 Days'}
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

      {/* Pump Activation Modal */}
      <AnimatePresence>
        {showPumpModal && (
          <motion.div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <motion.div
              className={`bg-slate-900/95 backdrop-blur-sm border rounded-2xl w-full max-w-md p-8 ${
                window.tempPumpState ? 'border-cyan-500/50' : 'border-orange-500/50'
              }`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {pumpModalStatus === 'loading' ? (
                // Loading State
                <div className="text-center">
                  <motion.div 
                    className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${
                      window.tempPumpState 
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-500' 
                        : 'bg-gradient-to-r from-orange-500 to-red-500'
                    }`}
                    animate={{ 
                      rotate: 360,
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ 
                      rotate: { duration: 1, repeat: Infinity, ease: "linear" },
                      scale: { duration: 0.5, repeat: Infinity, repeatType: "reverse" }
                    }}
                  >
                    <motion.div
                      className="text-4xl"
                      animate={{ rotate: -360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      {window.tempPumpState ? '💧' : '⏸️'}
                    </motion.div>
                  </motion.div>
                  
                  <h2 className={`text-2xl font-bold mb-3 ${
                    window.tempPumpState ? 'text-cyan-400' : 'text-orange-400'
                  }`}>
                    {window.tempPumpState ? 'Activating' : 'Deactivating'} {activePumpName}
                  </h2>
                  <p className="text-slate-300 text-lg">
                    Please wait...
                  </p>
                  
                  <motion.div 
                    className="mt-6 flex justify-center gap-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    <motion.div
                      className={`w-3 h-3 rounded-full ${
                        window.tempPumpState ? 'bg-cyan-400' : 'bg-orange-400'
                      }`}
                      animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: 0 }}
                    />
                    <motion.div
                      className={`w-3 h-3 rounded-full ${
                        window.tempPumpState ? 'bg-cyan-400' : 'bg-orange-400'
                      }`}
                      animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }}
                    />
                    <motion.div
                      className={`w-3 h-3 rounded-full ${
                        window.tempPumpState ? 'bg-cyan-400' : 'bg-orange-400'
                      }`}
                      animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
                    />
                  </motion.div>
                </div>
              ) : (
                // Success State
                <div className="text-center">
                  <motion.div 
                    className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${
                      window.tempPumpState 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                        : 'bg-gradient-to-r from-gray-500 to-slate-500'
                    }`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 10 }}
                  >
                    <motion.div
                      className="text-4xl"
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                    >
                      {window.tempPumpState ? '✓' : '⏹️'}
                    </motion.div>
                  </motion.div>
                  
                  <motion.h2 
                    className={`text-2xl font-bold mb-3 ${
                      window.tempPumpState ? 'text-green-400' : 'text-gray-400'
                    }`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    Pump {window.tempPumpState ? 'Activated' : 'Deactivated'}!
                  </motion.h2>
                  <motion.p 
                    className="text-slate-300 text-lg"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    {activePumpName} is now {window.tempPumpState ? 'running' : 'stopped'}.
                  </motion.p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default WaterMonitoringV2;

