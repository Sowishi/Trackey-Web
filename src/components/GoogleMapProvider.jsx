import { GoogleMapProvider } from '@react-google-maps/api'

const GOOGLE_MAPS_API_KEY = 'AIzaSyALajdlf59znSkH_KP-iryomT2rpZD-zvY'

const GoogleMapProviderWrapper = ({ children }) => {
  return (
    <GoogleMapProvider
      libraries={['places']}
      mapContainerStyle={{ width: '100%', height: '100%' }}
      options={{
        disableDefaultUI: false,
        clickableIcons: true,
        scrollwheel: true,
      }}
      googleMapsApiKey={GOOGLE_MAPS_API_KEY}
    >
      {children}
    </GoogleMapProvider>
  )
}

export default GoogleMapProviderWrapper
