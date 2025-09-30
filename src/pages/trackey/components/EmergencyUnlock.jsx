import { useState, useEffect } from 'react'
import { database } from '../../../../firebase'
import { ref, set, onValue, off } from 'firebase/database'
import { quickLog } from '../utils/logger'

const EmergencyUnlock = () => {
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState(null)

  // Firebase database reference
  const unlockRef = ref(database, 'CNSHS-TRACKEY/RFID/is_unlock')

  // Listen to Firebase for unlock status
  useEffect(() => {
    const unsubscribe = onValue(unlockRef, (snapshot) => {
      const data = snapshot.val()
      setIsUnlocked(data === true)
    }, (error) => {
      console.error('Firebase error:', error)
      setError('Failed to connect to database')
    })

    return () => {
      off(unlockRef, 'value', unsubscribe)
    }
  }, [])

  const handleUnlock = () => {
    setIsConfirming(true)
  }

  const handleConfirm = async () => {
    setIsUpdating(true)
    setError(null)
    
    try {
      await set(unlockRef, true)
      setIsUnlocked(true)
      setIsConfirming(false)
      
      // Log emergency unlock action
      await quickLog.emergencyUnlock('All Keys', 'Admin');
    } catch (err) {
      console.error('Error updating unlock status:', err)
      setError('Failed to unlock system')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleCancel = () => {
    setIsConfirming(false)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Emergency Unlock</h2>
        <p className="text-gray-600 mt-1">Emergency access control for critical situations</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
        <div className="text-center">
          {/* Status Icon */}
          <div className={`w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center transition-colors duration-300 ${
            isUnlocked 
              ? 'bg-green-500 shadow-lg shadow-green-500/25' 
              : 'bg-red-500 shadow-lg shadow-red-500/25'
          }`}>
            {isUnlocked ? (
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
            ) : (
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            )}
          </div>

          {/* Status Text */}
          <h3 className={`text-2xl font-bold mb-2 ${isUnlocked ? 'text-green-600' : 'text-red-600'}`}>
            {isUnlocked ? 'SYSTEM UNLOCKED' : 'SYSTEM LOCKED'}
          </h3>
          <p className="text-gray-600 mb-8">
            {isUnlocked 
              ? 'Emergency access is currently active. All restrictions have been lifted.' 
              : 'System is in secure mode. Emergency unlock available for critical situations.'
            }
          </p>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-red-800 font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Main Unlock Button - Only show when system is locked */}
          {!isUnlocked && !isConfirming && (
            <button
              onClick={handleUnlock}
              disabled={isUpdating}
              className="px-12 py-4 text-xl font-bold rounded-2xl transition-colors duration-200 focus:outline-none focus:ring-4 focus:ring-offset-2 bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/25 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUpdating ? 'UNLOCKING...' : 'EMERGENCY UNLOCK'}
            </button>
          )}


          {/* System Already Unlocked Message */}
          {isUnlocked && (
            <div className="mt-8 bg-green-50 border border-green-200 rounded-xl p-6">
              <div className="flex items-center justify-center mb-2">
                <svg className="w-6 h-6 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-green-800 font-semibold">System Successfully Unlocked</span>
              </div>
              <p className="text-green-700 text-sm text-center">
                Emergency access is now active. All security restrictions have been temporarily disabled.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {isConfirming && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
            <div className="text-center">
              {/* Warning Icon */}
              <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>

              {/* Modal Content */}
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Confirm Emergency Unlock</h3>
              <p className="text-gray-600 mb-8 leading-relaxed">
                This action will unlock all system restrictions. Only use in genuine emergency situations.
              </p>

              {/* Modal Buttons */}
              <div className="flex space-x-4">
                <button
                  onClick={handleCancel}
                  disabled={isUpdating}
                  className="flex-1 px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={isUpdating}
                  className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdating ? 'UNLOCKING...' : 'Confirm Unlock'}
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
