import { useState, useEffect } from 'react'
import { database } from '../../../../firebase'
import { ref, push, set, remove, onValue, off, update, get } from 'firebase/database'

const UsersManagement = () => {
  const [users, setUsers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    position: '',
    gender: '',
    password: '',
    rfid: ''
  })
  const [rfidEnrollMode, setRfidEnrollMode] = useState(false)
  const [rfidLoading, setRfidLoading] = useState(false)
  const [capturedRfid, setCapturedRfid] = useState(null)

  // Firebase database references
  const usersRef = ref(database, 'trackey/users')
  const rfidRef = ref(database, 'CNSHS-TRACKEY/RFID')
  const rfidListRef = ref(database, 'CNSHS-TRACKEY/RFID/rfidList')

  const positions = [
    'Prof 1',
    'Prof 2', 
    'Prof 3',
    'Prof 4',
    'Prof 5',
    'Assoc Prof 1',
    'Assoc Prof 2',
    'Assoc Prof 3',
    'Assoc Prof 4',
    'Assoc Prof 5',
    'Asst Prof 1',
    'Asst Prof 2',
    'Asst Prof 3',
    'Asst Prof 4',
    'Asst Prof 5',
    'Instructor 1',
    'Instructor 2',
    'Instructor 3',
    'Instructor 4',
    'Instructor 5',
    'Admin',
    'Staff'
  ]

  const genders = ['Male', 'Female', 'Other']

  // Load users from Firebase on component mount
  useEffect(() => {
    setLoading(true)
    setError(null)
    
    const unsubscribe = onValue(usersRef, (snapshot) => {
      try {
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
      } catch (err) {
        console.error('Error loading users:', err)
        setError('Failed to load users')
        setLoading(false)
      }
    }, (error) => {
      console.error('Firebase error:', error)
      setError('Failed to connect to database')
      setLoading(false)
    })

    // Cleanup subscription on unmount
    return () => {
      off(usersRef, 'value', unsubscribe)
    }
  }, [])

  // RFID enrollment listener
  useEffect(() => {
    if (!rfidEnrollMode) return

    const unsubscribe = onValue(rfidRef, (snapshot) => {
      const data = snapshot.val()
      if (data && data.is_enroll === true && data.val && data.val !== '') {
        setCapturedRfid(data.val)
        setRfidLoading(false)
        
        // Update form data with captured RFID
        setFormData(prev => ({
          ...prev,
          rfid: data.val
        }))
      }
    })

    return () => {
      off(rfidRef, 'value', unsubscribe)
    }
  }, [rfidEnrollMode])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleRfidEnroll = async () => {
    setRfidEnrollMode(true)
    setRfidLoading(true)
    setCapturedRfid(null)
    
    try {
      // Set is_enroll to true to start listening for RFID
      await update(rfidRef, {
        is_enroll: true,
        val: ''
      })
    } catch (err) {
      console.error('Error starting RFID enrollment:', err)
      setError('Failed to start RFID enrollment')
      setRfidEnrollMode(false)
      setRfidLoading(false)
    }
  }

  const handleRfidCancel = () => {
    setRfidEnrollMode(false)
    setRfidLoading(false)
    setCapturedRfid(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    
    // Validate RFID is required for new users
    if (!editingUser && !formData.rfid) {
      setError('RFID is required for user registration')
      setLoading(false)
      return
    }
    
    try {
      if (editingUser) {
        // Update existing user
        const userRef = ref(database, `trackey/users/${editingUser.id}`)
        await set(userRef, formData)
      } else {
        // Add new user
        const newUserRef = push(usersRef)
        await set(newUserRef, formData)
        
        // Add RFID to rfidList if provided
        if (formData.rfid) {
          // Get current rfidList to determine next index
          const snapshot = await get(rfidListRef)
          const data = snapshot.val()
          const currentLength = data ? Object.keys(data).length : 0
          const nextIndex = currentLength
          
          // Add RFID value at the next index
          const updates = {}
          updates[`${nextIndex}`] = formData.rfid
          await update(rfidListRef, updates)
        }
      }
      
      // Reset RFID enrollment mode and val
      if (rfidEnrollMode) {
        await update(rfidRef, {
          is_enroll: false,
          val: ''
        })
      }
      
      resetForm()
    } catch (err) {
      console.error('Error saving user:', err)
      setError('Failed to save user')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (user) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      position: user.position,
      gender: user.gender,
      password: user.password,
      rfid: user.rfid || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      setLoading(true)
      setError(null)
      
      try {
        const userRef = ref(database, `trackey/users/${userId}`)
        await remove(userRef)
      } catch (err) {
        console.error('Error deleting user:', err)
        setError('Failed to delete user')
        setLoading(false)
      }
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      position: '',
      gender: '',
      password: '',
      rfid: ''
    })
    setEditingUser(null)
    setShowModal(false)
    setRfidEnrollMode(false)
    setRfidLoading(false)
    setCapturedRfid(null)
  }

  const handleAddNew = () => {
    resetForm()
    setShowModal(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Users Management</h2>
          <p className="text-gray-600 mt-1">Manage system users and their access</p>
        </div>
        <button
          onClick={handleAddNew}
          disabled={loading}
          className="bg-red-500 hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>Add New User</span>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-xl">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-xl">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-xl">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Positions</p>
              <p className="text-2xl font-bold text-gray-900">{new Set(users.map(u => u.position)).size}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">All Users</h3>
        </div>
        
        {loading ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Loading users...</h3>
            <p className="text-gray-600">Please wait while we fetch the data.</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-600 mb-4">Get started by adding your first user.</p>
            <button
              onClick={handleAddNew}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Add First User
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">RFID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-red-600">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {user.position}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.gender}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.rfid ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 font-mono">
                          {user.rfid}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                          No RFID
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(user)}
                          disabled={loading}
                          className="text-indigo-600 hover:text-indigo-900 disabled:text-gray-400 disabled:cursor-not-allowed"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          disabled={loading}
                          className="text-red-600 hover:text-red-900 disabled:text-gray-400 disabled:cursor-not-allowed"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h3>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Position</label>
                <select
                  name="position"
                  value={formData.position}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                >
                  <option value="">Select position</option>
                  {positions.map((position) => (
                    <option key={position} value={position}>{position}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                >
                  <option value="">Select gender</option>
                  {genders.map((gender) => (
                    <option key={gender} value={gender}>{gender}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  placeholder="Enter password"
                />
              </div>

              {/* RFID Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  RFID {!editingUser && <span className="text-red-500">*</span>}
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    name="rfid"
                    value={formData.rfid}
                    onChange={handleInputChange}
                    required={!editingUser}
                    disabled={rfidEnrollMode}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder={rfidEnrollMode ? "Tap your RFID card..." : "Enter RFID or use Register RFID button"}
                  />
                  {!editingUser && (
                    <button
                      type="button"
                      onClick={rfidEnrollMode ? handleRfidCancel : handleRfidEnroll}
                      disabled={loading}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                        rfidEnrollMode
                          ? 'bg-gray-500 hover:bg-gray-600 text-white'
                          : 'bg-blue-500 hover:bg-blue-600 text-white'
                      } disabled:bg-gray-400 disabled:cursor-not-allowed`}
                    >
                      {rfidEnrollMode ? 'Cancel' : 'Register RFID'}
                    </button>
                  )}
                </div>
                
                {/* RFID Loading State */}
                {rfidEnrollMode && rfidLoading && (
                  <div className="mt-2 flex items-center space-x-2 text-blue-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span className="text-sm">Tap your RFID card...</span>
                  </div>
                )}
                
                {/* RFID Captured State */}
                {rfidEnrollMode && capturedRfid && (
                  <div className="mt-2 flex items-center space-x-2 text-green-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm">RFID captured: {capturedRfid}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center space-x-2"
                >
                  {loading && (
                    <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  )}
                  <span>{editingUser ? 'Update User' : 'Add User'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default UsersManagement
