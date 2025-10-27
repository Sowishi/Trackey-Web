import { useState, useEffect } from 'react'
import { ref, onValue, off, set } from 'firebase/database'
import { database } from '../../../../firebase'
import MapComponent from './MapComponent'
import MultiKeyMapComponent from './MultiKeyMapComponent'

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
  const [showAccessModal, setShowAccessModal] = useState(false)
  const [accessKeyNumber, setAccessKeyNumber] = useState(null)
  const [keyAccessData, setKeyAccessData] = useState([])
  const [loadingAccess, setLoadingAccess] = useState(false)
  const [users, setUsers] = useState([])
  const [currentKeyUser, setCurrentKeyUser] = useState(null)
  const [showAllKeys, setShowAllKeys] = useState(false)
  const [allKeysLocations, setAllKeysLocations] = useState([])
  const [keyNames, setKeyNames] = useState({})
  const [showNameModal, setShowNameModal] = useState(false)
  const [editingKeyNumber, setEditingKeyNumber] = useState(null)
  const [newKeyName, setNewKeyName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  // Firebase Realtime Database references
  const keysRef = ref(database, 'CNSHS-TRACKEY/keys')
  const keyNamesRef = ref(database, 'CNSHS-TRACKEY/keyNames')

  // Helper functions
  const convertIntegerToDay = (dayInteger) => {
    const dayMap = {
      0: 'Monday', 1: 'Tuesday', 2: 'Wednesday', 3: 'Thursday', 
      4: 'Friday', 5: 'Saturday', 6: 'Sunday'
    };
    return dayMap[dayInteger] || 'Unknown';
  }

  const formatTimeFromStorage = (timeValue) => {
    if (!timeValue && timeValue !== 0) return '00:00'; // Return default if undefined/null
    const timeString = timeValue.toString().padStart(4, '0');
    return `${timeString.substring(0, 2)}:${timeString.substring(2, 4)}`;
  }

  const convertTo12Hour = (militaryTime) => {
    // Handle null, undefined, or non-string values
    if (!militaryTime || typeof militaryTime !== 'string') {
      return 'N/A';
    }
    
    const [hours] = militaryTime.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:00 ${period}`;
  }

  // Check if current time falls within schedule
  const isCurrentlyAccessible = (schedule) => {
    const now = new Date();
    const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const adjustedCurrentDay = currentDay === 0 ? 6 : currentDay - 1; // Convert to 0 = Monday format
    const currentTime = now.getHours() * 100 + now.getMinutes(); // Convert to HHMM format
    
    const scheduleDays = schedule.name_of_day.split(',').map(d => parseInt(d.trim()));
    const isScheduledDay = scheduleDays.includes(adjustedCurrentDay);
    const isWithinTimeRange = currentTime >= schedule.start && currentTime <= schedule.end;
    
    return isScheduledDay && isWithinTimeRange;
  }

  // Fetch users from Firebase
  const fetchUsers = async () => {
    try {
      const usersRef = ref(database, 'trackey/users')
      const unsubscribe = onValue(usersRef, (snapshot) => {
        const data = snapshot.val()
        if (data) {
          const usersArray = Object.entries(data).map(([key, value]) => ({
            id: key,
            ...value
          }))
          setUsers(usersArray)
        } else {
          setUsers([])
        }
      })
      return unsubscribe
    } catch (error) {
      console.error('Error fetching users:', error)
      setUsers([])
    }
  }

  // Fetch schedules for a specific key
  const fetchKeyAccess = async (keyNumber) => {
    setLoadingAccess(true)
    setKeyAccessData([])
    
    try {
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedules')
      
      const unsubscribe = onValue(schedulesRef, (snapshot) => {
        const data = snapshot.val()
        const keySchedules = []
        
        if (data) {
          // New structure: schedules are stored directly with Firebase-generated keys
          // Each schedule has: {key, start, end, name_of_day, currentHolderName, rfid}
          Object.entries(data).forEach(([scheduleId, schedule]) => {
            if (schedule && schedule.key === keyNumber) {
              // Use currentHolderName from the schedule data, fallback to finding user by rfid
              const userName = schedule.currentHolderName || 
                (schedule.rfid ? users.find(u => u.rfid === schedule.rfid || u.id === schedule.rfid)?.name : `RFID: ${schedule.rfid}`)
              
              keySchedules.push({
                scheduleId,
                userRfid: schedule.rfid,
                userName: userName || `RFID: ${schedule.rfid}`,
                ...schedule,
                isCurrentlyActive: isCurrentlyAccessible(schedule)
              })
            }
          })
        }
        
        setKeyAccessData(keySchedules)
        setLoadingAccess(false)
      })
      
      return unsubscribe
    } catch (error) {
      console.error('Error fetching key access:', error)
      setLoadingAccess(false)
    }
  }

  // Load users on component mount
  useEffect(() => {
    fetchUsers()
  }, [])

  // Handle viewing key access
  const handleViewAccess = async (keyNumber) => {
    setAccessKeyNumber(keyNumber)
    setShowAccessModal(true)
    await fetchKeyAccess(keyNumber)
  }

  const handleCloseAccess = () => {
    setShowAccessModal(false)
    setAccessKeyNumber(null)
    setKeyAccessData([])
  }

  // Get current user for a specific key
  const getCurrentUserForKey = async (keyNumber) => {
    try {
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedules')
      
      const unsubscribe = onValue(schedulesRef, (snapshot) => {
        const data = snapshot.val()
        let currentUser = null
        
        if (data) {
          // New structure: schedules are stored directly with Firebase-generated keys
          Object.entries(data).forEach(([scheduleId, schedule]) => {
            if (schedule && schedule.key === keyNumber) {
              if (isCurrentlyAccessible(schedule)) {
                // Use currentHolderName from the schedule data, fallback to finding user by rfid
                const userName = schedule.currentHolderName || 
                  (schedule.rfid ? users.find(u => u.rfid === schedule.rfid || u.id === schedule.rfid)?.name : `RFID: ${schedule.rfid}`)
                
                // Format end time for display
                const endTime = formatTimeFromStorage(schedule.end)
                const endTime12Hour = convertTo12Hour(endTime)
                
                currentUser = {
                  scheduleId,
                  userRfid: schedule.rfid,
                  userName: userName || `RFID: ${schedule.rfid}`,
                  accessEndTime: `${endTime} (${endTime12Hour})`
                }
              }
            }
          })
        }
        
        setCurrentKeyUser(currentUser)
      })
      
      return unsubscribe
    } catch (error) {
      console.error('Error fetching current user for key:', error)
      setCurrentKeyUser(null)
    }
  }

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

  // Load key names from Firebase
  useEffect(() => {
    const unsubscribe = onValue(keyNamesRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setKeyNames(data)
      } else {
        setKeyNames({})
      }
    }, (error) => {
      console.error('Error loading key names:', error)
    })

    return () => {
      off(keyNamesRef, 'value', unsubscribe)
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
        `https://gps-python-tracker-production.up.railway.app/get-device-location?id=${deviceId}&password=123456`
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
    setCurrentKeyUser(null);

    // Clear any existing intervals
    if (refreshInterval) {
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }
    stopCountdown();

    // Fetch current user for this key
    await getCurrentUserForKey(keyNumber);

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

      // Refresh current user data as well
      await getCurrentUserForKey(keyNumber);

      // Restart countdown after refresh
      startCountdown();
    }, 5000);

    setRefreshInterval(interval);
  }

  const handleShowAllKeys = async () => {
    setShowAllKeys(true);
    setShowMiniBrowser(true);
    setMapError(false);
    setMapLoading(true);
    setLocationLoading(true);
    setLocationError(null);
    setAllKeysLocations([]);
    setSelectedKey(null);
    setDeviceLocation(null);
    setCurrentKeyUser(null);

    try {
      const locations = [];
      
      // Fetch locations for all 12 keys
      for (let keyNumber = 1; keyNumber <= 12; keyNumber++) {
        const slotKey = `slot${keyNumber}`;
        const deviceId = keysData[slotKey];
        
        if (deviceId && deviceId !== 0 && deviceId !== null) {
          try {
            const locationData = await fetchDeviceLocation(deviceId, false);
            if (locationData && locationData.latitude && locationData.longitude) {
              locations.push({
                keyNumber,
                latitude: locationData.latitude,
                longitude: locationData.longitude,
                deviceName: locationData.deviceName || `Device ${keyNumber}`,
                battery: locationData.battery,
                speed: locationData.speed,
                status: locationData.status,
                positionTime: locationData.positionTime
              });
            }
          } catch (error) {
            console.error(`Error fetching location for key ${keyNumber}:`, error);
          }
        }
      }
      
      setAllKeysLocations(locations);
      
    } catch (error) {
      console.error('Error fetching all keys locations:', error);
      setLocationError('Failed to load some key locations');
    } finally {
      setLocationLoading(false);
      setMapLoading(false);
    }
  };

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
    setCurrentKeyUser(null);
    setShowAllKeys(false);
    setAllKeysLocations([]);
  }

  // Handle opening name modal
  const handleEditKeyName = (keyNumber) => {
    setEditingKeyNumber(keyNumber)
    setNewKeyName(keyNames[`key${keyNumber}`] || '')
    setShowNameModal(true)
  }

  // Handle saving key name
  const handleSaveKeyName = async () => {
    if (!editingKeyNumber || !newKeyName.trim()) return

    setSavingName(true)
    try {
      const keyNameRef = ref(database, `CNSHS-TRACKEY/keyNames/key${editingKeyNumber}`)
      await set(keyNameRef, newKeyName.trim())
      
      setSuccessMessage(`Key ${editingKeyNumber} name saved successfully!`)
      setShowSuccessMessage(true)
      setTimeout(() => setShowSuccessMessage(false), 3000)
      
      setShowNameModal(false)
      setEditingKeyNumber(null)
      setNewKeyName('')
    } catch (error) {
      console.error('Error saving key name:', error)
      alert('Failed to save key name. Please try again.')
    } finally {
      setSavingName(false)
    }
  }

  // Handle clearing key name
  const handleClearKeyName = async () => {
    if (!editingKeyNumber) return

    setSavingName(true)
    try {
      const keyNameRef = ref(database, `CNSHS-TRACKEY/keyNames/key${editingKeyNumber}`)
      await set(keyNameRef, null) // Set to null to remove the key
      
      setSuccessMessage(`Key ${editingKeyNumber} name cleared successfully!`)
      setShowSuccessMessage(true)
      setTimeout(() => setShowSuccessMessage(false), 3000)
      
      setShowNameModal(false)
      setEditingKeyNumber(null)
      setNewKeyName('')
    } catch (error) {
      console.error('Error clearing key name:', error)
      alert('Failed to clear key name. Please try again.')
    } finally {
      setSavingName(false)
    }
  }

  // Handle closing name modal
  const handleCloseNameModal = () => {
    setShowNameModal(false)
    setEditingKeyNumber(null)
    setNewKeyName('')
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
            <button
              onClick={handleShowAllKeys}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              <span className="text-sm font-medium">Show All Keys</span>
            </button>
    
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
                {/* Custom name indicator */}
                {keyNames[`key${keyNumber}`] && keyNames[`key${keyNumber}`].trim() && (
                  <div className="absolute top-3 left-3 w-4 h-4 bg-blue-500 rounded-full shadow-lg flex items-center justify-center">
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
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
                  }`}>
                    {keyNames[`key${keyNumber}`] && keyNames[`key${keyNumber}`].trim() 
                      ? keyNames[`key${keyNumber}`] 
                      : `Key ${keyNumber}`
                    }
                  </h3>
                 
                  {keyNames[`key${keyNumber}`] && keyNames[`key${keyNumber}`].trim() && (
                    <p className={`text-sm mb-2 transition-colors duration-300 ${
                      isDisabled 
                        ? 'text-gray-400' 
                        : 'text-gray-600 group-hover:text-gray-700'
                    }`}>
                      Key {keyNumber}
                    </p>
                  )}
                  <div className={`text-sm mb-4 font-medium ${
                    isDisabled 
                      ? 'text-gray-400' 
                      : 'text-gray-600'
                  }`}>
                    {isDisabled ? 'No ID' : `ID: ${keyValue}`}
                  </div>
                  <div className="space-y-2">
                    <button
                      onClick={() => !isDisabled && handleViewLocation(keyNumber)}
                      disabled={isDisabled}
                      className={`w-full text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 ${
                        isDisabled
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-red-500 text-white shadow-md hover:shadow-lg transform hover:scale-105'
                      }`}
                    >
                      {isDisabled ? 'Disabled' : 'View Location'}
                    </button>
                    {!isDisabled && (
                      <button
                        onClick={() => handleViewAccess(keyNumber)}
                        className="w-full text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 bg-gradient-to-r from-blue-400 to-indigo-500 hover:from-blue-500 hover:to-indigo-600 text-white shadow-md hover:shadow-lg transform hover:scale-105"
                      >
                        Who Has Access
                      </button>
                    )}
                    <button
                      onClick={() => handleEditKeyName(keyNumber)}
                      className={`w-full text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 ${
                        isDisabled
                          ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-green-400 to-emerald-500 hover:from-green-500 hover:to-emerald-600 text-white shadow-md hover:shadow-lg transform hover:scale-105'
                      }`}
                      disabled={isDisabled}
                    >
                      {isDisabled ? 'Edit Name' : 'Edit Name'}
                    </button>
                  </div>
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
      {(selectedKey || showAllKeys) && (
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

          {/* Map Header */}
          {showAllKeys && (
            <div className="absolute top-4 left-4 z-10 bg-white/90 hover:bg-white text-gray-800 rounded-lg px-4 py-3 shadow-lg transition-all duration-200">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">All Keys Map</h3>
                  <p className="text-sm text-gray-600">
                    {allKeysLocations.length > 0 
                      ? `Showing ${allKeysLocations.length} active keys` 
                      : 'Loading key locations...'
                    }
                  </p>
                </div>
              </div>
            </div>
          )}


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
              {showAllKeys ? (
                // Show all keys on full-screen map
                locationLoading ? (
                  <div className="flex items-center justify-center bg-gray-100 h-full">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                      <p className="text-lg font-semibold text-gray-700">Loading All Keys...</p>
                      <p className="text-sm text-gray-500">Fetching locations for all 12 keys</p>
                    </div>
                  </div>
                ) : allKeysLocations.length > 0 ? (
                  <MultiKeyMapComponent
                    keysData={allKeysLocations}
                    keyNames={keyNames}
                    className="w-full h-full"
                  />
                ) : (
                  <div className="flex items-center justify-center bg-gray-100 h-full">
                    <div className="text-center">
                      <p className="text-lg font-semibold text-gray-700">No Active Keys Found</p>
                      <p className="text-sm text-gray-500">No keys with valid locations available</p>
                    </div>
                  </div>
                )
              ) : locationLoading && (!deviceLocation || !deviceLocation.latitude || !deviceLocation.longitude) ? (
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
                  currentUser={currentKeyUser}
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

      {/* Key Access Modal */}
      {showAccessModal && accessKeyNumber && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">Key {accessKeyNumber} Access</h3>
                  <p className="text-gray-600 mt-1">Users with access to this key</p>
                </div>
              </div>
              <button
                onClick={handleCloseAccess}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200 p-2 hover:bg-gray-100 rounded-lg"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {loadingAccess ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading access data...</p>
                  </div>
                </div>
              ) : keyAccessData.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-2">No Access Scheduled</h4>
                  <p className="text-gray-600">No users have been granted access to Key {accessKeyNumber} yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-lg font-semibold text-gray-900">
                      {keyAccessData.length} User{keyAccessData.length !== 1 ? 's' : ''} with Access
                    </h4>
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span>Live status</span>
                    </div>
                  </div>
                  
                  <div className="grid gap-4">
                    {keyAccessData.map((access, index) => {
                      const dayIntegers = access.name_of_day.split(',').map(d => parseInt(d.trim()));
                      const dayNames = dayIntegers.map(d => convertIntegerToDay(d));
                      
                      return (
                        <div key={index} className={`border rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-200 ${
                          access.isCurrentlyActive 
                            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
                            : 'bg-gradient-to-r from-white to-gray-50 border-gray-200'
                        }`}>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-3">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                  access.isCurrentlyActive 
                                    ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                                    : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                                }`}>
                                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                </div>
                                <div>
                                  <h5 className="text-lg font-semibold text-gray-900">{access.userName}</h5>
                                  <p className="text-sm text-gray-500">RFID: {access.userRfid}</p>
                                </div>
                                {access.isCurrentlyActive && (
                                  <div className="flex items-center space-x-1 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                    <span>Currently Active</span>
                                  </div>
                                )}
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-sm font-medium text-gray-700">Access Time</span>
                                  </div>
                                  <div className={`px-3 py-2 rounded-lg ${
                                    access.isCurrentlyActive ? 'bg-green-100' : 'bg-blue-50'
                                  }`}>
                                    <p className={`text-sm font-medium ${
                                      access.isCurrentlyActive ? 'text-green-800' : 'text-blue-800'
                                    }`}>
                                      {formatTimeFromStorage(access.start)} - {formatTimeFromStorage(access.end)}
                                    </p>
                                    <p className={`text-xs ${
                                      access.isCurrentlyActive ? 'text-green-600' : 'text-blue-600'
                                    }`}>
                                      ({convertTo12Hour(formatTimeFromStorage(access.start))} - {convertTo12Hour(formatTimeFromStorage(access.end))})
                                    </p>
                                  </div>
                                </div>
                                
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span className="text-sm font-medium text-gray-700">Access Days</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {dayNames.map((day, dayIndex) => (
                                      <span
                                        key={dayIndex}
                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                          access.isCurrentlyActive ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                                        }`}
                                      >
                                        {day}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="ml-4">
                              <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                                access.isCurrentlyActive 
                                  ? 'bg-gradient-to-br from-green-100 to-emerald-100' 
                                  : 'bg-gradient-to-br from-blue-100 to-indigo-100'
                              }`}>
                                {access.isCurrentlyActive ? (
                                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                                  </svg>
                                ) : (
                                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                  </svg>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleCloseAccess}
                className="px-6 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Key Name Editing Modal */}
      {showNameModal && editingKeyNumber && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Edit Key Name</h3>
                  <p className="text-sm text-gray-600">Customize the name for Key {editingKeyNumber}</p>
                </div>
              </div>
              <button
                onClick={handleCloseNameModal}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label htmlFor="keyName" className="block text-sm font-medium text-gray-700 mb-2">
                    Key Name
                  </label>
                  <input
                    id="keyName"
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder={`Enter name for Key ${editingKeyNumber}`}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                    maxLength={50}
                    autoFocus
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {newKeyName.length}/50 characters
                  </p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <h4 className="text-sm font-medium text-blue-900">Tip</h4>
                      <p className="text-sm text-blue-700 mt-1">
                        Use descriptive names like "Main Office", "Storage Room", or "Emergency Exit" to easily identify keys.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
              <div className="flex items-center space-x-3">
                {keyNames[`key${editingKeyNumber}`] && (
                  <button
                    onClick={handleClearKeyName}
                    disabled={savingName}
                    className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Clear Name
                  </button>
                )}
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleCloseNameModal}
                  className="px-6 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveKeyName}
                  disabled={!newKeyName.trim() || savingName}
                  className={`px-6 py-2 text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md ${
                    !newKeyName.trim() || savingName
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white'
                  }`}
                >
                  {savingName ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Saving...</span>
                    </div>
                  ) : (
                    'Save Name'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-3 animate-slide-in">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span className="font-medium">{successMessage}</span>
          <button
            onClick={() => setShowSuccessMessage(false)}
            className="text-green-200 hover:text-white transition-colors duration-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </>
  )
}

export default KeysTracking
