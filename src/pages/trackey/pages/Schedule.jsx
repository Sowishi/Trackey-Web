import { useState, useEffect } from 'react'
import { ref, onValue, off, push, set } from 'firebase/database'
import { database } from '../../../../firebase'

const Schedule = () => {
  const [selectedKey, setSelectedKey] = useState(null)
  const [showSchedulePopup, setShowSchedulePopup] = useState(false)
  const [keysData, setKeysData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState(null)
  const [scheduleData, setScheduleData] = useState({
    userRfid: '',
    days: {
      monday: false,
      tuesday: false,
      wednesday: false,
      thursday: false,
      friday: false,
      saturday: false,
      sunday: false
    },
    startTime: '08:00',
    endTime: '09:00'
  })
  const [saving, setSaving] = useState(false)
  const [usersCleanup, setUsersCleanup] = useState(null)

  // Convert military time to 12-hour format with AM/PM
  const convertTo12Hour = (militaryTime) => {
    const [hours] = militaryTime.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:00 ${period}`;
  }

  // Convert day names to integers (0=Monday, 1=Tuesday, etc.)
  const convertDayToInteger = (dayName) => {
    const dayMap = {
      'monday': 0,
      'tuesday': 1,
      'wednesday': 2,
      'thursday': 3,
      'friday': 4,
      'saturday': 5,
      'sunday': 6
    };
    return dayMap[dayName.toLowerCase()];
  }

  // Firebase Realtime Database reference
  const keysRef = ref(database, 'CNSHS-TRACKEY/keys')

  // Fetch users from Firebase Realtime Database
  const fetchUsers = () => {
    setUsersLoading(true)
    setUsersError(null)
    
    try {
      const usersRef = ref(database, 'trackey/users')
      
      const unsubscribe = onValue(
        usersRef,
        (snapshot) => {
          try {
            const data = snapshot.val()
            if (data) {
              // Convert Firebase object to array format
              const usersArray = Object.entries(data).map(([key, value]) => ({
                id: key,
                ...value
              }))
              setUsers(usersArray)
              setUsersError(null)
            } else {
              // No users found, use fallback
              console.log('No users found in Firebase, using fallback data')
              setUsers([
                { id: '1', name: 'John Doe', rfid: '1234567890' },
                { id: '2', name: 'Jane Smith', rfid: '2345678901' },
                { id: '3', name: 'Mike Johnson', rfid: '3456789012' },
                { id: '4', name: 'Sarah Wilson', rfid: '4567890123' },
                { id: '5', name: 'David Brown', rfid: '5678901234' }
              ])
            }
          } catch (err) {
            console.error('Error processing users data:', err)
            setUsersError('Error processing users data')
            // Use fallback on error
            setUsers([
              { id: '1', name: 'John Doe', rfid: '1234567890' },
              { id: '2', name: 'Jane Smith', rfid: '2345678901' },
              { id: '3', name: 'Mike Johnson', rfid: '3456789012' },
              { id: '4', name: 'Sarah Wilson', rfid: '4567890123' },
              { id: '5', name: 'David Brown', rfid: '5678901234' }
            ])
          } finally {
            setUsersLoading(false)
          }
        },
        (error) => {
          console.error('Firebase error fetching users:', error)
          setUsersError('Failed to connect to Firebase database')
          setUsersLoading(false)
          // Use fallback on error
          setUsers([
            { id: '1', name: 'John Doe', rfid: '1234567890' },
            { id: '2', name: 'Jane Smith', rfid: '2345678901' },
            { id: '3', name: 'Mike Johnson', rfid: '3456789012' },
            { id: '4', name: 'Sarah Wilson', rfid: '4567890123' },
            { id: '5', name: 'David Brown', rfid: '5678901234' }
          ])
        }
      )
      
      // Return cleanup function
      return () => {
        off(usersRef, 'value', unsubscribe)
      }
    } catch (err) {
      console.error('Error setting up users listener:', err)
      setUsersError(err.message)
      setUsersLoading(false)
      // Use fallback on error
      setUsers([
        { id: '1', name: 'John Doe', rfid: '1234567890' },
        { id: '2', name: 'Jane Smith', rfid: '2345678901' },
        { id: '3', name: 'Mike Johnson', rfid: '3456789012' },
        { id: '4', name: 'Sarah Wilson', rfid: '4567890123' },
        { id: '5', name: 'David Brown', rfid: '5678901234' }
      ])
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

  // Cleanup users listener on component unmount
  useEffect(() => {
    return () => {
      if (usersCleanup) {
        usersCleanup();
      }
    }
  }, [usersCleanup])

  const handleKeyClick = (keyNumber) => {
    const slotKey = `slot${keyNumber}`;
    const keyValue = keysData[slotKey] || 0;
    const isDisabled = keyValue === 0 || keyValue === null;
    
    if (!isDisabled) {
      setSelectedKey(keyNumber);
      setShowSchedulePopup(true);
      // Reset schedule data for new key
      setScheduleData({
        userRfid: '',
        days: {
          monday: false,
          tuesday: false,
          wednesday: false,
          thursday: false,
          friday: false,
          saturday: false,
          sunday: false
        },
        startTime: '08:00',
        endTime: '09:00'
      });
      // Fetch users when opening popup
      const cleanup = fetchUsers();
      setUsersCleanup(cleanup);
    }
  }

  const handleCloseSchedule = () => {
    // Cleanup users listener
    if (usersCleanup) {
      usersCleanup();
      setUsersCleanup(null);
    }
    setShowSchedulePopup(false);
    setSelectedKey(null);
  }

  const handleScheduleChange = (field, value) => {
    if (field === 'days') {
      setScheduleData(prev => ({
        ...prev,
        days: {
          ...prev.days,
          [value]: !prev.days[value]
        }
      }));
    } else if (field === 'startTime') {
      // When start time changes, automatically set end time to one hour later
      const [hours] = value.split(':').map(Number);
      const endHours = (hours + 1) % 24;
      const endTime = `${endHours.toString().padStart(2, '0')}:00`;
      
      setScheduleData(prev => ({
        ...prev,
        startTime: value,
        endTime: endTime
      }));
    } else {
      setScheduleData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  }

  const handleSaveSchedule = async () => {
    if (!scheduleData.userRfid) {
      alert('Please select a user');
      return;
    }

    const selectedDays = Object.entries(scheduleData.days)
      .filter(([_, enabled]) => enabled)
      .map(([day, _]) => day);

    if (selectedDays.length === 0) {
      alert('Please select at least one day');
      return;
    }

    // Validate that end time is exactly one hour after start time
    const [startHours] = scheduleData.startTime.split(':').map(Number);
    const [endHours] = scheduleData.endTime.split(':').map(Number);
    const expectedEndHours = (startHours + 1) % 24;
   

    setSaving(true);
    
    try {
      // Save to Firebase Realtime Database with new path and format using RFID
      const userScheduleRef = ref(database, `CNSHS-TRACKEY/schedule/${scheduleData.userRfid}`)
      
      // Convert selected days to integers (0=Monday, 1=Tuesday, etc.)
      const dayIntegers = selectedDays.map(day => convertDayToInteger(day));
      
      // Create schedule data with the specified format: user_rfid : {key,start,end,name_of_day}
      const schedulePayload = {
        key: selectedKey,
        start: scheduleData.startTime,
        end: scheduleData.endTime,
        name_of_day: dayIntegers.join(',') // Join multiple day integers with comma
      };

      // Save schedule for this user
      await set(userScheduleRef, schedulePayload);
      console.log('Schedule saved successfully to Firebase:', schedulePayload);
      
      // Update the key slot with the start time in 1400 format
      const keySlotRef = ref(database, `CNSHS-TRACKEY/keyslot/${selectedKey}`)
      const timeIn1400Format = scheduleData.startTime.replace(':', '') // Convert 14:00 to 1400
      
      await set(keySlotRef, timeIn1400Format);
      console.log(`Key slot ${selectedKey} updated with time: ${timeIn1400Format}`);
      
      alert(`Schedule saved successfully!\nKey ${selectedKey} slot updated with time: ${timeIn1400Format}`);
      handleCloseSchedule();
    } catch (err) {
      console.error('Error saving schedule to Firebase:', err);
      alert(`Error saving schedule: ${err.message}`);
    } finally {
      setSaving(false);
    }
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
               <div className="space-y-6">
                 {/* User Selection */}
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-2">
                     Select User *
                   </label>
                   {usersLoading ? (
                     <div className="flex items-center space-x-2">
                       <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                       <span className="text-sm text-gray-500">Loading users...</span>
                     </div>
                   ) : usersError ? (
                     <div className="space-y-2">
                       <div className="text-red-600 text-sm">{usersError}</div>
                       <div className="text-yellow-600 text-xs bg-yellow-50 p-2 rounded">
                         ⚠️ Using fallback users for development. Check console for details.
                       </div>
                     </div>
                   ) : (
                     <select
                       value={scheduleData.userRfid}
                       onChange={(e) => handleScheduleChange('userRfid', e.target.value)}
                       className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                     >
                       <option value="">Select a user</option>
                       {users.map((user) => (
                         <option key={user.id} value={user.rfid || user.id}>
                           {user.name} {user.rfid ? `(RFID: ${user.rfid})` : '(No RFID)'}
                         </option>
                       ))}
                     </select>
                   )}
                 </div>

                 {/* Days Selection */}
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-3">
                     Select Days *
                   </label>
                   <div className="grid grid-cols-2 gap-3">
                     {Object.entries(scheduleData.days).map(([day, enabled]) => (
                       <label key={day} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                         <input
                           type="checkbox"
                           checked={enabled}
                           onChange={() => handleScheduleChange('days', day)}
                           className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                         />
                         <span className="text-sm font-medium text-gray-700 capitalize">{day}</span>
                       </label>
                     ))}
                   </div>
                 </div>

                 {/* Time Selection */}
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-3">
                     Time Range (Military Time - 24 Hour Format)
                   </label>
                   <div className="flex items-center space-x-4">
                     <div className="flex-1">
                       <label className="block text-xs text-gray-500 mb-1">Start Time</label>
                       <select
                         value={scheduleData.startTime}
                         onChange={(e) => handleScheduleChange('startTime', e.target.value)}
                         className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                       >
                         {Array.from({ length: 24 }, (_, i) => {
                           const hour = i.toString().padStart(2, '0');
                           const militaryTime = `${hour}:00`;
                           const displayTime = convertTo12Hour(militaryTime);
                           return (
                             <option key={hour} value={militaryTime}>
                               {hour}:00 ({displayTime})
                             </option>
                           );
                         })}
                       </select>
                       <div className="text-xs text-gray-400 mt-1">
                         End time automatically set to 1 hour later
                       </div>
                     </div>
                     <div className="flex-1">
                       <label className="block text-xs text-gray-500 mb-1">End Time</label>
                       <select
                         value={scheduleData.endTime}
                         onChange={(e) => handleScheduleChange('endTime', e.target.value)}
                         className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                       >
                         {Array.from({ length: 24 }, (_, i) => {
                           const hour = i.toString().padStart(2, '0');
                           const militaryTime = `${hour}:00`;
                           const displayTime = convertTo12Hour(militaryTime);
                           return (
                             <option key={hour} value={militaryTime}>
                               {hour}:00 ({displayTime})
                             </option>
                           );
                         })}
                       </select>
                       <div className="text-xs text-gray-400 mt-1">
                         Duration: 1 hour
                       </div>
                     </div>
                   </div>
                   <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                     <div className="text-sm text-blue-800">
                       <strong>Selected Time:</strong>                          ({convertTo12Hour(scheduleData.startTime)} - {convertTo12Hour(scheduleData.endTime)})

                       <span className="ml-2 text-xs text-blue-600">
                       </span>
                     </div>
                   </div>
                 </div>
               </div>
             </div>

             {/* Footer */}
             <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
               <button
                 onClick={handleCloseSchedule}
                 disabled={saving}
                 className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
               >
                 Cancel
               </button>
               <button
                 onClick={handleSaveSchedule}
                 disabled={saving}
                 className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
               >
                 {saving && (
                   <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                 )}
                 <span>{saving ? 'Saving...' : 'Save Schedule'}</span>
               </button>
             </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Schedule
