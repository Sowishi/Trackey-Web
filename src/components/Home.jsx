import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">
          Welcome to Capiz Project
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          Water monitoring and management system
        </p>
        <Link
          to="/project-capiz"
          className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
        >
          View Water Monitoring Dashboard
        </Link>
      </div>
    </div>
  );
};

export default Home;
