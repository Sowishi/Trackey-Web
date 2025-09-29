import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const Projects = () => {
  const navigate = useNavigate();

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
      path: '/project-capiz-$2y$10$Op7CVkmQekB3MEaw15KxQuXU0.lLyIBTsfdQXIB8eEPTPS0r3MZyu'
    },
    {
      id: 'basud-mogwai',
      title: 'Basud Mogwai',
      description: 'Project SPARK: Prototype Solar-Powered Automated SMART Wire Fault Detector, Isolation, and Monitoring System',
      icon: '⚡',
      color: 'from-green-600 to-green-800',
      bgColor: 'bg-green-800/20',
      borderColor: 'border-green-600/30',
      path: 'https://basud-mogwai.web.app/'
    },
    {
      id: 'trackey',
      title: 'Trackey',
      description: 'RFID Key Tracking and Management System',
      icon: '🔑',
      color: 'from-blue-600 to-blue-800',
      bgColor: 'bg-blue-800/20',
      borderColor: 'border-blue-600/30',
      path: '/trackey'
    },
    {
      id: 'struxis',
      title: 'Struxis',
      description: 'Advanced Structural Analysis and Design Platform',
      icon: '🏗️',
      color: 'from-purple-600 to-purple-800',
      bgColor: 'bg-purple-800/20',
      borderColor: 'border-purple-600/30',
      path: '/Struxis'
    },
    {
      id: 'sophie-red-hotel',
      title: 'Sophie Red Hotel',
      description: 'Hotel Management and Booking System',
      icon: '🏨',
      color: 'from-red-600 to-red-800',
      bgColor: 'bg-red-800/20',
      borderColor: 'border-red-600/30',
      path: 'https://sophieredhotel-31a68.web.app/'
    },
    {
      id: 'alien-finder',
      title: 'Alien Finder',
      description: 'Space Exploration and Discovery Platform',
      icon: '👽',
      color: 'from-indigo-600 to-indigo-800',
      bgColor: 'bg-indigo-800/20',
      borderColor: 'border-indigo-600/30',
      path: 'https://curiosity-2a56a.web.app/'
    },
    {
      id: 'eticket',
      title: 'Eticket',
      description: 'Online Ticket Enforcer System',
      icon: '🎫',
      color: 'from-orange-600 to-orange-800',
      bgColor: 'bg-orange-800/20',
      borderColor: 'border-orange-600/30',
      path: 'https://etik-3caa6.web.app/'
    },
    {
      id: 'pixel-portfolio',
      title: 'Pixel Portfolio',
      description: 'Personal Portfolio and Showcase',
      icon: '👨‍💻',
      color: 'from-cyan-600 to-cyan-800',
      bgColor: 'bg-cyan-800/20',
      borderColor: 'border-cyan-600/30',
      path: 'https://pixel-portfolio-10b10.web.app/'
    },
    {
      id: 'supply-equipment',
      title: 'Supply & Equipment',
      description: 'Inventory Management and Supply Tracking System',
      icon: '📦',
      color: 'from-emerald-600 to-emerald-800',
      bgColor: 'bg-emerald-800/20',
      borderColor: 'border-emerald-600/30',
      path: 'https://supply-and-equipment-8df9f.web.app/'
    },
    {
      id: 'vivid-comics',
      title: 'Vivid Comics',
      description: 'Digital Comics and Entertainment Platform',
      icon: '📚',
      color: 'from-pink-600 to-pink-800',
      bgColor: 'bg-pink-800/20',
      borderColor: 'border-pink-600/30',
      path: 'https://v1vid-6b45d.web.app/'
    },
    {
      id: 'razon-pos',
      title: 'Razon by Glenn POS',
      description: 'Point of Sale System for Razon Restaurant',
      icon: '🍜',
      color: 'from-amber-600 to-amber-800',
      bgColor: 'bg-amber-800/20',
      borderColor: 'border-amber-600/30',
      path: 'https://razon-f5c95.web.app/'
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
          className="text-center mb-12"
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
             className="text-xl text-gray-400 max-w-2xl mx-auto"
             variants={itemVariants}
           >
             Select a project to explore and manage your applications
           </motion.p>
        </motion.div>

        {/* Projects Grid */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          variants={containerVariants}
        >
          {projects.map((project, index) => (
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
                   <div className={`${project.bgColor} ${project.borderColor} border rounded-2xl p-8 h-full flex flex-col items-center justify-center text-center hover:shadow-2xl transition-all duration-300 group-hover:border-opacity-60 backdrop-blur-sm hover:bg-slate-800/30`}>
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
                     <p className="text-gray-300 mb-4">
                       {project.description}
                     </p>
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

         {/* Footer */}
         <motion.div 
           className="text-center mt-16"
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
             Professional Engineering Solutions
           </motion.div>
         </motion.div>
       </div>

     </div>
   );
 };

export default Projects;
