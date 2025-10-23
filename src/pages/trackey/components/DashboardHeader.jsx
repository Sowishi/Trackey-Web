import { useState, useEffect } from 'react'

const DashboardHeader = () => {
  const [currentTime, setCurrentTime] = useState(new Date())

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }


  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
      <div className="flex items-center justify-center">
        {/* Time and Date */}
        <div className="flex items-center space-x-8">
          <div className="flex items-center space-x-3">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div className="text-2xl font-bold text-gray-900 font-mono">
              {formatTime(currentTime)}
            </div>
          </div>
          <div className="text-gray-600">•</div>
          <div className="text-lg font-medium text-gray-800">
            {formatDate(currentTime)}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardHeader
