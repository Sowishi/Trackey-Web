import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from '@react-google-maps/api'
import { useState } from 'react'

const MultiKeyMapComponent = ({ keysData, keyNames = {}, className = "" }) => {
  const [selectedMarker, setSelectedMarker] = useState(null)
  const [mapError, setMapError] = useState(false)

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: 'AIzaSyBtlOXvz1Cr11cC4ZhLhXc4U0hQ00D6V50',
    libraries: ['places']
  })

  const mapContainerStyle = {
    width: '100%',
    height: '100%',
    borderRadius: '8px'
  }

  // Calculate center point from all key locations
  const calculateCenter = () => {
    if (keysData.length === 0) {
      return { lat: 14.5995, lng: 120.9842 } // Default to Manila
    }
    
    const validKeys = keysData.filter(key => key.latitude && key.longitude)
    if (validKeys.length === 0) {
      return { lat: 14.5995, lng: 120.9842 }
    }
    
    const avgLat = validKeys.reduce((sum, key) => sum + parseFloat(key.latitude), 0) / validKeys.length
    const avgLng = validKeys.reduce((sum, key) => sum + parseFloat(key.longitude), 0) / validKeys.length
    
    return { lat: avgLat, lng: avgLng }
  }

  const mapOptions = {
    disableDefaultUI: false,
    clickableIcons: true,
    scrollwheel: true,
    zoom: 12,
    styles: [
      {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'off' }]
      }
    ]
  }

  const getMarkerColor = (keyNumber) => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
      '#F8C471', '#82E0AA'
    ]
    return colors[(keyNumber - 1) % colors.length]
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'online': return '#10B981'
      case 'offline': return '#EF4444'
      case 'low_battery': return '#F59E0B'
      default: return '#6B7280'
    }
  }

  if (loadError) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 rounded-lg ${className}`}>
        <div className="text-center p-8">
          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Map Unavailable</h3>
          <p className="text-gray-600">Unable to load Google Maps. Please check your internet connection.</p>
        </div>
      </div>
    )
  }

  if (!isLoaded) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-lg font-semibold text-gray-700">Loading Map...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative ${className}`}>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={calculateCenter()}
        zoom={mapOptions.zoom}
        options={mapOptions}
      >
        {keysData.map((key) => {
          if (!key.latitude || !key.longitude) return null
          
          return (
            <Marker
              key={key.keyNumber}
              position={{
                lat: parseFloat(key.latitude),
                lng: parseFloat(key.longitude)
              }}
              icon={{
                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                  <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="20" cy="20" r="18" fill="${getMarkerColor(key.keyNumber)}" stroke="white" stroke-width="3"/>
                    <text x="20" y="26" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="14" font-weight="bold">${key.keyNumber}</text>
                  </svg>
                `)}`,
                scaledSize: new window.google.maps.Size(40, 40),
                anchor: new window.google.maps.Point(20, 20)
              }}
              onClick={() => setSelectedMarker(key)}
            />
          )
        })}

        {selectedMarker && (
          <InfoWindow
            position={{
              lat: parseFloat(selectedMarker.latitude),
              lng: parseFloat(selectedMarker.longitude)
            }}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="p-2 min-w-[200px]">
              <div className="flex items-center space-x-2 mb-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: getMarkerColor(selectedMarker.keyNumber) }}
                ></div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {keyNames[`key${selectedMarker.keyNumber}`] && keyNames[`key${selectedMarker.keyNumber}`].trim() 
                    ? keyNames[`key${selectedMarker.keyNumber}`] 
                    : `Key ${selectedMarker.keyNumber}`
                  }
                </h3>
                {keyNames[`key${selectedMarker.keyNumber}`] && keyNames[`key${selectedMarker.keyNumber}`].trim() && (
                  <p className="text-sm text-gray-500">Key {selectedMarker.keyNumber}</p>
                )}
              </div>
              
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Device:</span>
                  <span className="ml-2 text-gray-600">{selectedMarker.deviceName}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-gray-700">Status:</span>
                  <div className="flex items-center space-x-1">
                    <div 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: getStatusColor(selectedMarker.status) }}
                    ></div>
                    <span className="text-gray-600 capitalize">{selectedMarker.status || 'Unknown'}</span>
                  </div>
                </div>
                
                {selectedMarker.battery && (
                  <div>
                    <span className="font-medium text-gray-700">Battery:</span>
                    <span className="ml-2 text-gray-600">{selectedMarker.battery}%</span>
                  </div>
                )}
                
                {selectedMarker.speed && (
                  <div>
                    <span className="font-medium text-gray-700">Speed:</span>
                    <span className="ml-2 text-gray-600">{selectedMarker.speed} km/h</span>
                  </div>
                )}
                
                {selectedMarker.positionTime && (
                  <div>
                    <span className="font-medium text-gray-700">Last Update:</span>
                    <span className="ml-2 text-gray-600">
                      {new Date(selectedMarker.positionTime).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
      
      {/* Legend */}
      <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-4 max-w-xs">
        <h4 className="font-semibold text-gray-900 mb-3">Key Locations</h4>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {keysData.map((key) => (
            <div key={key.keyNumber} className="flex items-center space-x-2 text-sm">
              <div 
                className="w-4 h-4 rounded-full flex-shrink-0" 
                style={{ backgroundColor: getMarkerColor(key.keyNumber) }}
              ></div>
              <span className="font-medium">
                {keyNames[`key${key.keyNumber}`] && keyNames[`key${key.keyNumber}`].trim() 
                  ? keyNames[`key${key.keyNumber}`] 
                  : `Key ${key.keyNumber}`
                }
              </span>
              <span className="text-gray-500 truncate">{key.deviceName}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default MultiKeyMapComponent
