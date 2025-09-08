import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import logo from '../../assets/basud_logo.png';

const WaterMonitoring = () => {
  const [selectedTimeframe, setSelectedTimeframe] = useState('realtime');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Hardcoded values for Water Quality
  const waterQualityData = {
    'Dissolve Oxygen': { value: '8.5 mg/L', status: 'good', icon: '💧' },
    'Electrical Conductivity': { value: '450 μS/cm', status: 'good', icon: '⚡' },
    'Potential of Hydrogen': { value: '7.2 pH', status: 'excellent', icon: '🧪' },
    'Salinity': { value: '0.3 ppt', status: 'good', icon: '🧂' },
    'Total Dissolve Solids': { value: '320 mg/L', status: 'good', icon: '🔬' },
    'Temperature': { value: '22.5°C', status: 'good', icon: '🌡️' },
    'Turbidity': { value: '1.2 NTU', status: 'excellent', icon: '💨' }
  };

  // Hardcoded values for Water Level
  const waterLevelData = {
    'Water Container': { value: 'Tank A', status: 'active', icon: '🏺' },
    'Water Level': { value: '75%', status: 'good', icon: '📊' }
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
    // Placeholder for PDF generation functionality
    alert('PDF generation feature will be implemented here!');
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
              Real-time water quality & level monitoring system
            </motion.p>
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
              className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold py-2 px-6 rounded-lg transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-cyan-500/25"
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
              Save PDF
            </motion.button>

            {/* Back to Projects Button */}
            <Link
              to="/"
              className="bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 font-semibold py-2 px-4 rounded-lg transition-all duration-200 flex items-center gap-2"
            >
              <motion.span
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 1.2 }}
                className="flex items-center gap-2"
              >
                <span>←</span>
                Back to Projects
              </motion.span>
            </Link>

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
              {Object.entries(waterQualityData).map(([parameter, data], index) => (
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
              ))}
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
              {Object.entries(waterLevelData).map(([parameter, data], index) => (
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
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default WaterMonitoring;
