import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ref, onValue, off, set } from 'firebase/database'
import { database } from '../../../../firebase'
import Sidebar from '../components/Sidebar'
import DashboardHome from '../components/Dashboard'
import KeysTracking from '../components/KeysTracking'
import UsersManagement from '../components/UsersManagement'
import EmergencyUnlock from '../components/EmergencyUnlock'
import ManageRegisteredRFID from '../components/ManageRegisteredRFID'
import Schedule from './Schedule'
import About from './About'
import DashboardHeader from '../components/DashboardHeader'
import { logSystemAction, logSecurityAction } from '../utils/logger'

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [showIntruderAlert, setShowIntruderAlert] = useState(false)
  const navigate = useNavigate()

  // Log system startup
  useEffect(() => {
    logSystemAction(
      'System Access',
      'Trackey dashboard accessed and initialized',
      'Admin'
    )
  }, [])

  // Listen to intruder alert from Firebase
  useEffect(() => {
    const intruderRef = ref(database, 'CNSHS-TRACKEY/is_intruder')
    
    const unsubscribe = onValue(
      intruderRef,
      (snapshot) => {
        const isIntruder = snapshot.val()
        if (isIntruder === true) {
          setShowIntruderAlert(true)
        } else {
          setShowIntruderAlert(false)
        }
      },
      (error) => {
        console.error('Error listening to intruder alert:', error)
      }
    )

    return () => {
      off(intruderRef, 'value', unsubscribe)
    }
  }, [])

  const handleLogout = () => {
    setShowLogoutConfirm(true)
  }

  const confirmLogout = () => {
    // Log logout
    logSystemAction(
      'System Logout',
      'User logged out of the Trackey system',
      'Admin'
    )
    localStorage.removeItem('isAuthenticated')
    navigate('/trackey')
  }

  const cancelLogout = () => {
    setShowLogoutConfirm(false)
  }

  const handleAcknowledgeIntruderAlert = async () => {
    try {
      // Set Firebase value to false
      const intruderRef = ref(database, 'CNSHS-TRACKEY/is_intruder')
      await set(intruderRef, false)
      
      // Log the acknowledgment as a security event
      await logSecurityAction(
        'Intruder Alert Acknowledged',
        'Intruder alert has been acknowledged and reset by administrator',
        'Admin'
      )
      
      // Close the modal (will also be closed automatically by the listener when Firebase updates)
      setShowIntruderAlert(false)
    } catch (error) {
      console.error('Error acknowledging intruder alert:', error)
      // Still close the modal even if there's an error
      setShowIntruderAlert(false)
    }
  }


  const renderContent = () => {
    const content = (() => {
      switch (activeTab) {
        case 'dashboard':
          return <DashboardHome />
        case 'keys-tracking':
          return <KeysTracking />
        case 'users-management':
          return <UsersManagement />
        case 'manage-keys':
          return <ManageRegisteredRFID />
        case 'schedule':
          return <Schedule />
        case 'system-logs':
          return (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">System Logs</h2>
                <p className="text-gray-600 mt-1">View system activity and audit logs</p>
              </div>
              <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">System Logs</h3>
                  <p className="text-gray-600">Monitor system activity, user actions, and security events.</p>
                </div>
              </div>
            </div>
          )
        case 'emergency-unlock':
          return <EmergencyUnlock />
        case 'about':
          return <About />
        default:
          return null
      }
    })()

    return (
      <div className="space-y-6">
        {activeTab !== 'dashboard' && <DashboardHeader />}
        {content}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar */}
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          onLogout={handleLogout} 
        />

        {/* Main Content */}
        <div className="flex-1 p-8 overflow-y-auto">
          {renderContent()}
        </div>
      </div>

      {/* Logout Confirmation Dialog */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Confirm Logout</h3>
              <p className="text-gray-600 mb-6">Are you sure you want to logout? You will need to sign in again to access the dashboard.</p>
              <div className="flex space-x-3">
                <button
                  onClick={cancelLogout}
                  className="flex-1 px-4 py-3 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmLogout}
                  className="flex-1 px-4 py-3 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Intruder Alert Modal */}
      {showIntruderAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[100] p-4 animate-pulse">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full mx-4 border-4 border-red-500 animate-bounce">
            <div className="text-center">
              <div className="w-24 h-24 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h2 className="text-4xl font-bold text-red-600 mb-4 animate-pulse">INTRUDER ALERT</h2>
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-6">
                <p className="text-lg text-red-800 font-semibold mb-2">⚠️ SECURITY BREACH DETECTED ⚠️</p>
                <p className="text-gray-700">An unauthorized access attempt has been detected. Please take immediate security measures.</p>
              </div>
              <button
                onClick={handleAcknowledgeIntruderAlert}
                className="px-8 py-3 text-lg font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 shadow-lg"
              >
                Acknowledge Alert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
