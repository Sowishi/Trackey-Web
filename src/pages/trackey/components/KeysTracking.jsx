import { useState } from 'react'
import MapComponent from './MapComponent'

const KeysTracking = () => {
  const [selectedKey, setSelectedKey] = useState(null)
  const [showMiniBrowser, setShowMiniBrowser] = useState(false)
  const [mapError, setMapError] = useState(false)
  const [mapLoading, setMapLoading] = useState(true)

  // Sample coordinates for different keys
  const sampleCoordinates = {
    1: { lat: 11.5564, lng: 122.7294 }, // Roxas City, Capiz
    2: { lat: 11.5800, lng: 122.7500 }, // Near Roxas City
    3: { lat: 11.5400, lng: 122.7000 }, // Another location in Capiz
    4: { lat: 11.5200, lng: 122.6800 }, // Different area
    5: { lat: 11.5000, lng: 122.6600 }, // Another spot
    6: { lat: 11.4800, lng: 122.6400 }, // Different location
    7: { lat: 11.4600, lng: 122.6200 }, // Another area
    8: { lat: 11.4400, lng: 122.6000 }, // Different spot
    9: { lat: 11.4200, lng: 122.5800 }, // Another location
    10: { lat: 11.4000, lng: 122.5600 }, // Different area
    11: { lat: 11.3800, lng: 122.5400 }, // Another spot
    12: { lat: 11.3600, lng: 122.5200 }, // Different location
  }

  const handleViewLocation = (keyNumber) => {
    setSelectedKey(keyNumber)
  }

  const handleCloseMap = () => {
    setSelectedKey(null)
  }

   

  return (
    <>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Keys Tracking</h2>
            <p className="text-gray-600 mt-1">Monitor and manage your key inventory</p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="bg-red-500 px-4 py-2 rounded-lg shadow-md">
              <span className="text-sm font-medium text-white">Live</span>
            </div>
          </div>
        </div>
        
        {/* Keys Grid - 6 columns by 2 rows */}
        <div className="grid grid-cols-6 gap-4">
          {Array.from({ length: 12 }, (_, index) => {
            const keyNumber = index + 1;
            
            return (
              <div
                key={keyNumber}
                className="bg-gradient-to-br from-white to-gray-50 border-2 border-red-200 p-6 rounded-2xl text-gray-800 shadow-lg hover:shadow-2xl hover:border-red-300 transition-all duration-300 transform hover:-translate-y-2 hover:rotate-1 relative overflow-hidden group"
              >
                {/* Decorative background pattern */}
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-red-100 to-transparent rounded-full -translate-y-10 translate-x-10 opacity-30 group-hover:opacity-50 transition-opacity duration-300"></div>
                <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-yellow-100 to-transparent rounded-full translate-y-8 -translate-x-8 opacity-20 group-hover:opacity-40 transition-opacity duration-300"></div>
                <div className="text-center relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-red-100 to-red-200 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110">
                    <svg className="w-8 h-8 text-red-600 group-hover:text-red-700 transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold mb-4 text-gray-800 group-hover:text-gray-900 transition-colors duration-300">Key {keyNumber}</h3>
                  <button
                    onClick={() => handleViewLocation(keyNumber)}
                    className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-red-500 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-105"
                  >
                    View Location
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Keys</p>
                <p className="text-2xl font-bold text-gray-900">12</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Locations</p>
                <p className="text-2xl font-bold text-gray-900">12</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Modal */}
      {selectedKey && (
        <div className="fixed inset-0 bg-black z-50">
          {/* Close Button */}
          <button
            onClick={handleCloseMap}
            className="absolute top-4 right-4 z-10 bg-white/90 hover:bg-white text-gray-800 hover:text-gray-900 rounded-full p-2 shadow-lg transition-all duration-200"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          {/* Map Container */}
          <div className="w-full h-full">
            <MapComponent
              latitude={sampleCoordinates[selectedKey].lat}
              longitude={sampleCoordinates[selectedKey].lng}
              keyNumber={selectedKey}
              className="w-full h-full"
            />
          </div>
        </div>
      )}
    </>
  )
}

export default KeysTracking
