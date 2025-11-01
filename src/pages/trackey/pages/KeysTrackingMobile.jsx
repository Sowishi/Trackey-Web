import { useState, useEffect } from 'react'
import { ref, onValue, off } from 'firebase/database'
import { database } from '../../../../firebase'
import MapComponent from '../components/MapComponent'
import MultiKeyMapComponent from '../components/MultiKeyMapComponent'

const KeysTrackingMobile = () => {
  const [selectedKey, setSelectedKey] = useState(null)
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
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all') // all, active, inactive
  const [showAllKeys, setShowAllKeys] = useState(false)
  const [allKeysLocations, setAllKeysLocations] = useState([])
  const [keyNames, setKeyNames] = useState({})

  // Firebase Realtime Database reference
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
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedule')
      
      const unsubscribe = onValue(schedulesRef, (snapshot) => {
        const data = snapshot.val()
        const keySchedules = []
        
        if (data) {
          Object.entries(data).forEach(([userRfid, schedule]) => {
            if (schedule && schedule.key === keyNumber) {
              const user = users.find(u => u.rfid === userRfid || u.id === userRfid)
              const userName = user ? user.name : `RFID: ${userRfid}`
              
              keySchedules.push({
                userRfid,
                userName,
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
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedule')
      
      const unsubscribe = onValue(schedulesRef, (snapshot) => {
        const data = snapshot.val()
        let currentUser = null
        
        if (data) {
          Object.entries(data).forEach(([userRfid, schedule]) => {
            if (schedule && schedule.key === keyNumber) {
              if (isCurrentlyAccessible(schedule)) {
                const user = users.find(u => u.rfid === userRfid || u.id === userRfid)
                const userName = user ? user.name : `RFID: ${userRfid}`
                
                // Format end time for display
                const endTime = formatTimeFromStorage(schedule.end)
                const endTime12Hour = convertTo12Hour(endTime)
                
                currentUser = {
                  userRfid,
                  userName,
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
    setMapError(false);
    setMapLoading(true);
    setLocationLoading(true);
    setLocationError(null);
    setAllKeysLocations([]);
    setSelectedKey(null);
    setDeviceLocation(null);
    setCurrentKeyUser(null);

    // Clear any existing intervals
    if (refreshInterval) {
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }
    stopCountdown();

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

  // Filter keys based on search and status
  const filteredKeys = Array.from({ length: 12 }, (_, index) => {
    const keyNumber = index + 1;
    const slotKey = `slot${keyNumber}`;
    const keyValue = keysData[slotKey] || 0;
    const isDisabled = keyValue === 0 || keyValue === null;
    
    // Search filter
    const matchesSearch = searchTerm === '' || 
      keyNumber.toString().includes(searchTerm) || 
      keyValue.toString().includes(searchTerm);
    
    // Status filter
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'active' && !isDisabled) ||
      (filterStatus === 'inactive' && isDisabled);
    
    return matchesSearch && matchesStatus ? {
      keyNumber,
      slotKey,
      keyValue,
      isDisabled
    } : null;
  }).filter(Boolean);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Mobile Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Keys Tracking</h1>
              <p className="text-sm text-gray-600">Mobile View</p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleShowAllKeys}
                className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span>View All Keys</span>
              </button>
              <div className="bg-red-500 px-3 py-1 rounded-full shadow-sm">
                <span className="text-xs font-medium text-white">LIVE</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Keys List */}
      <div className="px-4 py-4">
        {loading ? (
          // Loading state
          <div className="space-y-4">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="bg-white rounded-xl p-4 animate-pulse border border-gray-200">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                  <div className="w-20 h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          // Error state
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Keys</h3>
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm transition-colors duration-200"
            >
              Retry
            </button>
          </div>
        ) : filteredKeys.length === 0 ? (
          // No results
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center">
            <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Keys Found</h3>
            <p className="text-gray-600">Try adjusting your search or filter criteria.</p>
          </div>
        ) : (
          // Keys list
          <div className="space-y-3">
            {filteredKeys.map(({ keyNumber, slotKey, keyValue, isDisabled }) => (
              <div
                key={keyNumber}
                className={`bg-white rounded-xl border shadow-sm transition-all duration-200 ${
                  isDisabled 
                    ? 'border-gray-200 bg-gray-50' 
                    : 'border-gray-200 hover:shadow-md hover:border-blue-300'
                }`}
              >
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {/* Key Icon */}
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                        isDisabled 
                          ? 'bg-gray-200' 
                          : 'bg-gradient-to-br from-blue-100 to-indigo-100'
                      }`}>
                        <svg className={`w-6 h-6 ${
                          isDisabled ? 'text-gray-400' : 'text-blue-600'
                        }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                      </div>
                      
                      {/* Key Info */}
                      <div className="flex-1">
                        <h3 className={`text-lg font-semibold ${
                          isDisabled ? 'text-gray-500' : 'text-gray-900'
                        }`}>
                          Key {keyNumber}
                        </h3>
                        <p className={`text-sm ${
                          isDisabled ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {isDisabled ? 'No Device Assigned' : `Device ID: ${keyValue}`}
                        </p>
                        
                        {/* Status Badge */}
                        <div className="mt-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            isDisabled 
                              ? 'bg-gray-100 text-gray-600' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {isDisabled ? 'Inactive' : 'Active'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {!isDisabled && (
                      <div className="flex flex-col space-y-2">
                        <button
                          onClick={() => handleViewLocation(keyNumber)}
                          className="px-4 py-2 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-red-500 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                        >
                          Location
                        </button>
                        <button
                          onClick={() => handleViewAccess(keyNumber)}
                          className="px-4 py-2 bg-gradient-to-r from-blue-400 to-indigo-500 hover:from-blue-500 hover:to-indigo-600 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                        >
                          Access
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Full Screen Map Modal */}
      {(selectedKey || showAllKeys) && (
        <div className="fixed inset-0 bg-black z-50">
          {/* Mobile Map Header */}
          <div className="absolute top-0 left-0 right-0 z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleCloseMap}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                {showAllKeys ? (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">All Keys Map</h3>
                    <p className="text-sm text-gray-600">
                      {allKeysLocations.length > 0 
                        ? `Showing ${allKeysLocations.length} active keys` 
                        : 'Loading key locations...'
                      }
                    </p>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Key {selectedKey}</h3>
                    <p className="text-sm text-gray-600">Live Location</p>
                  </div>
                )}
              </div>
              
              {/* Auto Refresh Indicator */}
              {countdown > 0 && !showAllKeys && (
                <div className="flex items-center space-x-2 bg-green-100 text-green-800 px-3 py-1 rounded-full">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">{countdown}s</span>
                </div>
              )}
            </div>
          </div>

          {/* Map Container */}
          <div className="w-full h-full pt-20">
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
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-lg font-semibold text-gray-700">Loading Location...</p>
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
                    className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg transition-colors duration-200"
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

      {/* Mobile Access Modal */}
      {showAccessModal && accessKeyNumber && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Key {accessKeyNumber}</h3>
                  <p className="text-sm text-gray-600">Access Information</p>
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

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {loadingAccess ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading access data...</p>
                  </div>
                </div>
              ) : keyAccessData.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">No Access Scheduled</h4>
                  <p className="text-gray-600">No users have access to this key.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      {keyAccessData.length} User{keyAccessData.length !== 1 ? 's' : ''}
                    </h4>
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span>Live</span>
                    </div>
                  </div>
                  
                  {keyAccessData.map((access, index) => {
                    const dayIntegers = access.name_of_day.split(',').map(d => parseInt(d.trim()));
                    const dayNames = dayIntegers.map(d => convertIntegerToDay(d));
                    
                    return (
                      <div key={index} className={`border rounded-xl p-4 ${
                        access.isCurrentlyActive 
                          ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
                          : 'bg-white border-gray-200'
                      }`}>
                        <div className="flex items-start space-x-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            access.isCurrentlyActive 
                              ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                              : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                          }`}>
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <h5 className="font-semibold text-gray-900">{access.userName}</h5>
                              {access.isCurrentlyActive && (
                                <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full text-xs font-medium">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500 mb-3">RFID: {access.userRfid}</p>
                            
                            <div className="space-y-2">
                              <div>
                                <p className="text-xs font-medium text-gray-700 mb-1">Time</p>
                                <p className={`text-sm font-medium ${
                                  access.isCurrentlyActive ? 'text-green-800' : 'text-blue-800'
                                }`}>
                                  {formatTimeFromStorage(access.start)} - {formatTimeFromStorage(access.end)}
                                </p>
                              </div>
                              
                              <div>
                                <p className="text-xs font-medium text-gray-700 mb-1">Days</p>
                                <div className="flex flex-wrap gap-1">
                                  {dayNames.map((day, dayIndex) => (
                                    <span
                                      key={dayIndex}
                                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                        access.isCurrentlyActive ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                                      }`}
                                    >
                                      {day.substring(0, 3)}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end p-4 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleCloseAccess}
                className="px-6 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default KeysTrackingMobile
