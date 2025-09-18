import { useState, useEffect } from 'react'
import { ref, onValue, off } from 'firebase/database'
import { database } from '../../../../firebase'

const Schedule = () => {
  const [selectedKey, setSelectedKey] = useState(null)
  const [showSchedulePopup, setShowSchedulePopup] = useState(false)
  const [keysData, setKeysData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [scheduleData, setScheduleData] = useState({
    monday: { start: '08:00', end: '17:00', enabled: true },
    tuesday: { start: '08:00', end: '17:00', enabled: true },
    wednesday: { start: '08:00', end: '17:00', enabled: true },
    thursday: { start: '08:00', end: '17:00', enabled: true },
    friday: { start: '08:00', end: '17:00', enabled: true },
    saturday: { start: '09:00', end: '15:00', enabled: false },
    sunday: { start: '09:00', end: '15:00', enabled: false }
  })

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

  const handleKeyClick = (keyNumber) => {
    const slotKey = `slot${keyNumber}`;
    const keyValue = keysData[slotKey] || 0;
    const isDisabled = keyValue === 0 || keyValue === null;
    
    if (!isDisabled) {
      setSelectedKey(keyNumber);
      setShowSchedulePopup(true);
    }
  }

  const handleCloseSchedule = () => {
    setShowSchedulePopup(false);
    setSelectedKey(null);
  }

  const handleScheduleChange = (day, field, value) => {
    setScheduleData(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  }

  const handleSaveSchedule = () => {
    // Here you would typically save the schedule to Firebase or your backend
    console.log('Saving schedule for key', selectedKey, scheduleData);
    // For now, just close the popup
    handleCloseSchedule();
  }

  const getDayStatus = (day) => {
    const dayData = scheduleData[day];
    if (!dayData.enabled) return 'disabled';
    
    const now = new Date();
    const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayMap = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
    
    if (currentDay === dayMap[day]) {
      const currentTime = now.getHours() * 60 + now.getMinutes();
      const [startHour, startMin] = dayData.start.split(':').map(Number);
      const [endHour, endMin] = dayData.end.split(':').map(Number);
      const startTime = startHour * 60 + startMin;
      const endTime = endHour * 60 + endMin;
      
      if (currentTime >= startTime && currentTime <= endTime) {
        return 'active';
      }
    }
    
    return 'inactive';
  }

  return (
    <>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Schedule Management</h2>
            <p className="text-gray-600 mt-1">Set and manage key access schedules</p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="bg-blue-500 px-4 py-2 rounded-lg shadow-md">
              <span className="text-sm font-medium text-white">Schedule</span>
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
                    : 'bg-gradient-to-br from-white to-gray-50 border-2 border-blue-200 text-gray-800 shadow-lg hover:shadow-2xl hover:border-blue-300 transition-all duration-300 transform hover:-translate-y-2 hover:rotate-1 cursor-pointer'
                } p-6 rounded-2xl relative overflow-hidden group`}
                onClick={() => handleKeyClick(keyNumber)}
              >
                {/* Active status indicator - blue circle for active keys */}
                {!isDisabled && (
                  <div className="absolute top-3 right-3 w-4 h-4 bg-blue-500 rounded-full shadow-lg animate-pulse">
                    <div className="absolute inset-1 bg-blue-400 rounded-full"></div>
                  </div>
                )}
                {/* Decorative background pattern - only show for enabled keys */}
                {!isDisabled && (
                  <>
                    <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-100 to-transparent rounded-full -translate-y-10 translate-x-10 opacity-30 group-hover:opacity-50 transition-opacity duration-300"></div>
                    <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-indigo-100 to-transparent rounded-full translate-y-8 -translate-x-8 opacity-20 group-hover:opacity-40 transition-opacity duration-300"></div>
                  </>
                )}
                <div className="text-center relative z-10">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${
                    isDisabled 
                      ? 'bg-gradient-to-br from-gray-300 to-gray-400 shadow-md' 
                      : 'bg-gradient-to-br from-blue-100 to-blue-200 shadow-lg group-hover:shadow-xl group-hover:scale-110'
                  }`}>
                    <svg className={`w-8 h-8 transition-colors duration-300 ${
                      isDisabled 
                        ? 'text-gray-500' 
                        : 'text-blue-600 group-hover:text-blue-700'
                    }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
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
                  <div className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 ${
                    isDisabled
                      ? 'bg-gray-300 text-gray-500'
                      : 'bg-gradient-to-r from-blue-400 to-indigo-500 text-white shadow-md'
                  }`}>
                    {isDisabled ? 'Disabled' : 'Set Schedule'}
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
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

          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Schedules</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Object.values(keysData).filter(key => key !== 0 && key !== null).length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Schedule Popup Modal */}
      {showSchedulePopup && selectedKey && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Schedule for Key {selectedKey}</h3>
                <p className="text-gray-600 mt-1">Set access times for this key</p>
              </div>
              <button
                onClick={handleCloseSchedule}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Schedule Content */}
            <div className="p-6">
              <div className="space-y-4">
                {Object.entries(scheduleData).map(([day, data]) => {
                  const dayStatus = getDayStatus(day);
                  return (
                    <div key={day} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                      <div className="w-24">
                        <label className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={data.enabled}
                            onChange={(e) => handleScheduleChange(day, 'enabled', e.target.checked)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700 capitalize">{day}</span>
                        </label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <input
                          type="time"
                          value={data.start}
                          onChange={(e) => handleScheduleChange(day, 'start', e.target.value)}
                          disabled={!data.enabled}
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-400"
                        />
                        <span className="text-gray-500">to</span>
                        <input
                          type="time"
                          value={data.end}
                          onChange={(e) => handleScheduleChange(day, 'end', e.target.value)}
                          disabled={!data.enabled}
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-400"
                        />
                      </div>
                      
                      <div className="flex-1">
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                          dayStatus === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : dayStatus === 'inactive' 
                            ? 'bg-gray-100 text-gray-600' 
                            : 'bg-red-100 text-red-600'
                        }`}>
                          {dayStatus === 'active' && 'Currently Active'}
                          {dayStatus === 'inactive' && 'Scheduled'}
                          {dayStatus === 'disabled' && 'Disabled'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
              <button
                onClick={handleCloseSchedule}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSchedule}
                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg"
              >
                Save Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Schedule
