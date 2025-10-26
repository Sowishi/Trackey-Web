import { useState, useEffect } from 'react'
import { ref, onValue, off, push, set } from 'firebase/database'
import { database } from '../../../../firebase'
import { quickLog } from '../utils/logger'
import * as XLSX from 'xlsx'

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
    currentHolderName: '',
    rfid: '',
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
  const [showViewScheduleModal, setShowViewScheduleModal] = useState(false)
  const [viewingKeySchedules, setViewingKeySchedules] = useState([])
  const [viewingKeyNumber, setViewingKeyNumber] = useState(null)
  const [loadingSchedules, setLoadingSchedules] = useState(false)
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false)
  const [scheduleToDelete, setScheduleToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [keyNames, setKeyNames] = useState({})
  const [showCsvImportModal, setShowCsvImportModal] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [csvFileName, setCsvFileName] = useState('')
  const [selectedUser, setSelectedUser] = useState('')
  const [excelData, setExcelData] = useState([])
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [parsingError, setParsingError] = useState('')
  const [isParsing, setIsParsing] = useState(false)
  const [importResults, setImportResults] = useState([])
  const [isImporting, setIsImporting] = useState(false)
  const [showImportResults, setShowImportResults] = useState(false)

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

  // Convert integers back to day names (0=Monday, 1=Tuesday, etc.)
  const convertIntegerToDay = (dayInteger) => {
    const dayMap = {
      0: 'Monday',
      1: 'Tuesday', 
      2: 'Wednesday',
      3: 'Thursday',
      4: 'Friday',
      5: 'Saturday',
      6: 'Sunday'
    };
    return dayMap[dayInteger] || 'Unknown';
  }

  // Convert time from integer 1900 format to 19:00 format
  const formatTimeFromStorage = (timeValue) => {
    if (!timeValue) return timeValue;
    const timeString = timeValue.toString().padStart(4, '0'); // Ensure 4 digits
    return `${timeString.substring(0, 2)}:${timeString.substring(2, 4)}`;
  }

  // Parse Excel file and extract schedule data
  const parseExcelFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          if (jsonData.length < 2) {
            reject(new Error('Excel file must have at least a header row and one data row'));
            return;
          }

          // Get headers and find column indices
          const headers = jsonData[0].map(h => h ? h.toString().toLowerCase().trim() : '');
          const startTimeIndex = headers.findIndex(h => h.includes('start') && h.includes('time'));
          const endTimeIndex = headers.findIndex(h => h.includes('end') && h.includes('time'));
          const daysIndex = headers.findIndex(h => h.includes('repeat') || h.includes('day'));
          const roomIndex = headers.findIndex(h => h.includes('room') || h.includes('slot') || h.includes('key'));

          if (startTimeIndex === -1 || endTimeIndex === -1 || daysIndex === -1 || roomIndex === -1) {
            reject(new Error('Excel file must contain columns: Start Time, End Time, Repeating Days, and Room/Slot'));
            return;
          }

          // Parse data rows
          const parsedData = [];
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || row.every(cell => !cell)) continue; // Skip empty rows

            const startTime = row[startTimeIndex] ? row[startTimeIndex].toString().trim() : '';
            const endTime = row[endTimeIndex] ? row[endTimeIndex].toString().trim() : '';
            const days = row[daysIndex] ? row[daysIndex].toString().trim() : '';
            const room = row[roomIndex] ? row[roomIndex].toString().trim() : '';

            if (startTime && endTime && days && room) {
              parsedData.push({
                startTime: parseTime(startTime),
                endTime: parseTime(endTime),
                days: parseDays(days),
                room: room,
                originalRow: i + 1
              });
            }
          }

          if (parsedData.length === 0) {
            reject(new Error('No valid schedule data found in Excel file'));
            return;
          }

          resolve(parsedData);
        } catch (error) {
          reject(new Error(`Error parsing Excel file: ${error.message}`));
        }
      };
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsArrayBuffer(file);
    });
  };

  // Parse time string to 24-hour format
  const parseTime = (timeStr) => {
    if (!timeStr) return null;
    
    // Handle various time formats
    let time = timeStr.toString().trim();
    
    // If it's already in HH:MM format
    if (/^\d{1,2}:\d{2}$/.test(time)) {
      const [hours, minutes] = time.split(':').map(Number);
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      }
    }
    
    // Handle 12-hour format with AM/PM
    const ampmMatch = time.match(/^(\d{1,2}):?(\d{0,2})\s*(AM|PM)$/i);
    if (ampmMatch) {
      let hours = parseInt(ampmMatch[1]);
      const minutes = ampmMatch[2] ? parseInt(ampmMatch[2]) : 0;
      const period = ampmMatch[3].toUpperCase();
      
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      }
    }
    
    // Handle Excel time format (decimal)
    if (!isNaN(time) && parseFloat(time) < 1) {
      const totalMinutes = Math.round(parseFloat(time) * 24 * 60);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
    
    throw new Error(`Invalid time format: ${timeStr}`);
  };

  // Parse days string to array of day names
  const parseDays = (daysStr) => {
    if (!daysStr) return [];
    
    const dayMap = {
      'm': 'monday',
      'mon': 'monday',
      'monday': 'monday',
      't': 'tuesday',
      'tue': 'tuesday',
      'tues': 'tuesday',
      'tuesday': 'tuesday',
      'w': 'wednesday',
      'wed': 'wednesday',
      'wednesday': 'wednesday',
      'th': 'thursday',
      'thu': 'thursday',
      'thur': 'thursday',
      'thurs': 'thursday',
      'thursday': 'thursday',
      'f': 'friday',
      'fri': 'friday',
      'friday': 'friday',
      's': 'saturday',
      'sat': 'saturday',
      'saturday': 'saturday',
      'su': 'sunday',
      'sun': 'sunday',
      'sunday': 'sunday'
    };
    
    const days = daysStr.toString().toLowerCase().split(/[\s,]+/).filter(d => d.trim());
    const parsedDays = [];
    
    for (const day of days) {
      const normalizedDay = day.trim();
      if (dayMap[normalizedDay]) {
        parsedDays.push(dayMap[normalizedDay]);
      }
    }
    
    return parsedDays;
  };

  // Handle Excel file upload
  const handleExcelUpload = async (file) => {
    setIsParsing(true);
    setParsingError('');
    
    try {
      const data = await parseExcelFile(file);
      setExcelData(data);
      setShowPreviewModal(true);
    } catch (error) {
      setParsingError(error.message);
    } finally {
      setIsParsing(false);
    }
  };

  // Find key number by room/slot name
  const findKeyNumber = (roomSlotName) => {
    if (!roomSlotName) return null;
    
    const name = roomSlotName.toString().toLowerCase().trim();
    
    // Check if it's a direct key number (e.g., "Key 1", "1", "Key1")
    const keyMatch = name.match(/key\s*(\d+)|^(\d+)$/);
    if (keyMatch) {
      const keyNum = parseInt(keyMatch[1] || keyMatch[2]);
      if (keyNum >= 1 && keyNum <= 12) {
        return keyNum;
      }
    }
    
    // Check if it matches any key names
    for (let i = 1; i <= 12; i++) {
      const keyName = keyNames[`key${i}`];
      if (keyName && keyName.toLowerCase().trim() === name) {
        return i;
      }
    }
    
    // Check if it matches slot names (e.g., "Room 1", "Slot 1")
    const slotMatch = name.match(/(room|slot)\s*(\d+)/);
    if (slotMatch) {
      const slotNum = parseInt(slotMatch[2]);
      if (slotNum >= 1 && slotNum <= 12) {
        return slotNum;
      }
    }
    
    return null;
  };

  // Check for schedule overlaps
  const checkScheduleOverlap = async (keyNumber, startTime, endTime, days) => {
    try {
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedules');
      const snapshot = await new Promise((resolve, reject) => {
        onValue(schedulesRef, resolve, reject, { onlyOnce: true });
      });
      
      const data = snapshot.val();
      if (!data) return { hasOverlap: false, conflicts: [] };
      
      const conflicts = [];
      const startMinutes = timeToMinutes(startTime);
      const endMinutes = timeToMinutes(endTime);
      
      // Convert days to integers for comparison
      const dayIntegers = days.map(day => convertDayToInteger(day));
      
      Object.entries(data).forEach(([userRfid, userSchedules]) => {
        if (userSchedules) {
          // Handle both old format (single schedule) and new format (multiple schedules)
          const schedules = Array.isArray(userSchedules) 
            ? userSchedules 
            : Object.values(userSchedules);
          
          schedules.forEach(schedule => {
            if (schedule && schedule.key === keyNumber) {
              const existingDays = schedule.name_of_day.split(',').map(d => parseInt(d.trim()));
              
              // Check if any days overlap
              const hasDayOverlap = dayIntegers.some(day => existingDays.includes(day));
              
              if (hasDayOverlap) {
                const existingStart = timeToMinutes(formatTimeFromStorage(schedule.start));
                const existingEnd = timeToMinutes(formatTimeFromStorage(schedule.end));
                
                // Check for time overlap
                if ((startMinutes < existingEnd && endMinutes > existingStart)) {
                  conflicts.push({
                    userRfid,
                    userName: users.find(u => u.rfid === userRfid || u.id === userRfid)?.name || `RFID: ${userRfid}`,
                    startTime: formatTimeFromStorage(schedule.start),
                    endTime: formatTimeFromStorage(schedule.end),
                    days: existingDays.map(d => convertIntegerToDay(d))
                  });
                }
              }
            }
          });
        }
      });
      
      return {
        hasOverlap: conflicts.length > 0,
        conflicts
      };
    } catch (error) {
      console.error('Error checking schedule overlap:', error);
      return { hasOverlap: false, conflicts: [] };
    }
  };

  // Convert time to minutes for easier comparison
  const timeToMinutes = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Import schedules from Excel data
  const importSchedules = async () => {
    if (!selectedUser || excelData.length === 0) {
      alert('Please select a user and ensure Excel data is loaded');
      return;
    }

    setIsImporting(true);
    setImportResults([]);
    
    const results = [];
    const selectedUserData = users.find(u => u.id === selectedUser || u.rfid === selectedUser);
    
    if (!selectedUserData) {
      alert('Selected user not found');
      setIsImporting(false);
      return;
    }

    for (let i = 0; i < excelData.length; i++) {
      const schedule = excelData[i];
      const result = {
        row: schedule.originalRow,
        room: schedule.room,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        days: schedule.days,
        status: 'pending',
        message: '',
        keyNumber: null,
        conflicts: []
      };

      try {
        // Find key number
        const keyNumber = findKeyNumber(schedule.room);
        if (!keyNumber) {
          result.status = 'error';
          result.message = `No matching key found for "${schedule.room}"`;
          results.push(result);
          continue;
        }

        result.keyNumber = keyNumber;

        // Check for overlaps
        const overlapCheck = await checkScheduleOverlap(
          keyNumber,
          schedule.startTime,
          schedule.endTime,
          schedule.days
        );

        if (overlapCheck.hasOverlap) {
          result.status = 'conflict';
          result.message = `Schedule conflicts with existing schedules`;
          result.conflicts = overlapCheck.conflicts;
          results.push(result);
          continue;
        }

        // Create schedule
        const dayIntegers = schedule.days.map(day => convertDayToInteger(day));
        const schedulePayload = {
          key: keyNumber,
          start: parseInt(schedule.startTime.replace(':', '')),
          end: parseInt(schedule.endTime.replace(':', '')),
          name_of_day: dayIntegers.join(','),
          currentHolderName: selectedUserData.name,
          rfid: selectedUserData.rfid || selectedUserData.id
        };

        // Save to Firebase - use push to create unique schedule entries
        const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedules');
        const newScheduleRef = push(schedulesRef);
        await set(newScheduleRef, schedulePayload);

        // Update key slot with start time
        const keySlotRef = ref(database, `CNSHS-TRACKEY/keyslot/${keyNumber}`);
        const timeIn1400Format = schedule.startTime.replace(':', '');
        await set(keySlotRef, timeIn1400Format);

        // Log the schedule creation
        const dayNames = schedule.days.map(day => day.charAt(0).toUpperCase() + day.slice(1)).join(', ');
        const timeRange = `${schedule.startTime} - ${schedule.endTime}`;
        await quickLog.scheduleCreated(keyNumber, selectedUserData.name, dayNames, timeRange, 'Admin');

        result.status = 'success';
        result.message = `Schedule created successfully for Key ${keyNumber}`;

      } catch (error) {
        result.status = 'error';
        result.message = `Error: ${error.message}`;
      }

      results.push(result);
    }

    setImportResults(results);
    setIsImporting(false);
    setShowImportResults(true);
  };

  // Firebase Realtime Database references
  const keysRef = ref(database, 'CNSHS-TRACKEY/keys')
  const keyNamesRef = ref(database, 'CNSHS-TRACKEY/keyNames')

  // Fetch schedules for a specific key
  const fetchSchedulesForKey = async (keyNumber) => {
    setLoadingSchedules(true)
    setViewingKeySchedules([])
    
    try {
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedules')
      
      const unsubscribe = onValue(schedulesRef, (snapshot) => {
        const data = snapshot.val()
        const keySchedules = []
        
        if (data) {
          // Iterate through all user schedules
          Object.entries(data).forEach(([userRfid, userSchedules]) => {
            if (userSchedules) {
              // Handle both old format (single schedule) and new format (multiple schedules)
              const schedules = Array.isArray(userSchedules) 
                ? userSchedules 
                : Object.values(userSchedules);
              
              schedules.forEach(schedule => {
                if (schedule && schedule.key === keyNumber) {
                  // Find user name from users array
                  const user = users.find(u => u.rfid === userRfid || u.id === userRfid)
                  const userName = user ? user.name : `RFID: ${userRfid}`
                  
                  keySchedules.push({
                    userRfid,
                    userName,
                    ...schedule
                  })
                }
              })
            }
          })
        }
        
        setViewingKeySchedules(keySchedules)
        setLoadingSchedules(false)
      }, (error) => {
        console.error('Error fetching schedules:', error)
        setLoadingSchedules(false)
      })
      
      return unsubscribe
    } catch (error) {
      console.error('Error setting up schedule listener:', error)
      setLoadingSchedules(false)
    }
  }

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

  const handleViewSchedule = async (keyNumber) => {
    setViewingKeyNumber(keyNumber)
    setShowViewScheduleModal(true)
    await fetchSchedulesForKey(keyNumber)
  }

  const handleCloseViewSchedule = () => {
    setShowViewScheduleModal(false)
    setViewingKeyNumber(null)
    setViewingKeySchedules([])
  }

  const handleDeleteSchedule = (schedule) => {
    setScheduleToDelete(schedule)
    setShowDeleteConfirmModal(true)
  }

  const handleConfirmDelete = async () => {
    if (!scheduleToDelete) return

    setDeleting(true)
    
    try {
      // Delete the specific schedule from Firebase
      // We need to find the specific schedule ID to delete
      const userSchedulesRef = ref(database, `CNSHS-TRACKEY/schedules/${scheduleToDelete.userRfid}`)
      
      // Get all schedules for this user to find the matching one
      const snapshot = await new Promise((resolve, reject) => {
        onValue(userSchedulesRef, resolve, reject, { onlyOnce: true });
      });
      
      const userSchedules = snapshot.val();
      if (userSchedules) {
        // Find the schedule that matches our criteria
        const schedules = Object.values(userSchedules);
        const scheduleToDeleteId = Object.keys(userSchedules).find(scheduleId => {
          const schedule = userSchedules[scheduleId];
          return schedule && 
                 schedule.key === scheduleToDelete.key &&
                 schedule.start === scheduleToDelete.start &&
                 schedule.end === scheduleToDelete.end &&
                 schedule.name_of_day === scheduleToDelete.name_of_day;
        });
        
        if (scheduleToDeleteId) {
          const specificScheduleRef = ref(database, `CNSHS-TRACKEY/schedules/${scheduleToDelete.userRfid}/${scheduleToDeleteId}`)
          await set(specificScheduleRef, null) // Setting to null deletes the entry
          
          console.log('Schedule deleted successfully:', scheduleToDelete)
          
          // Log the schedule deletion
          await quickLog.scheduleDeleted(scheduleToDelete.key, scheduleToDelete.userName, 'Admin');
          
          // Refresh the schedules for the current key
          await fetchSchedulesForKey(viewingKeyNumber)
          
          // Close the confirmation modal
          setShowDeleteConfirmModal(false)
          setScheduleToDelete(null)
          
          alert('Schedule deleted successfully!')
        } else {
          alert('Schedule not found for deletion')
        }
      } else {
        alert('No schedules found for this user')
      }
    } catch (error) {
      console.error('Error deleting schedule:', error)
      alert(`Error deleting schedule: ${error.message}`)
    } finally {
      setDeleting(false)
    }
  }

  const handleCancelDelete = () => {
    setShowDeleteConfirmModal(false)
    setScheduleToDelete(null)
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
      const schedulesRef = ref(database, 'CNSHS-TRACKEY/schedules')
      
      // Convert selected days to integers (0=Monday, 1=Tuesday, etc.)
      const dayIntegers = selectedDays.map(day => convertDayToInteger(day));
      
      // Create schedule data with the specified format: {key,start,end,name_of_day,currentHolderName,rfid}
      const schedulePayload = {
        key: selectedKey,
        start: parseInt(scheduleData.startTime.replace(':', '')), // Convert 19:00 to integer 1900
        end: parseInt(scheduleData.endTime.replace(':', '')), // Convert 20:00 to integer 2000
        name_of_day: dayIntegers.join(','), // Convert array to comma-separated string: "0,2,4"
        currentHolderName: scheduleData.currentHolderName,
        rfid: scheduleData.rfid
      };

      // Save schedule for this user using push to create unique entries
      const newScheduleRef = push(schedulesRef);
      await set(newScheduleRef, schedulePayload);
      console.log('Schedule saved successfully to Firebase:', schedulePayload);
      
      // Update the key slot with the start time in 1400 format
      const keySlotRef = ref(database, `CNSHS-TRACKEY/keyslot/${selectedKey}`)
      const timeIn1400Format = scheduleData.startTime.replace(':', '') // Convert 14:00 to 1400
      
      await set(keySlotRef, timeIn1400Format);
      console.log(`Key slot ${selectedKey} updated with time: ${timeIn1400Format}`);
      
      // Log the schedule creation
      const selectedUser = users.find(u => u.rfid === scheduleData.userRfid || u.id === scheduleData.userRfid);
      const userName = selectedUser ? selectedUser.name : `RFID: ${scheduleData.userRfid}`;
      const dayNames = selectedDays.map(day => day.charAt(0).toUpperCase() + day.slice(1)).join(', ');
      const timeRange = `${formatTimeFromStorage(schedulePayload.start)} - ${formatTimeFromStorage(schedulePayload.end)}`;
      
      await quickLog.scheduleCreated(selectedKey, userName, dayNames, timeRange, 'Admin');
      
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
            <button
              onClick={() => {
                setShowCsvImportModal(true)
                fetchUsers();
              }}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
              </svg>
              <span className="text-sm font-medium">Import Excel/CSV</span>
            </button>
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
                    ? 'bg-gradient-to-br from-gray-200 to-gray-300 border-2 border-gray-300 text-gray-500' 
                    : 'bg-gradient-to-br from-white to-gray-50 border-2 border-blue-200 text-gray-800 shadow-lg hover:shadow-2xl hover:border-blue-300 transition-all duration-300 transform hover:-translate-y-2 hover:rotate-1'
                } p-6 rounded-2xl relative overflow-hidden group`}
              >
                {/* Active status indicator - blue circle for active keys */}
                {!isDisabled && (
                  <div className="absolute top-3 right-3 w-4 h-4 bg-blue-500 rounded-full shadow-lg animate-pulse">
                    <div className="absolute inset-1 bg-blue-400 rounded-full"></div>
                  </div>
                )}
                {/* Custom name indicator */}
                {keyNames[`key${keyNumber}`] && keyNames[`key${keyNumber}`].trim() && (
                  <div className="absolute top-3 left-3 w-4 h-4 bg-green-500 rounded-full shadow-lg flex items-center justify-center">
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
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
                      onClick={() => handleKeyClick(keyNumber)}
                      disabled={isDisabled}
                      className={`w-full text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 ${
                        isDisabled
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-blue-400 to-indigo-500 text-white shadow-md hover:shadow-lg hover:from-blue-500 hover:to-indigo-600'
                      }`}>
                      {isDisabled ? 'Disabled' : 'Set Schedule'}
                    </button>
                    {!isDisabled && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewSchedule(keyNumber);
                        }}
                        className="w-full text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-300 bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-md hover:shadow-lg hover:from-green-500 hover:to-emerald-600"
                      >
                        View Schedule
                      </button>
                    )}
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
                <h3 className="text-2xl font-bold text-gray-900">
                  Schedule for {keyNames[`key${selectedKey}`] && keyNames[`key${selectedKey}`].trim() 
                    ? keyNames[`key${selectedKey}`] 
                    : `Key ${selectedKey}`
                  }
                </h3>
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

      {/* View Schedule Modal */}
      {showViewScheduleModal && viewingKeyNumber && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    {keyNames[`key${viewingKeyNumber}`] && keyNames[`key${viewingKeyNumber}`].trim() 
                      ? keyNames[`key${viewingKeyNumber}`] 
                      : `Key ${viewingKeyNumber}`
                    } Schedule
                  </h3>
                  <p className="text-gray-600 mt-1">View all scheduled users for this key</p>
                </div>
              </div>
              <button
                onClick={handleCloseViewSchedule}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200 p-2 hover:bg-gray-100 rounded-lg"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {loadingSchedules ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading schedules...</p>
                  </div>
                </div>
              ) : viewingKeySchedules.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-2">No Schedules Found</h4>
                  <p className="text-gray-600">No users have been scheduled for Key {viewingKeyNumber} yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-lg font-semibold text-gray-900">
                      {viewingKeySchedules.length} Schedule{viewingKeySchedules.length !== 1 ? 's' : ''} Found
                    </h4>
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>All times shown in 24-hour format</span>
                    </div>
                  </div>
                  
                  <div className="grid gap-4">
                    {viewingKeySchedules.map((schedule, index) => {
                      const dayIntegers = schedule.name_of_day.split(',').map(d => parseInt(d.trim())); // Parse comma-separated string to array
                      const dayNames = dayIntegers.map(d => convertIntegerToDay(d));
                      
                      return (
                        <div key={index} className="bg-gradient-to-r from-white to-gray-50 border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                </div>
                                <div>
                                  <h5 className="text-lg font-semibold text-gray-900">{schedule.userName}</h5>
                                  <p className="text-sm text-gray-500">RFID: {schedule.userRfid}</p>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-sm font-medium text-gray-700">Time Range</span>
                                  </div>
                                  <div className="bg-green-50 px-3 py-2 rounded-lg">
                                    <p className="text-sm font-medium text-green-800">
                                      {formatTimeFromStorage(schedule.start)} - {formatTimeFromStorage(schedule.end)}
                                    </p>
                                    <p className="text-xs text-green-600">
                                      ({convertTo12Hour(formatTimeFromStorage(schedule.start))} - {convertTo12Hour(formatTimeFromStorage(schedule.end))})
                                    </p>
                                  </div>
                                </div>
                                
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span className="text-sm font-medium text-gray-700">Active Days</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {dayNames.map((day, dayIndex) => (
                                      <span
                                        key={dayIndex}
                                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                                      >
                                        {day}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="ml-4 flex flex-col items-center space-y-3">
                              <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center">
                                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </div>
                              <button
                                onClick={() => handleDeleteSchedule(schedule)}
                                className="flex items-center space-x-1 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 hover:border-red-300 rounded-lg transition-all duration-200 hover:shadow-sm"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Delete</span>
                              </button>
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
                onClick={handleCloseViewSchedule}
                className="px-6 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && scheduleToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Delete Schedule</h3>
                  <p className="text-gray-600 text-sm mt-1">This action cannot be undone</p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="mb-4">
                <p className="text-gray-700 mb-4">
                  Are you sure you want to delete the schedule for <strong>{scheduleToDelete.userName}</strong>?
                </p>
                
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">User:</span>
                    <span className="font-medium text-gray-900">{scheduleToDelete.userName}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">RFID:</span>
                    <span className="font-medium text-gray-900">{scheduleToDelete.userRfid}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Key:</span>
                    <span className="font-medium text-gray-900">Key {scheduleToDelete.key}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Time:</span>
                    <span className="font-medium text-gray-900">
                      {formatTimeFromStorage(scheduleToDelete.start)} - {formatTimeFromStorage(scheduleToDelete.end)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Days:</span>
                    <div className="flex flex-wrap gap-1">
                      {scheduleToDelete.name_of_day.split(',').map((dayInt, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {convertIntegerToDay(parseInt(dayInt.trim()))}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-start space-x-2">
                  <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <div>
                    <h4 className="text-sm font-medium text-red-800">Warning</h4>
                    <p className="text-sm text-red-700 mt-1">
                      This will permanently remove the schedule and the user will lose access to this key during the scheduled times.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleCancelDelete}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-6 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {deleting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                <span>{deleting ? 'Deleting...' : 'Delete Schedule'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {showCsvImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Import Schedule File</h3>
                <button
                  onClick={() => {
                    setShowCsvImportModal(false)
                    setCsvFile(null)
                    setCsvFileName('')
                  }}
                  className="text-white hover:text-gray-200 transition-colors duration-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="space-y-6">
                {/* User Selection */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select User
                  </label>
                  <select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white"
                  >
                    <option value="">Choose a user...</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                  {selectedUser && (
                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span className="text-sm text-green-800">
                          Selected: {users.find(u => u.id === selectedUser)?.name}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* File Upload Section */}
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                    </svg>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Upload Schedule Data</h4>
                  <p className="text-gray-600 mb-6">Select a CSV or Excel file to import key schedules for the selected user</p>

                  {/* File Upload Area */}
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-green-400 transition-colors duration-200">
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={async (e) => {
                        const file = e.target.files[0]
                        if (file) {
                          setCsvFile(file)
                          setCsvFileName(file.name)
                          setParsingError('')
                          
                          // Check if it's an Excel file
                          const isExcel = file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')
                          if (isExcel) {
                            await handleExcelUpload(file)
                          }
                        }
                      }}
                      className="hidden"
                      id="csv-upload"
                    />
                    <label
                      htmlFor="csv-upload"
                      className="cursor-pointer flex flex-col items-center space-y-2"
                    >
                      <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <span className="text-sm font-medium text-gray-600">
                        {csvFileName ? csvFileName : 'Click to select file'}
                      </span>
                      <span className="text-xs text-gray-500">CSV or Excel files (.csv, .xlsx, .xls)</span>
                    </label>
                  </div>

                  {/* File Info */}
                  {csvFile && (
                    <div className="mt-4 space-y-2">
                      {isParsing ? (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                            <span className="text-sm text-blue-800">Parsing Excel file...</span>
                          </div>
                        </div>
                      ) : parsingError ? (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            <span className="text-sm text-red-800">Error: {parsingError}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-sm text-green-800">File selected: {csvFileName}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Import Summary */}
                {selectedUser && csvFile && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h5 className="text-sm font-medium text-blue-900 mb-2">Import Summary</h5>
                    <div className="space-y-1 text-sm text-blue-800">
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>User: {users.find(u => u.id === selectedUser)?.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>File: {csvFileName}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => {
                  setShowCsvImportModal(false)
                  setCsvFile(null)
                  setCsvFileName('')
                  setSelectedUser('')
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                disabled={!csvFile || !selectedUser}
                className="px-6 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                <span>Import Schedules</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Excel Data Preview</h3>
                <button
                  onClick={() => {
                    setShowPreviewModal(false)
                    setExcelData([])
                    setParsingError('')
                  }}
                  className="text-white hover:text-gray-200 transition-colors duration-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-6">
                {/* Summary */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-blue-900 mb-2">Import Summary</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span className="text-blue-800">Total Schedules: {excelData.length}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-blue-800">File: {csvFileName}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-blue-800">Status: Ready to Import</span>
                    </div>
                  </div>
                </div>

                {/* Data Preview Table */}
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                    <h5 className="text-sm font-medium text-gray-900">Schedule Data Preview</h5>
                    <p className="text-xs text-gray-500 mt-1">Review the parsed data before importing</p>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Row</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Time</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">End Time</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Room/Slot</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {excelData.map((schedule, index) => {
                          const keyNumber = findKeyNumber(schedule.room);
                          const keyName = keyNumber ? keyNames[`key${keyNumber}`] : null;
                          
                          return (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm text-gray-900">{schedule.originalRow}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                <div className="flex flex-col">
                                  <span className="font-medium">{schedule.startTime}</span>
                                  <span className="text-xs text-gray-500">
                                    ({convertTo12Hour(schedule.startTime)})
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                <div className="flex flex-col">
                                  <span className="font-medium">{schedule.endTime}</span>
                                  <span className="text-xs text-gray-500">
                                    ({convertTo12Hour(schedule.endTime)})
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                <div className="flex flex-wrap gap-1">
                                  {schedule.days.map((day, dayIndex) => (
                                    <span
                                      key={dayIndex}
                                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
                                    >
                                      {day.charAt(0).toUpperCase() + day.slice(1)}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                <div className="flex flex-col">
                                  <span className="font-medium">{schedule.room}</span>
                                  {keyNumber ? (
                                    <span className="text-xs text-green-600">
                                      → Key {keyNumber}
                                      {keyName && ` (${keyName})`}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-red-600">
                                      No matching key found
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm">
                                {keyNumber ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    Ready
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                    Error
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Instructions */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start space-x-2">
                    <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <div>
                      <h4 className="text-sm font-medium text-yellow-800">Important Notes</h4>
                      <ul className="text-sm text-yellow-700 mt-1 space-y-1">
                        <li>• This is a preview only - no schedules have been created yet</li>
                        <li>• Each row will create a separate schedule entry</li>
                        <li>• Make sure the room/slot names match your existing key names</li>
                        <li>• Time formats are automatically converted to 24-hour format</li>
                        <li>• Days are parsed from various formats (M, Mon, Monday, etc.)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => {
                  setShowPreviewModal(false)
                  setExcelData([])
                  setParsingError('')
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={importSchedules}
                disabled={isImporting || excelData.some(schedule => !findKeyNumber(schedule.room))}
                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isImporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                    </svg>
                    <span>Import Schedules</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Results Modal */}
      {showImportResults && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Import Results</h3>
                <button
                  onClick={() => {
                    setShowImportResults(false)
                    setImportResults([])
                    setShowPreviewModal(false)
                    setExcelData([])
                    setShowCsvImportModal(false)
                    setCsvFile(null)
                    setCsvFileName('')
                    setSelectedUser('')
                  }}
                  className="text-white hover:text-gray-200 transition-colors duration-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-6">
                {/* Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-900 mb-3">Import Summary</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-gray-700">
                        Successful: {importResults.filter(r => r.status === 'success').length}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-gray-700">
                        Conflicts: {importResults.filter(r => r.status === 'conflict').length}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-gray-700">
                        Errors: {importResults.filter(r => r.status === 'error').length}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                      <span className="text-gray-700">
                        Total: {importResults.length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Results Table */}
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                    <h5 className="text-sm font-medium text-gray-900">Detailed Results</h5>
                    <p className="text-xs text-gray-500 mt-1">Review the results of each schedule import</p>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Row</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Room/Slot</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Key</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Message</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {importResults.map((result, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">{result.row}</td>
                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">{result.room}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {result.keyNumber ? `Key ${result.keyNumber}` : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {result.startTime} - {result.endTime}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              <div className="flex flex-wrap gap-1">
                                {result.days.map((day, dayIndex) => (
                                  <span
                                    key={dayIndex}
                                    className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
                                  >
                                    {day.charAt(0).toUpperCase() + day.slice(1)}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {result.status === 'success' && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                  Success
                                </span>
                              )}
                              {result.status === 'conflict' && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                  </svg>
                                  Conflict
                                </span>
                              )}
                              {result.status === 'error' && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                  Error
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              <div className="max-w-xs">
                                <p className="truncate">{result.message}</p>
                                {result.conflicts && result.conflicts.length > 0 && (
                                  <div className="mt-1 text-xs text-yellow-700">
                                    Conflicts with: {result.conflicts.map(c => c.userName).join(', ')}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm text-gray-600">
                    {importResults.filter(r => r.status === 'success').length > 0 && (
                      <span className="text-green-600 font-medium">
                        {importResults.filter(r => r.status === 'success').length} schedule(s) imported successfully!
                      </span>
                    )}
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => {
                        setShowImportResults(false)
                        setImportResults([])
                        setShowPreviewModal(false)
                        setExcelData([])
                        setShowCsvImportModal(false)
                        setCsvFile(null)
                        setCsvFileName('')
                        setSelectedUser('')
                      }}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors duration-200"
                    >
                      Close
                    </button>
                    {importResults.some(r => r.status === 'conflict') && (
                      <button
                        onClick={() => {
                          // TODO: Implement conflict resolution
                          alert('Conflict resolution feature will be implemented in the next step')
                        }}
                        className="px-4 py-2 text-sm font-medium text-white bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors duration-200"
                      >
                        Resolve Conflicts
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Schedule
