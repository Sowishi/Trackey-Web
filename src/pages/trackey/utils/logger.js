import { ref, push, set } from 'firebase/database'
import { database } from '../../../../firebase'

/**
 * Log system events to Firebase
 * @param {string} type - Type of log (user, schedule, system, error, security)
 * @param {string} action - Brief description of the action
 * @param {string} details - Detailed description of what happened
 * @param {string} user - Optional user who performed the action
 * @param {object} metadata - Optional additional data
 */
export const logSystemEvent = async (type, action, details, user = null, metadata = {}) => {
  try {
    const logsRef = ref(database, 'CNSHS-TRACKEY/logs')
    const newLogRef = push(logsRef)
    
    const logEntry = {
      type,
      action,
      details,
      user,
      timestamp: new Date().toISOString(),
      metadata,
      id: newLogRef.key
    }
    
    await set(newLogRef, logEntry)
    console.log('System event logged:', logEntry)
    
    return logEntry
  } catch (error) {
    console.error('Failed to log system event:', error)
    // Don't throw error to prevent breaking the main functionality
    return null
  }
}

/**
 * Log user-related actions
 */
export const logUserAction = (action, details, user = null, metadata = {}) => {
  return logSystemEvent('user', action, details, user, metadata)
}

/**
 * Log schedule-related actions
 */
export const logScheduleAction = (action, details, user = null, metadata = {}) => {
  return logSystemEvent('schedule', action, details, user, metadata)
}

/**
 * Log system events
 */
export const logSystemAction = (action, details, user = null, metadata = {}) => {
  return logSystemEvent('system', action, details, user, metadata)
}

/**
 * Log security events
 */
export const logSecurityAction = (action, details, user = null, metadata = {}) => {
  return logSystemEvent('security', action, details, user, metadata)
}

/**
 * Log error events
 */
export const logErrorAction = (action, details, user = null, metadata = {}) => {
  return logSystemEvent('error', action, details, user, metadata)
}

/**
 * Log user management events
 */
export const logUserManagementAction = (action, details, user = null, metadata = {}) => {
  return logSystemEvent('user-management', action, details, user, metadata)
}

// Pre-defined log templates for common actions
export const LOG_TEMPLATES = {
  USER_CREATED: (userName, createdBy) => ({
    type: 'user-management',
    action: 'User Created',
    details: `New user "${userName}" was created in the system`,
    user: createdBy
  }),
  
  USER_UPDATED: (userName, updatedBy) => ({
    type: 'user-management',
    action: 'User Updated',
    details: `User "${userName}" information was updated`,
    user: updatedBy
  }),
  
  USER_DELETED: (userName, deletedBy) => ({
    type: 'user-management',
    action: 'User Deleted',
    details: `User "${userName}" was removed from the system`,
    user: deletedBy
  }),
  
  SCHEDULE_CREATED: (keyNumber, userName, days, timeRange, createdBy) => ({
    type: 'schedule',
    action: 'Schedule Created',
    details: `Schedule created for Key ${keyNumber} - User: ${userName}, Days: ${days}, Time: ${timeRange}`,
    user: createdBy
  }),
  
  SCHEDULE_DELETED: (keyNumber, userName, deletedBy) => ({
    type: 'schedule',
    action: 'Schedule Deleted',
    details: `Schedule deleted for Key ${keyNumber} - User: ${userName}`,
    user: deletedBy
  }),
  
  EMERGENCY_UNLOCK: (keyNumber, unlockedBy) => ({
    type: 'emergency',
    action: 'Emergency Unlock',
    details: `Emergency unlock performed for Key ${keyNumber}`,
    user: unlockedBy
  }),
  
  RFID_REGISTERED: (rfidValue, registeredBy) => ({
    type: 'system',
    action: 'RFID Registered',
    details: `New RFID card registered: ${rfidValue}`,
    user: registeredBy
  }),
  
  SYSTEM_LOGIN: (user) => ({
    type: 'security',
    action: 'System Login',
    details: `User logged into the system`,
    user: user
  }),
  
  SYSTEM_LOGOUT: (user) => ({
    type: 'security',
    action: 'System Logout',
    details: `User logged out of the system`,
    user: user
  })
}

/**
 * Quick logging functions using templates
 */
export const quickLog = {
  userCreated: (userName, createdBy = 'System') => {
    const template = LOG_TEMPLATES.USER_CREATED(userName, createdBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  userUpdated: (userName, updatedBy = 'System') => {
    const template = LOG_TEMPLATES.USER_UPDATED(userName, updatedBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  userDeleted: (userName, deletedBy = 'System') => {
    const template = LOG_TEMPLATES.USER_DELETED(userName, deletedBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  scheduleCreated: (keyNumber, userName, days, timeRange, createdBy = 'System') => {
    const template = LOG_TEMPLATES.SCHEDULE_CREATED(keyNumber, userName, days, timeRange, createdBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  scheduleDeleted: (keyNumber, userName, deletedBy = 'System') => {
    const template = LOG_TEMPLATES.SCHEDULE_DELETED(keyNumber, userName, deletedBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  emergencyUnlock: (keyNumber, unlockedBy = 'System') => {
    const template = LOG_TEMPLATES.EMERGENCY_UNLOCK(keyNumber, unlockedBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  rfidRegistered: (rfidValue, registeredBy = 'System') => {
    const template = LOG_TEMPLATES.RFID_REGISTERED(rfidValue, registeredBy)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  systemLogin: (user = 'Unknown User') => {
    const template = LOG_TEMPLATES.SYSTEM_LOGIN(user)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  },
  
  systemLogout: (user = 'Unknown User') => {
    const template = LOG_TEMPLATES.SYSTEM_LOGOUT(user)
    return logSystemEvent(template.type, template.action, template.details, template.user)
  }
}
