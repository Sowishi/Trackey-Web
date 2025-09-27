import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Projects = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleProjectClick = (project) => {
    if (project.disabled) return;
    
    // If it's trackey or struxis, navigate directly without password
    if (project.id === 'trackey' || project.id === 'struxis') {
      navigate(project.path);
      return;
    }
    
    setSelectedProject(project);
    setIsModalOpen(true);
    setPassword('');
    setError('');
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProject(null);
    setPassword('');
    setError('');
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simulate loading delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Check password based on project
    const isCorrectPassword = 
      (selectedProject.id === 'project-capiz' && password === 'default123') ||
      (selectedProject.id === 'basud-mogwai' && password === 'mogwai123');

    if (isCorrectPassword) {
      // Check if it's an external link
      if (selectedProject.path.startsWith('http')) {
        // Open external link in new tab
        window.open(selectedProject.path, '_blank');
        handleCloseModal();
      } else {
        // Navigate to internal project
        navigate(selectedProject.path);
      }
    } else {
      setError('Invalid password. Please try again.');
      setIsLoading(false);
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
             2025 Projects. Engr Xyzel John Oribiana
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

       {/* Password Modal */}
       <AnimatePresence>
         {isModalOpen && (
           <motion.div
             className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             exit={{ opacity: 0 }}
             onClick={handleCloseModal}
           >
             <motion.div
               className="bg-slate-800/90 backdrop-blur-sm border border-slate-600/50 rounded-2xl p-8 max-w-md w-full shadow-2xl"
               initial={{ scale: 0.8, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               exit={{ scale: 0.8, opacity: 0 }}
               onClick={(e) => e.stopPropagation()}
             >
               {/* Modal Header */}
               <div className="text-center mb-8">
                 <motion.div
                   className="text-6xl mb-4"
                   initial={{ scale: 0 }}
                   animate={{ scale: 1 }}
                   transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                 >
                   {selectedProject?.icon}
                 </motion.div>
                 <motion.h2
                   className="text-2xl font-bold bg-gradient-to-r from-slate-200 to-gray-400 bg-clip-text text-transparent mb-2"
                   initial={{ opacity: 0, y: 20 }}
                   animate={{ opacity: 1, y: 0 }}
                   transition={{ delay: 0.3 }}
                 >
                   {selectedProject?.title}
                 </motion.h2>
                 <motion.p
                   className="text-gray-400 text-sm"
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   transition={{ delay: 0.4 }}
                 >
                   {selectedProject?.path.startsWith('http') 
                     ? 'Enter password to open external project' 
                     : 'Enter password to access this project'
                   }
                 </motion.p>
               </div>

               {/* Password Form */}
               <motion.form
                 onSubmit={handlePasswordSubmit}
                 className="space-y-6"
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 transition={{ delay: 0.5 }}
               >
                 <div>
                   <label htmlFor="modal-password" className="block text-sm font-medium text-gray-300 mb-2">
                     Password
                   </label>
                   <motion.input
                     type="password"
                     id="modal-password"
                     value={password}
                     onChange={(e) => setPassword(e.target.value)}
                     className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent transition-all duration-200"
                     placeholder="Enter project password"
                     disabled={isLoading}
                     autoFocus
                   />
                   {error && (
                     <motion.p
                       className="mt-2 text-red-400 text-sm"
                       initial={{ opacity: 0, y: -10 }}
                       animate={{ opacity: 1, y: 0 }}
                       transition={{ duration: 0.3 }}
                     >
                       {error}
                     </motion.p>
                   )}
                 </div>

                 <div className="flex gap-3">
                   <motion.button
                     type="button"
                     onClick={handleCloseModal}
                     className="flex-1 bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 font-semibold py-3 px-6 rounded-lg transition-all duration-200"
                     whileHover={{ scale: 1.02 }}
                     whileTap={{ scale: 0.98 }}
                     disabled={isLoading}
                   >
                     Cancel
                   </motion.button>
                   <motion.button
                     type="submit"
                     disabled={isLoading}
                     className="flex-1 bg-gradient-to-r from-slate-600 to-slate-800 hover:from-slate-500 hover:to-slate-700 disabled:from-slate-600 disabled:to-slate-600 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl disabled:cursor-not-allowed"
                     whileHover={{ scale: isLoading ? 1 : 1.02 }}
                     whileTap={{ scale: isLoading ? 1 : 0.98 }}
                   >
                     {isLoading ? (
                       <>
                         <motion.div
                           className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                           animate={{ rotate: 360 }}
                           transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                         />
                         Verifying...
                       </>
                     ) : (
                       <>
                         <span>{selectedProject?.path.startsWith('http') ? '🌐' : '🔐'}</span>
                         {selectedProject?.path.startsWith('http') ? 'Open Project' : 'Access Project'}
                       </>
                     )}
                   </motion.button>
                 </div>
               </motion.form>
             </motion.div>
           </motion.div>
         )}
       </AnimatePresence>
     </div>
   );
 };

export default Projects;
