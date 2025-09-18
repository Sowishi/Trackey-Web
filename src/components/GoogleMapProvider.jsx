import { GoogleMapProvider } from '@react-google-maps/api'

const GOOGLE_MAPS_API_KEY = 'AIzaSyBtlOXvz1Cr11cC4ZhLhXc4U0hQ00D6V50'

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
