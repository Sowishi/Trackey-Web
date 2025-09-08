# Capiz Water Monitoring System

A modern, technology-themed water monitoring dashboard for BASUD National High School.

## Project Structure

```
src/
├── pages/
│   └── project_capiz/          # Main project folder
│       ├── Home.jsx            # Landing page
│       ├── WaterMonitoring.jsx # Main dashboard
│       ├── Login.jsx           # Password protection
│       ├── Loading.jsx         # Loading screen
│       ├── index.js            # Export file
│       └── README.md           # Project documentation
├── assets/
│   └── basud_logo.png         # School logo
├── App.jsx                     # Main app with routing
├── main.jsx                    # Entry point
└── index.css                   # Global styles
```

## Features

- 🔐 **Password Protection** - Secure access with default password `default123`
- 📊 **Water Quality Monitoring** - Real-time data display for 7 parameters
- 📈 **Water Level Tracking** - Container and level monitoring
- 🎨 **Modern UI** - Technology-themed design with glass morphism
- ✨ **Smooth Animations** - Framer Motion powered interactions
- 📱 **Responsive Design** - Works on all screen sizes
- 💾 **PDF Export** - Save dashboard data (placeholder functionality)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development server:
   ```bash
   npm run dev
   ```

3. Access the application:
   - Default password: `default123`
   - Navigate to `/project-capiz` for the dashboard

## Technology Stack

- **React 19** - Frontend framework
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling framework
- **Framer Motion** - Animation library
- **React Router DOM** - Client-side routing

## Authentication Flow

1. **Loading Screen** - 3-second animated loading with BASUD logo
2. **Login Screen** - Password protection (default: `default123`)
3. **Home Page** - Welcome screen with navigation
4. **Dashboard** - Water monitoring interface at `/project-capiz`
5. **Logout** - Available on all authenticated pages

## Development

The project is organized with a clean folder structure:
- All project-specific components are in `/pages/project_capiz/`
- Shared assets are in `/assets/`
- Main app logic is in `/App.jsx`

This structure makes it easy to add new projects or features while keeping the codebase organized.