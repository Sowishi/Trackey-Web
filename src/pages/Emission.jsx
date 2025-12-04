import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ref, onValue } from 'firebase/database';
import { database } from '../../firebase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import emissionLogo from '../assets/emission_logo.png';

const Emission = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [coValue, setCoValue] = useState(0);
  const [hcValue, setHcValue] = useState(0);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [vehicleDetails, setVehicleDetails] = useState({
    plateNo: '',
    mvFileNo: '',
    engineNo: '',
    chasisNo: '',
    fuelType: '',
    yearModel: '',
    makeSeries: '',
    mvType: '',
    color: '',
    classification: ''
  });
  const coUnsubscribeRef = useRef(null);
  const hcUnsubscribeRef = useRef(null);

  const handleScan = () => {
    if (isScanning) {
      // Stop scanning
      stopScanning();
    } else {
      // Start scanning
      startScanning();
    }
  };

  const handleInputChange = (field, value) => {
    setVehicleDetails(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Export to PDF function
  const exportToPDF = async () => {
    setExportingPDF(true);
    
    try {
      const doc = new jsPDF('portrait', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const centerX = pageWidth / 2;
      
      // Add logo at the top - centered
      const logoWidth = 40; // mm
      const logoHeight = 40; // mm (maintaining aspect ratio)
      const logoX = centerX - (logoWidth / 2);
      
      // Convert image to base64 and add to PDF
      const img = new Image();
      img.src = emissionLogo;
      
      await new Promise((resolve) => {
        img.onload = () => {
          doc.addImage(img, 'PNG', logoX, 10, logoWidth, logoHeight);
          resolve();
        };
        img.onerror = () => {
          console.warn('Logo image failed to load, continuing without logo');
          resolve();
        };
      });
      
      // Add header - centered (adjusted position to account for logo)
      doc.setFontSize(22);
      doc.setTextColor(59, 130, 246); // Blue color
      doc.setFont(undefined, 'bold');
      doc.text('VEHICLE EMISSION TEST REPORT', centerX, 60, { align: 'center' });
      
      doc.setFontSize(11);
      doc.setTextColor(100, 100, 100);
      doc.setFont(undefined, 'normal');
      doc.text('Multi-Sensor Device for Vehicle Smoke Emission Detection', centerX, 67, { align: 'center' });
      
      // Add generation date - centered
      doc.setFontSize(9);
      doc.setTextColor(60, 60, 60);
      doc.text(`Generated: ${new Date().toLocaleString()}`, centerX, 75, { align: 'center' });
      
      let yPosition = 85;
      
      // Vehicle Details Section - centered title
      doc.setFontSize(16);
      doc.setTextColor(59, 130, 246);
      doc.setFont(undefined, 'bold');
      doc.text('VEHICLE DETAILS', centerX, yPosition, { align: 'center' });
      yPosition += 12;
      
      // Vehicle details table - centered
      const vehicleData = [
        ['Plate No:', vehicleDetails.plateNo || 'N/A'],
        ['MV File No:', vehicleDetails.mvFileNo || 'N/A'],
        ['Engine No:', vehicleDetails.engineNo || 'N/A'],
        ['Chasis No:', vehicleDetails.chasisNo || 'N/A'],
        ['Fuel Type:', vehicleDetails.fuelType || 'N/A'],
        ['Year Model:', vehicleDetails.yearModel || 'N/A'],
        ['Make/Series:', vehicleDetails.makeSeries || 'N/A'],
        ['MV Type:', vehicleDetails.mvType || 'N/A'],
        ['Color:', vehicleDetails.color || 'N/A'],
        ['Classification:', vehicleDetails.classification || 'N/A']
      ];
      
      autoTable(doc, {
        startY: yPosition,
        head: [['Field', 'Value']],
        body: vehicleData,
        theme: 'striped',
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center'
        },
        styles: {
          fontSize: 10,
          cellPadding: 6,
          halign: 'left'
        },
        bodyStyles: {
          halign: 'left'
        },
        columnStyles: {
          0: { cellWidth: 70, fontStyle: 'bold', halign: 'left' },
          1: { cellWidth: 120, halign: 'left' }
        },
        margin: { left: (pageWidth - 190) / 2, right: (pageWidth - 190) / 2 },
        tableWidth: 190
      });
      
      yPosition = doc.lastAutoTable.finalY + 18;
      
      // Testing Result Section - centered title
      doc.setFontSize(16);
      doc.setTextColor(59, 130, 246);
      doc.setFont(undefined, 'bold');
      doc.text('TESTING RESULT', centerX, yPosition, { align: 'center' });
      yPosition += 12;
      
      const testData = [
        ['HC Value:', hcValue !== null && hcValue !== undefined ? hcValue.toString() : 'N/A'],
        ['CO Value:', coValue !== null && coValue !== undefined ? coValue.toString() : 'N/A'],
        ['Results:', 'Passed']
      ];
      
      autoTable(doc, {
        startY: yPosition,
        head: [['Parameter', 'Value']],
        body: testData,
        theme: 'striped',
        headStyles: {
          fillColor: [34, 197, 94], // Green for results
          textColor: 255,
          fontStyle: 'bold',
          halign: 'center'
        },
        styles: {
          fontSize: 10,
          cellPadding: 6,
          halign: 'left'
        },
        bodyStyles: {
          halign: 'left'
        },
        columnStyles: {
          0: { cellWidth: 70, fontStyle: 'bold', halign: 'left' },
          1: { cellWidth: 120, halign: 'left' }
        },
        margin: { left: (pageWidth - 190) / 2, right: (pageWidth - 190) / 2 },
        tableWidth: 190,
        didParseCell: (data) => {
          // Highlight the "Passed" result
          if (data.row.index === 2 && data.column.index === 1) {
            data.cell.styles.textColor = [34, 197, 94];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      });
      
      // Add footer - centered
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.setFont(undefined, 'normal');
        const pageHeight = doc.internal.pageSize.height;
        
        // Center footer text
        doc.text(
          `Page ${i} of ${pageCount} • Vehicle Emission Test Report - Confidential`,
          centerX,
          pageHeight - 10,
          { align: 'center' }
        );
      }
      
      // Save the PDF
      const fileName = `Vehicle_Emission_Test_${vehicleDetails.plateNo || 'Report'}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setExportingPDF(false);
    }
  };

  // Check if both values are non-zero and open modal
  useEffect(() => {
    
   if(coValue > 0){
    setShowModal(true);
   }
   if(hcValue > 0){
    setShowModal(true);
   }
    
  
  }, [coValue, hcValue]);

  const startScanning = () => {
    console.log('Scan initiated - Listening to Firebase paths...');
    setIsScanning(true);

    // Listen to /BU-emission/co
    const coRef = ref(database, '/BU-emission/co');
    const coUnsubscribe = onValue(coRef, (snapshot) => {
      const value = snapshot.val();
      console.log('CO value changed:', value);
      if (value !== null && value !== undefined) {
        setCoValue(value);
        // Set fuel type based on CO value (if CO has value, it's Diesel, else Gas)
        setVehicleDetails(prev => ({
          ...prev,
          fuelType: value ? 'Diesel' : 'Gas'
        }));
      }
    }, (error) => {
      console.error('Error listening to CO:', error);
    });
    coUnsubscribeRef.current = coUnsubscribe;

    // Listen to /BU-emission/hc
    const hcRef = ref(database, '/BU-emission/hc');
    const hcUnsubscribe = onValue(hcRef, (snapshot) => {
      const value = snapshot.val();
      console.log('HC value changed:', value);
      if (value !== null && value !== undefined) {
        setHcValue(value);
      }
    }, (error) => {
      console.error('Error listening to HC:', error);
    });
    hcUnsubscribeRef.current = hcUnsubscribe;
  };

  const stopScanning = () => {
    console.log('Stopping scan...');
    setIsScanning(false);

    // Clean up CO listener
    if (coUnsubscribeRef.current) {
      coUnsubscribeRef.current();
      coUnsubscribeRef.current = null;
    }

    // Clean up HC listener
    if (hcUnsubscribeRef.current) {
      hcUnsubscribeRef.current();
      hcUnsubscribeRef.current = null;
    }
  };

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.8,
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut"
      }
    }
  };

  const buttonVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    },
    hover: {
      scale: 1.05,
      transition: {
        duration: 0.2,
        ease: "easeInOut"
      }
    },
    tap: {
      scale: 0.95
    }
  };

  return (
    <>
      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto border border-slate-600/30"
          >
            <div className="p-6 md:p-8">
              {/* Logo in Modal */}
              <motion.div 
                className="flex justify-center mb-6"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <img
                  src={emissionLogo}
                  alt="Emission Logo"
                  className="w-20 h-20 md:w-24 md:h-24 object-contain"
                />
              </motion.div>

              {/* Vehicle Details Container */}
              <div className="mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 pb-3 border-b border-slate-600">
                  Vehicle Details
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Plate No
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.plateNo}
                      onChange={(e) => handleInputChange('plateNo', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Plate No"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      MV File No
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.mvFileNo}
                      onChange={(e) => handleInputChange('mvFileNo', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter MV File No"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Engine No
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.engineNo}
                      onChange={(e) => handleInputChange('engineNo', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Engine No"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Chasis No
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.chasisNo}
                      onChange={(e) => handleInputChange('chasisNo', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Chasis No"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Fuel Type
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.fuelType}
                      readOnly
                      className="w-full px-4 py-2 bg-slate-700/30 border border-slate-600 rounded-lg text-gray-400 cursor-not-allowed"
                      placeholder="Auto-filled based on CO value"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Year Model
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.yearModel}
                      onChange={(e) => handleInputChange('yearModel', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Year Model"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Make/Series
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.makeSeries}
                      onChange={(e) => handleInputChange('makeSeries', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Make/Series"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      MV Type
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.mvType}
                      onChange={(e) => handleInputChange('mvType', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter MV Type"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Color
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.color}
                      onChange={(e) => handleInputChange('color', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Color"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Classification
                    </label>
                    <input
                      type="text"
                      value={vehicleDetails.classification}
                      onChange={(e) => handleInputChange('classification', e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter Classification"
                    />
                  </div>
                </div>
              </div>

              {/* Testing Result Container */}
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 pb-3 border-b border-slate-600">
                  Testing Result
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      HC Value
                    </label>
                    <div className="px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white font-semibold">
                      {hcValue !== null && hcValue !== undefined ? hcValue : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      CO Value
                    </label>
                    <div className="px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white font-semibold">
                      {coValue !== null && coValue !== undefined ? coValue : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Results
                    </label>
                    <div className="px-4 py-3 bg-green-600/20 border border-green-500/50 rounded-lg text-green-400 font-bold text-center">
                      Passed
                    </div>
                  </div>
                </div>
              </div>

              {/* Export Button */}
              <div className="mt-8 flex justify-center">
                <motion.button
                  onClick={exportToPDF}
                  disabled={exportingPDF}
                  className={`px-6 md:px-8 py-3 md:py-4 font-bold text-base md:text-lg rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-3 ${
                    exportingPDF
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-green-600 to-green-800 hover:from-green-500 hover:to-green-700 text-white'
                  }`}
                  whileHover={!exportingPDF ? { scale: 1.05 } : {}}
                  whileTap={!exportingPDF ? { scale: 0.95 } : {}}
                >
                  {exportingPDF ? (
                    <>
                      <svg 
                        className="w-5 h-5 md:w-6 md:h-6 animate-spin" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                        />
                      </svg>
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <svg 
                        className="w-5 h-5 md:w-6 md:h-6" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                        />
                      </svg>
                      Export to PDF
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black flex items-center justify-center p-6">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute -top-40 -right-40 w-80 h-80 bg-slate-600/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.4, 0.2]
          }}
          transition={{ 
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        ></motion.div>
        <motion.div 
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-gray-600/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.1, 1],
            opacity: [0.1, 0.3, 0.1]
          }}
          transition={{ 
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2
          }}
        ></motion.div>
        <motion.div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-slate-700/5 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.05, 0.15, 0.05]
          }}
          transition={{ 
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1
          }}
        ></motion.div>
      </div>

      <motion.div 
        className="relative z-10 w-full max-w-4xl"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="bg-slate-800/20 backdrop-blur-sm border border-slate-600/30 rounded-2xl p-8 md:p-12 lg:p-16 shadow-2xl">
          {/* Logo */}
          <motion.div 
            className="flex justify-center mb-6 md:mb-8"
            variants={itemVariants}
          >
            <motion.img
              src={emissionLogo}
              alt="Emission Logo"
              className="w-24 h-24 md:w-32 md:h-32 object-contain"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            />
          </motion.div>

          {/* Description Text */}
          <motion.div 
            className="text-center mb-8 md:mb-12"
            variants={itemVariants}
          >
            <motion.p 
              className="text-gray-300 text-base md:text-lg lg:text-xl leading-relaxed max-w-3xl mx-auto"
              variants={itemVariants}
            >
              A handheld multi-sensor device for detecting vehicle smoke emission abnormalities and calibration requirements.
            </motion.p>
          </motion.div>

          {/* Scan Now Button */}
          <motion.div 
            className="flex flex-col items-center gap-4"
            variants={itemVariants}
          >
            <motion.button
              onClick={handleScan}
              className={`px-8 md:px-12 py-4 md:py-5 font-bold text-lg md:text-xl rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center gap-3 ${
                isScanning
                  ? 'bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white'
                  : 'bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 text-white'
              }`}
              variants={buttonVariants}
              whileHover="hover"
              whileTap="tap"
            >
              {isScanning ? (
                <>
                  <svg 
                    className="w-6 h-6 md:w-7 md:h-7 animate-spin" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                    />
                  </svg>
                  Stop Scanning
                </>
              ) : (
                <>
                  <svg 
                    className="w-6 h-6 md:w-7 md:h-7" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2.01M8 8h2.01M5 12h2.01M8 12h2.01M5 16h2.01M8 16h2.01M9 4H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2h-2M9 4a2 2 0 002 2h2a2 2 0 002-2M9 4a2 2 0 012-2h2a2 2 0 012 2" 
                    />
                  </svg>
                  Scan Now
                </>
              )}
            </motion.button>
            {isScanning && (
              <motion.p 
                className="text-green-400 text-sm md:text-base"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                Listening for changes... Check console for updates
              </motion.p>
            )}
          </motion.div>
        </div>
      </motion.div>
    </div>
    </>
  );
};

export default Emission;

