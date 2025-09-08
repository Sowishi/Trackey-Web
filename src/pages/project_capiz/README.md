# Project Capiz - Water Monitoring System

## Overview
This is the main project folder for the BASUD National High School Water Monitoring System. It contains all the components and pages related to the water quality and level monitoring dashboard.

## Components

### Pages
- **Home.jsx** - Main landing page with navigation to the dashboard
- **WaterMonitoring.jsx** - Main dashboard displaying water quality and level data
- **Login.jsx** - Password protection screen (default password: `default123`)
- **Loading.jsx** - Initial loading screen with BASUD logo and animations

### Features
- 🔐 Password protection system
- 📊 Real-time water quality monitoring
- 📈 Water level tracking
- 🎨 Modern technology-themed UI
- ✨ Smooth animations with Framer Motion
- 📱 Responsive design
- 💾 PDF export functionality (placeholder)

### Data Parameters

#### Water Quality
- Dissolve Oxygen
- Electrical Conductivity
- Potential of Hydrogen (pH)
- Salinity
- Total Dissolve Solids
- Temperature
- Turbidity

#### Water Level
- Water Container
- Water Level

## Usage
All components are exported from the index.js file for clean imports:

```javascript
import { Home, WaterMonitoring, Login, Loading } from './pages/project_capiz';
```

## Authentication Flow
1. Loading Screen (3 seconds)
2. Login Screen (password: `default123`)
3. Home Page
4. Water Monitoring Dashboard
5. Logout functionality available on all pages
