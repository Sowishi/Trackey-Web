import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ref, onValue } from 'firebase/database';
import { database } from '../../firebase';

const Emission = () => {
  const [isScanning, setIsScanning] = useState(false);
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

  const startScanning = () => {
    console.log('Scan initiated - Listening to Firebase paths...');
    setIsScanning(true);

    // Listen to /BU-emission/co
    const coRef = ref(database, '/BU-emission/co');
    const coUnsubscribe = onValue(coRef, (snapshot) => {
      const value = snapshot.val();
      console.log('CO value changed:', value);
    }, (error) => {
      console.error('Error listening to CO:', error);
    });
    coUnsubscribeRef.current = coUnsubscribe;

    // Listen to /BU-emission/hc
    const hcRef = ref(database, '/BU-emission/hc');
    const hcUnsubscribe = onValue(hcRef, (snapshot) => {
      const value = snapshot.val();
      console.log('HC value changed:', value);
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
  );
};

export default Emission;

