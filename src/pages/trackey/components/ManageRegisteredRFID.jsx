import React, { useState, useEffect } from 'react'
import { ref, onValue, remove } from 'firebase/database'
import { database } from '../../../../firebase'

const ManageRegisteredRFID = () => {
  const [rfidList, setRfidList] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Function to get user name by RFID
  const getUserNameByRfid = (rfidValue) => {
    const user = users.find(u => u.rfid === rfidValue)
    return user ? user.name : 'Unassigned'
  }

  useEffect(() => {
    // Reference to the RFID list and users in Firebase
    const rfidRef = ref(database, 'CNSHS-TRACKEY/RFID/rfidList')
    const usersRef = ref(database, 'trackey/users')
    
    // Set up real-time listeners
    const unsubscribeRfid = onValue(rfidRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        // Convert object to array with keys, handling string values
        const rfidArray = Object.entries(data).map(([key, value]) => ({
          id: key,
          value: typeof value === 'string' ? value : value.value || value,
          // Add default properties for display
          ownerName: value.ownerName || 'Unknown',
          assignedTo: value.assignedTo || 'Not assigned',
          registeredAt: value.registeredAt || new Date().toISOString(),
          status: value.status || 'active'
        }))
        setRfidList(rfidArray)
      } else {
        setRfidList([])
      }
    }, (error) => {
      console.error('Error fetching RFID data:', error)
    })

    const unsubscribeUsers = onValue(usersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        // Convert Firebase object to array with keys
        const usersArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }))
        setUsers(usersArray)
      } else {
        setUsers([])
      }
      setLoading(false)
    }, (error) => {
      console.error('Error fetching users data:', error)
      setLoading(false)
    })

    // Cleanup listeners on component unmount
    return () => {
      unsubscribeRfid()
      unsubscribeUsers()
    }
  }, [])

  const handleDelete = async (rfidId, rfidData) => {
    setDeleting(true)
    try {
      const rfidRef = ref(database, `CNSHS-TRACKEY/RFID/rfidList/${rfidId}`)
      await remove(rfidRef)
      setDeleteConfirm(null)
    } catch (error) {
      console.error('Error deleting RFID:', error)
      alert('Failed to delete RFID. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const confirmDelete = (rfidId, rfidData) => {
    setDeleteConfirm({ id: rfidId, data: rfidData })
  }

  const cancelDelete = () => {
    setDeleteConfirm(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Manage Registered RFID</h1>
        <p className="text-gray-600">View and manage all registered RFID cards in the system</p>
      </div>

      {rfidList.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No RFID cards found</h3>
          <p className="text-gray-500">There are currently no registered RFID cards in the system.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Registered RFID Cards ({rfidList.length})</h2>
          </div>
          
          <div className="divide-y divide-gray-200">
            {rfidList.map((rfid) => (
              <div key={rfid.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                      </div>
                       <div>
                         <h3 className="text-sm font-medium text-gray-900">
                           RFID Value: {rfid.value}
                         </h3>
                         <p className="text-sm text-gray-600 mt-1">
                           <span className="font-medium">Holder:</span> {getUserNameByRfid(rfid.value)}
                         </p>
                       </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => confirmDelete(rfid.id, rfid)}
                      className="inline-flex items-center px-3 py-2 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-4">Delete RFID Card</h3>
              <div className="mt-2 px-7 py-3">
                 <p className="text-sm text-gray-500">
                   Are you sure you want to delete RFID card <strong>{deleteConfirm.data.value}</strong>?
                   <br />
                   <span className="text-sm text-gray-600 mt-1">
                     <span className="font-medium">Holder:</span> {getUserNameByRfid(deleteConfirm.data.value)}
                   </span>
                   <br />
                   <span className="text-xs text-gray-400">(ID: {deleteConfirm.id})</span>
                 </p>
                <p className="text-sm text-red-600 mt-2">
                  This action cannot be undone.
                </p>
              </div>
              <div className="items-center px-4 py-3">
                <button
                  onClick={() => handleDelete(deleteConfirm.id, deleteConfirm.data)}
                  disabled={deleting}
                  className="px-4 py-2 bg-red-500 text-white text-base font-medium rounded-md w-24 mr-2 shadow-sm hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
                <button
                  onClick={cancelDelete}
                  disabled={deleting}
                  className="px-4 py-2 bg-gray-300 text-gray-800 text-base font-medium rounded-md w-24 shadow-sm hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageRegisteredRFID
