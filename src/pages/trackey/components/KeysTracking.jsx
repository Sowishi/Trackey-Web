import { useState, useEffect } from 'react'
import { ref, onValue, off } from 'firebase/database'
import { database } from '../../../../firebase'
import MapComponent from './MapComponent'

const KeysTracking = () => {
  const [selectedKey, setSelectedKey] = useState(null)
  const [showMiniBrowser, setShowMiniBrowser] = useState(false)
  const [mapError, setMapError] = useState(false)
  const [mapLoading, setMapLoading] = useState(true)
  const [keysData, setKeysData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deviceLocation, setDeviceLocation] = useState(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState(null)
  const [refreshInterval, setRefreshInterval] = useState(null)
  const [countdown, setCountdown] = useState(0)
  const [countdownInterval, setCountdownInterval] = useState(null)

  // Firebase Realtime Database reference
  const keysRef = ref(database, 'CNSHS-TRACKEY/keys')

  // Listen to real-time changes in Firebase
  useEffect(() => {
    setLoading(true)
    setError(null)

    const unsubscribe = onValue(
      keysRef,
      (snapshot) => {
        try {
          const data = snapshot.val()
          if (data) {
            setKeysData(data)
            setError(null)
          } else {
            // If no data, set fallback data
            setKeysData({
              slot1: 223,
              slot2: 4234,
              slot3: 1567,
              slot4: 890,
              slot5: 2341,
              slot6: 678,
              slot7: 3456,
              slot8: 1234,
              slot9: 5678,
              slot10: 9012,
              slot11: 3456,
              slot12: 7890
            })
          }
        } catch (err) {
          console.error('Error processing Firebase data:', err)
          setError('Error processing data from Firebase')
        } finally {
          setLoading(false)
        }
      },
      (error) => {
        console.error('Firebase error:', error)
        setError('Failed to connect to Firebase database')
        setLoading(false)
        // Set fallback data on error
        setKeysData({
          slot1: 223,
          slot2: 4234,
          slot3: 1567,
          slot4: 890,
          slot5: 2341,
          slot6: 678,
          slot7: 3456,
          slot8: 1234,
          slot9: 5678,
          slot10: 9012,
          slot11: 3456,
          slot12: 7890
        })
      }
    )

    // Cleanup listener on component unmount
    return () => {
      off(keysRef, 'value', unsubscribe)
    }
  }, [])

  // Function to start countdown timer
  const startCountdown = () => {
    setCountdown(5);
    const countdownTimer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownTimer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setCountdownInterval(countdownTimer);
  };

  // Function to stop countdown timer
  const stopCountdown = () => {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      setCountdownInterval(null);
    }
    setCountdown(0);
  };

  // Function to fetch device location
  const fetchDeviceLocation = async (deviceId, showLoading = true) => {
    if (!deviceId || deviceId === 0 || deviceId === null) {
      return null;
    }

    if (showLoading) {
      setLocationLoading(true);
    }
    setLocationError(null);

    try {
      const response = await fetch(
        `https://web-production-c3c9d.up.railway.app/get-device-location?id=${deviceId}&password=123456`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.location) {
        const locationData = {
          latitude: parseFloat(data.location.latitude),
          longitude: parseFloat(data.location.longitude),
          deviceName: data.location.device_name,
          battery: data.location.battery,
          speed: data.location.speed,
          status: data.location.status,
          positionTime: data.location.position_time
        };
        setDeviceLocation(locationData);
        return locationData;
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err) {
      console.error('Error fetching device location:', err);
      setLocationError(err.message);
      return null;
    } finally {
      if (showLoading) {
        setLocationLoading(false);
      }
    }
  }

  const handleViewLocation = async (keyNumber) => {
    const slotKey = `slot${keyNumber}`;
    const deviceId = keysData[slotKey];
    
    if (!deviceId || deviceId === 0 || deviceId === null) {
      return; // Don't proceed if no valid device ID
    }

    setSelectedKey(keyNumber);
    setDeviceLocation(null);

    // Clear any existing intervals
    if (refreshInterval) {
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }
    stopCountdown();

    // Fetch initial location
    const locationData = await fetchDeviceLocation(deviceId, true);

    // Only show loading if there's no location data
    if (!locationData || !locationData.latitude || !locationData.longitude) {
      setLocationLoading(true);
    }

    // Start countdown timer
    startCountdown();

    // Set up auto-refresh every 5 seconds
    const interval = setInterval(async () => {
      const newLocationData = await fetchDeviceLocation(deviceId, false);
      
      // Only show loading if there's no location data
      if (!newLocationData || !newLocationData.latitude || !newLocationData.longitude) {
        setLocationLoading(true);
      } else {
        setLocationLoading(false);
      }

      // Restart countdown after refresh
      startCountdown();
    }, 5000);

    setRefreshInterval(interval);
  }

  const handleCloseMap = () => {
    // Clear refresh interval when closing map
    if (refreshInterval) {
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }
    
    // Stop countdown timer
    stopCountdown();
    
    setSelectedKey(null);
    setDeviceLocation(null);
    setLocationError(null);
    setLocationLoading(false);
  }

  // Cleanup intervals on component unmount
  useEffect(() => {
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
      if (countdownInterval) {
        clearInterval(countdownInterval);
      }
    };
  }, [refreshInterval, countdownInterval]);

   

  return (
    <>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Keys Tracking</h2>
            <p className="text-gray-600 mt-1">Monitor and manage your key inventory</p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="bg-red-500 px-4 py-2 rounded-lg shadow-md">
              <span className="text-sm font-medium text-white">Live</span>
            </div>
          </div>
        </div>
        
        {/* Keys Grid - 6 columns by 2 rows */}
        <div className="grid grid-cols-6 gap-4">
          {loading ? (
            // Loading state
            Array.from({ length: 12 }, (_, index) => (
              <div
                key={index + 1}
                className="bg-gray-100 border-2 border-gray-200 p-6 rounded-2xl animate-pulse"
              >
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-200 rounded-2xl mx-auto mb-4"></div>
                  <div className="h-6 bg-gray-200 rounded mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))
          ) : error ? (
            // Error state
            <div className="col-span-6 bg-red-50 border-2 border-red-200 p-6 rounded-2xl text-center">
              <div className="text-red-600 mb-2">
                <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <h3 className="text-lg font-semibold">Error Loading Keys</h3>
                <p className="text-sm text-red-500">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-3 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm transition-colors duration-200"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : (
            // Keys data
            Array.from({ length: 12 }, (_, index) => {
            const keyNumber = index + 1;
              const slotKey = `slot${keyNumber}`;
              const keyValue = keysData[slotKey] || 0;
              const isDisabled = keyValue === 0 || keyValue === null;
            
            return (
              <div
                key={keyNumber}
                className={`${
                  isDisabled 
                    ? 'bg-gradient-to-br from-gray-200 to-gray-300 border-2 border-gray-300 text-gray-500 cursor-not-allowed' 
                    : 'bg-gradient-to-br from-white to-gray-50 border-2 border-red-200 text-gray-800 shadow-lg hover:shadow-2xl hover:border-red-300 transition-all duration-300 transform hover:-translate-y-2 hover:rotate-1'
                } p-6 rounded-2xl relative overflow-hidden group`}
              >
                {/* Active status indicator - green circle for active keys */}
                {!isDisabled && (
                  <div className="absolute top-3 right-3 w-4 h-4 bg-green-500 rounded-full shadow-lg animate-pulse">
                    <div className="absolute inset-1 bg-green-400 rounded-full"></div>
                  </div>
                )}
                {/* Decorative background pattern - only show for enabled keys */}
                {!isDisabled && (
                  <>
                    <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-red-100 to-transparent rounded-full -translate-y-10 translate-x-10 opacity-30 group-hover:opacity-50 transition-opacity duration-300"></div>
                    <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-yellow-100 to-transparent rounded-full translate-y-8 -translate-x-8 opacity-20 group-hover:opacity-40 transition-opacity duration-300"></div>
                  </>
                )}
                <div className="text-center relative z-10">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${
                    isDisabled 
                      ? 'bg-gradient-to-br from-gray-300 to-gray-400 shadow-md' 
                      : 'bg-gradient-to-br from-red-100 to-red-200 shadow-lg group-hover:shadow-xl group-hover:scale-110'
                  }`}>
                    <svg className={`w-8 h-8 transition-colors duration-300 ${
                      isDisabled 
                        ? 'text-gray-500' 
                        : 'text-red-600 group-hover:text-red-700'
                    }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <h3 className={`text-xl font-bold mb-2 transition-colors duration-300 ${
                    isDisabled 
                      ? 'text-gray-500' 
                      : 'text-gray-800 group-hover:text-gray-900'
                  }`}>Key {keyNumber}</h3>
                  <div className={`text-sm mb-4 font-medium ${
                    isDisabled 
                      ? 'text-gray-400' 
                      : 'text-gray-600'
                  }`}>
                    {isDisabled ? 'No ID' : `ID: ${keyValue}`}
                  </div>
                  <button
                    onClick={() => !isDisabled && handleViewLocation(keyNumber)}
                    disabled={isDisabled}
                    className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 ${
                      isDisabled
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-red-500 text-white shadow-md hover:shadow-lg transform hover:scale-105'
                    }`}
                  >
                    {isDisabled ? 'Disabled' : 'View Location'}
                  </button>
                </div>
              </div>
            );
            })
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Keys</p>
                <p className="text-2xl font-bold text-gray-900">
                  {loading ? '...' : Object.keys(keysData).length}
                </p>
              </div>
            </div>
          </div>

         
        </div>
      </div>

      {/* Map Modal */}
      {selectedKey && (
        <div className="fixed inset-0 bg-black z-50">
          {/* Close Button */}
          <button
            onClick={handleCloseMap}
            className="absolute top-4 right-4 z-10 bg-white/90 hover:bg-white text-gray-800 hover:text-gray-900 rounded-full p-2 shadow-lg transition-all duration-200"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Key Information */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 bg-red-500 hover:bg-red-600 text-white rounded-lg px-6 py-4 shadow-lg transition-all duration-200">
            <div className="text-center">
              <div className="text-xl font-bold text-white mb-1">
                Key {selectedKey}
              </div>
              <div className="text-sm text-red-100">
                ID: {keysData[`slot${selectedKey}`] || 'N/A'}
              </div>
            </div>
          </div>

          {/* Auto Refresh Countdown */}
          {countdown > 0 && (
            <div className="absolute top-20 left-4 z-10 bg-white/90 hover:bg-white text-gray-800 rounded-lg px-3 py-2 shadow-lg transition-all duration-200">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">
                  Auto Refresh in {countdown}s
                </span>
              </div>
            </div>
          )}
          
            {/* Map Container */}
            <div className="w-full h-full">
              {locationLoading && (!deviceLocation || !deviceLocation.latitude || !deviceLocation.longitude) ? (
                <div className="flex items-center justify-center bg-gray-100 h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
                    <p className="text-lg font-semibold text-gray-700">Loading Device Location...</p>
                    <p className="text-sm text-gray-500">Fetching real-time coordinates</p>
                  </div>
                </div>
              ) : locationError ? (
                <div className="flex items-center justify-center bg-red-50 h-full">
                  <div className="text-center p-8">
                    <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Location Unavailable</h3>
                    <p className="text-gray-600 mb-4">{locationError}</p>
                    <button
                      onClick={() => handleViewLocation(selectedKey)}
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : deviceLocation ? (
                <MapComponent
                  latitude={deviceLocation.latitude}
                  longitude={deviceLocation.longitude}
                  keyNumber={selectedKey}
                  deviceName={deviceLocation.deviceName}
                  battery={deviceLocation.battery}
                  speed={deviceLocation.speed}
                  status={deviceLocation.status}
                  positionTime={deviceLocation.positionTime}
                  className="w-full h-full"
                />
              ) : (
                <div className="flex items-center justify-center bg-gray-100 h-full">
                  <div className="text-center">
                    <p className="text-lg font-semibold text-gray-700">No Location Data</p>
                    <p className="text-sm text-gray-500">Unable to load device location</p>
                  </div>
                </div>
              )}
            </div>
        </div>
      )}
    </>
  )
}

export default KeysTracking
