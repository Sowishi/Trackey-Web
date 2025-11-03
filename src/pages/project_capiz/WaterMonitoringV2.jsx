import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { onValue, ref } from 'firebase/database';
import { database } from '../../../firebase';
import logo from '../../assets/basud_logo.png';

const WaterMonitoringV2 = () => {
  const [latestData, setLatestData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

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

  const waterQualityData = getWaterQualityData();
  const waterLevelData = getWaterLevelData();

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
            className="flex flex-col sm:flex-row gap-4 items-end"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.8 }}
          >
            {/* Timeframe Dropdown */}
            <motion.button
              className="bg-slate-800/50 backdrop-blur-sm border border-slate-600 text-slate-200 px-4 py-2 rounded-lg flex items-center gap-2 min-w-[160px] cursor-default"
              whileHover={{ scale: 1.02 }}
            >
              <span className="text-cyan-400">⏱️</span>
              Real-time
            </motion.button>

            {/* Save PDF Button */}
            <motion.button
              className="bg-gradient-to-r text-nowrap from-cyan-600 to-blue-600 text-white font-semibold py-2 px-6 rounded-lg flex items-center gap-2 shadow-lg cursor-default"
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

        {/* Info Banner */}
        <motion.div 
          className="mt-8 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-2xl p-6 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2 }}
        >
          <h3 className="text-2xl font-bold text-green-300 mb-2">📡 Real-time Data Monitoring</h3>
          <p className="text-slate-300">
            This page displays real-time water monitoring data fetched from Firebase. 
            Data updates automatically as new values are received from the sensors.
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default WaterMonitoringV2;

