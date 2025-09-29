import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const Projects = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const handleProjectClick = (project) => {
    if (project.disabled) return;
    
    // Navigate directly to all projects without password
    if (project.path.startsWith('http')) {
      // Open external link in new tab
      window.open(project.path, '_blank');
    } else {
      // Navigate to internal project
      navigate(project.path);
    }
  };

  const projects = [
    {
      id: 'project-capiz',
      title: 'Project Capiz',
      description: 'Water Monitoring System for BASUD National High School',
      icon: '💧',
      color: 'from-slate-600 to-slate-800',
      bgColor: 'bg-slate-800/20',
      borderColor: 'border-slate-600/30',
      path: '/project-capiz-$2y$10$Op7CVkmQekB3MEaw15KxQuXU0.lLyIBTsfdQXIB8eEPTPS0r3MZyu',
      category: 'iot',
      date: '2024-12-01',
      featured: true
    },
    {
      id: 'basud-mogwai',
      title: 'Basud Mogwai',
      description: 'Project SPARK: Prototype Solar-Powered Automated SMART Wire Fault Detector, Isolation, and Monitoring System',
      icon: '⚡',
      color: 'from-green-600 to-green-800',
      bgColor: 'bg-green-800/20',
      borderColor: 'border-green-600/30',
      path: 'https://basud-mogwai.web.app/',
      category: 'iot',
      date: '2024-11-15',
      featured: true
    },
    {
      id: 'trackey',
      title: 'Trackey',
      description: 'RFID Key Tracking and Management System',
      icon: '🔑',
      color: 'from-blue-600 to-blue-800',
      bgColor: 'bg-blue-800/20',
      borderColor: 'border-blue-600/30',
      path: '/trackey',
      category: 'management',
      date: '2024-10-20',
      featured: false
    },
    {
      id: 'struxis',
      title: 'Struxis',
      description: 'Advanced Structural Analysis and Design Platform',
      icon: '🏗️',
      color: 'from-purple-600 to-purple-800',
      bgColor: 'bg-purple-800/20',
      borderColor: 'border-purple-600/30',
      path: '/Struxis',
      category: 'engineering',
      date: '2024-09-10',
      featured: false
    },
    {
      id: 'sophie-red-hotel',
      title: 'Sophie Red Hotel',
      description: 'Hotel Management and Booking System',
      icon: '🏨',
      color: 'from-red-600 to-red-800',
      bgColor: 'bg-red-800/20',
      borderColor: 'border-red-600/30',
      path: 'https://sophieredhotel-31a68.web.app/',
      category: 'hospitality',
      date: '2024-08-25',
      featured: false
    },
    {
      id: 'alien-finder',
      title: 'Alien Finder',
      description: 'Space Exploration and Discovery Platform',
      icon: '👽',
      color: 'from-indigo-600 to-indigo-800',
      bgColor: 'bg-indigo-800/20',
      borderColor: 'border-indigo-600/30',
      path: 'https://curiosity-2a56a.web.app/',
      category: 'entertainment',
      date: '2024-07-30',
      featured: false
    },
    {
      id: 'eticket',
      title: 'Eticket',
      description: 'Online Ticket Enforcer System',
      icon: '🎫',
      color: 'from-orange-600 to-orange-800',
      bgColor: 'bg-orange-800/20',
      borderColor: 'border-orange-600/30',
      path: 'https://etik-3caa6.web.app/',
      category: 'management',
      date: '2024-06-15',
      featured: false
    },
    {
      id: 'pixel-portfolio',
      title: 'Pixel Portfolio',
      description: 'Personal Portfolio and Showcase',
      icon: '👨‍💻',
      color: 'from-cyan-600 to-cyan-800',
      bgColor: 'bg-cyan-800/20',
      borderColor: 'border-cyan-600/30',
      path: 'https://pixel-portfolio-10b10.web.app/',
      category: 'portfolio',
      date: '2024-05-20',
      featured: true
    },
    {
      id: 'supply-equipment',
      title: 'Supply & Equipment',
      description: 'Inventory Management and Supply Tracking System',
      icon: '📦',
      color: 'from-emerald-600 to-emerald-800',
      bgColor: 'bg-emerald-800/20',
      borderColor: 'border-emerald-600/30',
      path: 'https://supply-and-equipment-8df9f.web.app/',
      category: 'management',
      date: '2024-04-10',
      featured: false
    },
    {
      id: 'vivid-comics',
      title: 'Vivid Comics',
      description: 'Digital Comics and Entertainment Platform',
      icon: '📚',
      color: 'from-pink-600 to-pink-800',
      bgColor: 'bg-pink-800/20',
      borderColor: 'border-pink-600/30',
      path: 'https://v1vid-6b45d.web.app/',
      category: 'entertainment',
      date: '2024-03-05',
      featured: false
    },
    {
      id: 'razon-pos',
      title: 'Razon by Glenn POS',
      description: 'Point of Sale System for Razon Restaurant',
      icon: '🍜',
      color: 'from-amber-600 to-amber-800',
      bgColor: 'bg-amber-800/20',
      borderColor: 'border-amber-600/30',
      path: 'https://razon-f5c95.web.app/',
      category: 'hospitality',
      date: '2024-02-15',
      featured: false
    },
    // Add more projects here in the future
    {
      id: 'coming-soon',
      title: 'More Projects',
      description: 'Additional projects coming soon...',
      icon: '🚀',
      color: 'from-gray-600 to-gray-800',
      bgColor: 'bg-gray-800/20',
      borderColor: 'border-gray-600/30',
      path: '#',
      disabled: true
    }
  ];

  const categories = [
    { id: 'all', name: 'All Projects', icon: '📁' },
    { id: 'featured', name: 'Featured', icon: '⭐' },
    { id: 'recent', name: 'Recent', icon: '🕒' },
    { id: 'iot', name: 'IoT & Monitoring', icon: '🌐' },
    { id: 'management', name: 'Management', icon: '📊' },
    { id: 'engineering', name: 'Engineering', icon: '🔧' },
    { id: 'hospitality', name: 'Hospitality', icon: '🏨' },
    { id: 'entertainment', name: 'Entertainment', icon: '🎮' },
    { id: 'portfolio', name: 'Portfolio', icon: '👨‍💻' }
  ];

  // Filter and sort projects
  const filteredAndSortedProjects = projects
    .filter(project => {
      if (filter === 'all') return true;
      if (filter === 'featured') return project.featured;
      if (filter === 'recent') {
        const projectDate = new Date(project.date);
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        return projectDate >= threeMonthsAgo;
      }
      return project.category === filter;
    })
    .sort((a, b) => {
      if (sortBy === 'recent') {
        return new Date(b.date) - new Date(a.date);
      }
      if (sortBy === 'alphabetical') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'featured') {
        return b.featured - a.featured;
      }
      return 0;
    });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.8,
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut"
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    },
    hover: {
      scale: 1.05,
      transition: {
        duration: 0.2,
        ease: "easeInOut"
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black p-6">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          className="absolute -top-40 -right-40 w-80 h-80 bg-slate-600/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.4, 0.2]
          }}
          transition={{ 
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        ></motion.div>
        <motion.div 
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-gray-600/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.1, 1],
            opacity: [0.1, 0.3, 0.1]
          }}
          transition={{ 
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2
          }}
        ></motion.div>
        <motion.div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-slate-700/5 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.05, 0.15, 0.05]
          }}
          transition={{ 
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1
          }}
        ></motion.div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <motion.div 
          className="text-center mb-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
           <motion.h1 
             className="text-5xl font-bold bg-gradient-to-r from-slate-200 to-gray-400 bg-clip-text text-transparent mb-4"
             variants={itemVariants}
           >
             2025 Projects. JHON MICHAEL MOLINA
           </motion.h1>
           <motion.p 
             className="text-xl text-gray-400 max-w-2xl mx-auto mb-6"
             variants={itemVariants}
           >
             Select a project to explore and manage your applications
           </motion.p>
           
           {/* GitHub Link */}
           <motion.div
             className="flex justify-center mb-8"
             variants={itemVariants}
           >
             <motion.a
               href="https://github.com/Sowishi"
               target="_blank"
               rel="noopener noreferrer"
               className="inline-flex items-center gap-2 bg-slate-800/50 hover:bg-slate-700/50 border border-slate-600/30 hover:border-slate-500/50 rounded-lg px-4 py-2 text-gray-300 hover:text-white transition-all duration-200"
               whileHover={{ scale: 1.05 }}
               whileTap={{ scale: 0.95 }}
             >
               <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                 <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
               </svg>
               <span>View on GitHub</span>
             </motion.a>
           </motion.div>
        </motion.div>

        {/* Filter and Sort Controls */}
        <motion.div 
          className="mb-8"
          variants={containerVariants}
        >
          {/* Category Filters */}
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {categories.map((category) => (
              <motion.button
                key={category.id}
                onClick={() => setFilter(category.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  filter === category.id
                    ? 'bg-slate-600 text-white shadow-lg'
                    : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                variants={itemVariants}
              >
                <span className="mr-2">{category.icon}</span>
                {category.name}
              </motion.button>
            ))}
          </div>

          {/* Sort Options */}
          <div className="flex justify-center gap-2">
            <motion.button
              onClick={() => setSortBy('recent')}
              className={`px-3 py-1 rounded text-sm transition-all duration-200 ${
                sortBy === 'recent'
                  ? 'bg-slate-600 text-white'
                  : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              🕒 Recent
            </motion.button>
            <motion.button
              onClick={() => setSortBy('alphabetical')}
              className={`px-3 py-1 rounded text-sm transition-all duration-200 ${
                sortBy === 'alphabetical'
                  ? 'bg-slate-600 text-white'
                  : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              🔤 A-Z
            </motion.button>
            <motion.button
              onClick={() => setSortBy('featured')}
              className={`px-3 py-1 rounded text-sm transition-all duration-200 ${
                sortBy === 'featured'
                  ? 'bg-slate-600 text-white'
                  : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              ⭐ Featured
            </motion.button>
          </div>
        </motion.div>

        {/* Projects Grid */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          variants={containerVariants}
        >
          {filteredAndSortedProjects.map((project, index) => (
            <motion.div
              key={project.id}
              variants={cardVariants}
              whileHover="hover"
              className="group"
            >
               {project.disabled ? (
                 <div className={`${project.bgColor} ${project.borderColor} border rounded-2xl p-8 h-full flex flex-col items-center justify-center text-center opacity-50 backdrop-blur-sm`}>
                   <motion.div 
                     className="text-6xl mb-4 text-gray-500"
                     animate={{ rotate: [0, 10, -10, 0] }}
                     transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                   >
                     {project.icon}
                   </motion.div>
                   <h3 className="text-2xl font-bold text-gray-400 mb-2">
                     {project.title}
                   </h3>
                   <p className="text-gray-500">
                     {project.description}
                   </p>
                   <div className="mt-4 px-4 py-2 bg-gray-800/50 rounded-lg text-gray-500 text-sm border border-gray-700/50">
                     Coming Soon
                   </div>
                 </div>
               ) : (
                 <motion.div 
                   onClick={() => handleProjectClick(project)}
                   className="block h-full cursor-pointer"
                   whileHover={{ scale: 1.02 }}
                   whileTap={{ scale: 0.98 }}
                 >
                   <div className={`${project.bgColor} ${project.borderColor} border rounded-2xl p-8 h-full flex flex-col items-center justify-center text-center hover:shadow-2xl transition-all duration-300 group-hover:border-opacity-60 backdrop-blur-sm hover:bg-slate-800/30 relative`}>
                     {/* Featured Badge */}
                     {project.featured && (
                       <div className="absolute -top-2 -right-2 bg-yellow-500 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                         ⭐ Featured
                       </div>
                     )}
                     
                     <motion.div 
                       className="text-6xl mb-4 text-slate-300"
                       whileHover={{ scale: 1.2, rotate: 10 }}
                       transition={{ duration: 0.2 }}
                     >
                       {project.icon}
                     </motion.div>
                     <h3 className={`text-2xl font-bold bg-gradient-to-r ${project.color} bg-clip-text text-transparent mb-2`}>
                       {project.title}
                     </h3>
                     <p className="text-gray-300 mb-2 text-sm">
                       {project.description}
                     </p>
                     
                     {/* Project Meta */}
                     <div className="flex items-center gap-2 mb-4 text-xs text-gray-400">
                       <span className="capitalize">{project.category}</span>
                       <span>•</span>
                       <span>{new Date(project.date).toLocaleDateString()}</span>
                     </div>
                     
                     <motion.div 
                       className={`px-6 py-2 bg-gradient-to-r ${project.color} rounded-lg text-white font-semibold shadow-lg hover:shadow-xl transition-shadow duration-200`}
                       whileHover={{ scale: 1.05 }}
                       whileTap={{ scale: 0.95 }}
                     >
                       Open Project
                     </motion.div>
                   </div>
                 </motion.div>
               )}
            </motion.div>
          ))}
        </motion.div>

        {/* Results Counter */}
        <motion.div 
          className="text-center mt-8 mb-4"
          variants={itemVariants}
        >
          <p className="text-gray-400 text-sm">
            Showing {filteredAndSortedProjects.length} of {projects.length} projects
            {filter !== 'all' && ` in ${categories.find(c => c.id === filter)?.name}`}
          </p>
        </motion.div>

         {/* Footer */}
         <motion.div 
           className="text-center mt-12"
           variants={itemVariants}
         >
           <p className="text-gray-500 text-sm">
             More projects will be added here as they are developed
           </p>
           <motion.div 
             className="mt-4 text-xs text-gray-600"
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             transition={{ delay: 2 }}
           >
             Professional Engineering Solutions by Jhon Michael Molina
           </motion.div>
         </motion.div>
       </div>

     </div>
   );
 };

export default Projects;
