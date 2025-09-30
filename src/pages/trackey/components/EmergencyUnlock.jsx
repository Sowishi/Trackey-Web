import { useState, useEffect } from 'react'
import { database } from '../../../../firebase'
import { ref, set, onValue, off } from 'firebase/database'
import { quickLog } from '../utils/logger'

const EmergencyUnlock = () => {
  const [keysData, setKeysData] = useState({})
  const [unlockingSlots, setUnlockingSlots] = useState({})
  const [confirmingSlot, setConfirmingSlot] = useState(null)
  const [error, setError] = useState(null)
  const [unlockingMainDoor, setUnlockingMainDoor] = useState(false)
  const [confirmingMainDoor, setConfirmingMainDoor] = useState(false)

  // Firebase database reference for keys data
  const keysRef = ref(database, 'CNSHS-TRACKEY/keys')
  const mainDoorRef = ref(database, 'CNSHS-TRACKEY/RFID/is_unlock')

  // Listen to Firebase for keys data
  useEffect(() => {
    const unsubscribe = onValue(keysRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setKeysData(data)
      }
    }, (error) => {
      console.error('Firebase error:', error)
      setError('Failed to connect to database')
    })

    return () => {
      off(keysRef, 'value', unsubscribe)
    }
  }, [])


  const handleUnlockSlot = (slotNumber) => {
    setConfirmingSlot(slotNumber)
  }

  const handleConfirmUnlock = async () => {
    if (!confirmingSlot) return
    
    setUnlockingSlots(prev => ({ ...prev, [confirmingSlot]: true }))
    setError(null)
    
    try {
      // Set the specific key slot to true for unlock
      const keySlotRef = ref(database, `CNSHS-TRACKEY/keyslot/${confirmingSlot}`)
      await set(keySlotRef, true)
      
      // Log emergency unlock action for specific slot
      await quickLog.emergencyUnlock(`Key Slot ${confirmingSlot}`, 'Admin')
      
      setConfirmingSlot(null)
    } catch (err) {
      console.error('Error unlocking slot:', err)
      setError(`Failed to unlock Key Slot ${confirmingSlot}`)
    } finally {
      setUnlockingSlots(prev => ({ ...prev, [confirmingSlot]: false }))
    }
  }

  const handleCancelUnlock = () => {
    setConfirmingSlot(null)
  }

  const handleUnlockMainDoor = () => {
    setConfirmingMainDoor(true)
  }

  const handleConfirmMainDoorUnlock = async () => {
    setUnlockingMainDoor(true)
    setError(null)
    
    try {
      await set(mainDoorRef, true)
      setConfirmingMainDoor(false)
      
      // Log main door emergency unlock action
      await quickLog.emergencyUnlock('Main Door', 'Admin')
      
      alert('Main door has been unlocked successfully!')
    } catch (err) {
      console.error('Error unlocking main door:', err)
      setError('Failed to unlock main door')
    } finally {
      setUnlockingMainDoor(false)
    }
  }

  const handleCancelMainDoorUnlock = () => {
    setConfirmingMainDoor(false)
  }

  const getKeyStatus = (slotKey) => {
    const deviceId = keysData[slotKey]
    if (!deviceId || deviceId === 0 || deviceId === null) {
      return { status: 'No Device', color: 'gray', bgColor: 'bg-gray-100', textColor: 'text-gray-600' }
    }
    return { status: 'Active', color: 'green', bgColor: 'bg-green-100', textColor: 'text-green-600' }
  }

  const renderKeyCard = (keyNumber) => {
    const slotKey = `slot${keyNumber}`
    const keyStatus = getKeyStatus(slotKey)
    const deviceId = keysData[slotKey]
    const isUnlocking = unlockingSlots[keyNumber]

    const hasDevice = deviceId && deviceId !== 0 && deviceId !== null

    return (
      <div key={keyNumber} className={`rounded-xl shadow-lg border p-6 transition-all duration-300 ${
        hasDevice 
          ? 'bg-white border-gray-200 hover:shadow-xl' 
          : 'bg-gray-50 border-gray-300 opacity-60'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md ${
              hasDevice ? 'bg-red-500' : 'bg-gray-400'
            }`}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1721 9z" />
              </svg>
            </div>
            <div>
              <h3 className={`text-lg font-bold ${hasDevice ? 'text-gray-900' : 'text-gray-500'}`}>Key {keyNumber}</h3>
              <p className="text-sm text-gray-500">Slot {keyNumber}</p>
            </div>
          </div>
          
          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${keyStatus.bgColor} ${keyStatus.textColor}`}>
            {keyStatus.status}
          </div>
        </div>

        <div className="space-y-3 mb-4">
          <div className="flex justify-between items-center">
            <span className={`text-sm ${hasDevice ? 'text-gray-600' : 'text-gray-400'}`}>Device ID:</span>
            <span className={`text-sm font-medium ${hasDevice ? 'text-gray-900' : 'text-gray-500'}`}>
              {deviceId || 'Not Assigned'}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className={`text-sm ${hasDevice ? 'text-gray-600' : 'text-gray-400'}`}>Status:</span>
            <span className={`text-sm font-medium ${keyStatus.textColor}`}>
              {keyStatus.status}
            </span>
          </div>
        </div>

        <div className={`pt-4 border-t ${hasDevice ? 'border-gray-100' : 'border-gray-200'}`}>
          <button
            onClick={() => handleUnlockSlot(keyNumber)}
            disabled={isUnlocking || !deviceId || deviceId === 0}
            className={`w-full py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
              !deviceId || deviceId === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : isUnlocking
                ? 'bg-yellow-500 text-white cursor-not-allowed'
                : 'bg-red-500 hover:bg-red-600 text-white shadow-md hover:shadow-lg focus:ring-red-500'
            }`}
          >
            {isUnlocking ? (
              <div className="flex items-center justify-center space-x-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Unlocking...</span>
              </div>
            ) : !deviceId || deviceId === 0 ? (
              'No Device'
            ) : (
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                <span>Emergency Unlock</span>
              </div>
            )}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Keys Emergency Unlock</h2>
        <p className="text-gray-600 mt-1">Emergency unlock individual key slots for critical situations</p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-red-800 font-medium">{error}</span>
          </div>
        </div>
      )}

      {/* Main Door Emergency Unlock */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg bg-red-500 shadow-red-500/25">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Main Door Emergency Unlock</h3>
              <p className="text-gray-600 mt-1">
                Unlock the main door for emergency building access
              </p>
            </div>
          </div>
          
          <div>
            <button
              onClick={handleUnlockMainDoor}
              disabled={unlockingMainDoor}
              className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-red-500 focus:ring-offset-2 shadow-lg shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {unlockingMainDoor ? (
                <div className="flex items-center space-x-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Unlocking...</span>
                </div>
              ) : (
                'UNLOCK MAIN DOOR'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Warning Notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-yellow-800 mb-1">Emergency Access Warning</h3>
            <p className="text-yellow-700 text-sm leading-relaxed">
              Emergency unlock should only be used in critical situations. Each unlock action will be logged for security audit purposes. 
              Only unlock keys that are absolutely necessary for emergency access.
            </p>
          </div>
        </div>
      </div>

      {/* Keys Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: 12 }, (_, index) => renderKeyCard(index + 1))}
      </div>

      {/* Confirmation Modal */}
      {confirmingSlot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
            <div className="text-center">
              {/* Warning Icon */}
              <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>

              {/* Modal Content */}
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Confirm Emergency Unlock</h3>
              <p className="text-gray-600 mb-2 leading-relaxed">
                You are about to perform an emergency unlock on:
              </p>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
                <p className="text-red-800 font-semibold">Key Slot {confirmingSlot}</p>
                <p className="text-red-600 text-sm">Device ID: {keysData[`slot${confirmingSlot}`] || 'Not Assigned'}</p>
              </div>
              <p className="text-gray-600 text-sm mb-8">
                This action will be logged for security audit purposes. Only proceed if this is a genuine emergency.
              </p>

              {/* Modal Buttons */}
              <div className="flex space-x-4">
                <button
                  onClick={handleCancelUnlock}
                  disabled={unlockingSlots[confirmingSlot]}
                  className="flex-1 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmUnlock}
                  disabled={unlockingSlots[confirmingSlot]}
                  className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {unlockingSlots[confirmingSlot] ? 'Unlocking...' : 'Confirm Unlock'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Door Confirmation Modal */}
      {confirmingMainDoor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
            <div className="text-center">
              {/* Warning Icon */}
              <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>

              {/* Modal Content */}
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Confirm Main Door Emergency Unlock</h3>
              <p className="text-gray-600 mb-2 leading-relaxed">
                You are about to perform an emergency unlock on:
              </p>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
                <p className="text-red-800 font-semibold">Main Building Door</p>
                <p className="text-red-600 text-sm">This will unlock the primary building entrance</p>
              </div>
              <p className="text-gray-600 text-sm mb-8">
                This action will be logged for security audit purposes. Only proceed if this is a genuine emergency requiring building access.
              </p>

              {/* Modal Buttons */}
              <div className="flex space-x-4">
                <button
                  onClick={handleCancelMainDoorUnlock}
                  disabled={unlockingMainDoor}
                  className="flex-1 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmMainDoorUnlock}
                  disabled={unlockingMainDoor}
                  className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {unlockingMainDoor ? 'Unlocking...' : 'Confirm Unlock'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmergencyUnlock