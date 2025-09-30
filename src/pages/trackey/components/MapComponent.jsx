import { GoogleMap, Marker, InfoWindow, Circle, useJsApiLoader } from '@react-google-maps/api'
import { useState } from 'react'

const MapComponent = ({ latitude, longitude, keyNumber, deviceName, battery, speed, status, positionTime, currentUser, className = "" }) => {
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

  const center = {
    lat: parseFloat(latitude),
    lng: parseFloat(longitude)
  }

  const mapOptions = {
    disableDefaultUI: false,
    clickableIcons: true,
    scrollwheel: true,
    styles: [
      {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'off' }]
      }
    ]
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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Loading map...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative ${className}`}>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center}
        zoom={18}
        options={mapOptions}
        onLoad={() => setMapError(false)}
        onError={() => setMapError(true)}
      >
        <Marker
          position={center}
          title={`Key ${keyNumber} Location`}
          onClick={() => setSelectedMarker(true)}
          animation={window.google?.maps?.Animation?.DROP}
        />
        
        {/* Circle around the marker */}
        <Circle
          center={center}
          radius={20} // 50 meters radius
          options={{
            fillColor: '#ef4444',
            fillOpacity: 0.1,
            strokeColor: '#ef4444',
            strokeOpacity: 0.8,
            strokeWeight: 2
          }}
        />
        
        {selectedMarker && (
          <InfoWindow
            position={center}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div style={{ padding: '15px', minWidth: '280px' }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#1f2937', fontSize: '16px', fontWeight: 'bold' }}>
                {deviceName || `Key ${keyNumber}`}
              </h3>
              
              {/* Current User Section */}
              {currentUser ? (
                <div style={{ 
                  margin: '0 0 15px 0', 
                  padding: '10px', 
                  backgroundColor: '#dcfce7', 
                  border: '1px solid #bbf7d0', 
                  borderRadius: '8px' 
                }}>
                  <h4 style={{ margin: '0 0 5px 0', color: '#166534', fontSize: '14px', fontWeight: 'bold' }}>
                    🔓 Currently Accessible By:
                  </h4>
                  <p style={{ margin: '0', color: '#15803d', fontSize: '13px', fontWeight: '600' }}>
                    {currentUser.userName}
                  </p>
                  <p style={{ margin: '2px 0 0 0', color: '#16a34a', fontSize: '11px' }}>
                    RFID: {currentUser.userRfid}
                  </p>
                  <p style={{ margin: '2px 0 0 0', color: '#16a34a', fontSize: '11px' }}>
                    Access until: {currentUser.accessEndTime}
                  </p>
                </div>
              ) : (
                <div style={{ 
                  margin: '0 0 15px 0', 
                  padding: '10px', 
                  backgroundColor: '#fef3c7', 
                  border: '1px solid #fde68a', 
                  borderRadius: '8px' 
                }}>
                  <h4 style={{ margin: '0', color: '#92400e', fontSize: '14px', fontWeight: 'bold' }}>
                    🔒 No Current Access
                  </h4>
                  <p style={{ margin: '2px 0 0 0', color: '#a16207', fontSize: '11px' }}>
                    Key is currently locked
                  </p>
                </div>
              )}

              <div style={{ margin: '0', color: '#6b7280', fontSize: '14px', lineHeight: '1.5' }}>
                <p style={{ margin: '0 0 5px 0' }}>
                  <strong>Coordinates:</strong><br />
                  Lat: {latitude.toFixed(6)}<br />
                  Lng: {longitude.toFixed(6)}
                </p>
                {speed && (
                  <p style={{ margin: '5px 0' }}>
                    <strong>Speed:</strong> {speed} km/h
                  </p>
                )}
                {battery && battery !== '-1' && (
                  <p style={{ margin: '5px 0' }}>
                    <strong>Battery:</strong> {battery}%
                  </p>
                )}
                {status && (
                  <p style={{ margin: '5px 0' }}>
                    <strong>Status:</strong> {status}
                  </p>
                )}
                {positionTime && (
                  <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#9ca3af' }}>
                    Last updated: {new Date(positionTime).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  )
}

export default MapComponent
