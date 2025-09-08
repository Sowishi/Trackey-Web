import React from 'react';
import { Link } from 'react-router-dom';

const WaterMonitoring = () => {
  // Hardcoded values for Water Quality
  const waterQualityData = {
    'Dissolve Oxygen': '8.5 mg/L',
    'Electrical Conductivity': '450 μS/cm',
    'Potential of Hydrogen': '7.2 pH',
    'Salinity': '0.3 ppt',
    'Total Dissolve Solids': '320 mg/L',
    'Temperature': '22.5°C',
    'Turbidity': '1.2 NTU'
  };

  // Hardcoded values for Water Level
  const waterLevelData = {
    'Water Container': 'Tank A',
    'Water Level': '75%'
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Water Monitoring Dashboard
          </h1>
          <Link
            to="/"
            className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
          >
            ← Back to Home
          </Link>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Water Quality Container */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-blue-600 mb-6 text-center">
              Water Quality
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(waterQualityData).map(([parameter, value]) => (
                <div
                  key={parameter}
                  className="bg-blue-50 border border-blue-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200"
                >
                  <h3 className="text-sm font-medium text-blue-800 mb-2">
                    {parameter}
                  </h3>
                  <p className="text-2xl font-bold text-blue-600">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Water Level Container */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-green-600 mb-6 text-center">
              Water Level
            </h2>
            <div className="grid grid-cols-1 gap-4">
              {Object.entries(waterLevelData).map(([parameter, value]) => (
                <div
                  key={parameter}
                  className="bg-green-50 border border-green-200 rounded-lg p-6 hover:shadow-md transition-shadow duration-200"
                >
                  <h3 className="text-lg font-medium text-green-800 mb-3">
                    {parameter}
                  </h3>
                  <p className="text-3xl font-bold text-green-600">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaterMonitoring;
