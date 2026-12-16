import React from 'react';
import { 
  LayoutGrid, 
  Users, 
  ShieldCheck,
  Droplets, 
  Baby, 
  ClipboardList, 
  Building2, 
  Megaphone,
  FileBarChart,
  Heart,
  LogOut,
  Church,
  X
} from 'lucide-react';

const ClerkSidebar = ({ 
  activeTab, 
  setActiveTab, 
  onLogout, 
  userRole = 'Church Clerk',
  mobileOpen = false,
  setMobileOpen = () => {}
}) => {
  const menuItems = [
    { 
      id: 'analytics', 
      label: 'Home', 
      icon: <LayoutGrid size={20} />
    },
    { 
      id: 'admin-users', 
      label: 'Admin Users', 
      icon: <ShieldCheck size={20} />
    },
    { 
      id: 'membership', 
      label: 'Member Records', 
      icon: <Users size={20} />
    },
    { 
      id: 'baptisms', 
      label: 'Baptisms', 
      icon: <Droplets size={20} />
    },
    { 
      id: 'events', 
      label: 'Upcoming Events', 
      icon: <ClipboardList size={20} />
    },
    { 
      id: 'holycommunion', 
      label: 'Holy Communion', 
      icon: <Droplets size={20} />
    },
    { 
      id: 'dedications', 
      label: 'Child Dedications', 
      icon: <Baby size={20} />
    },
    { 
      id: 'meetings', 
      label: 'Meetings Records', 
      icon: <ClipboardList size={20} />
    },
    { 
      id: 'departments', 
      label: 'Departments & TORs', 
      icon: <Building2 size={20} />
    },
    { 
      id: 'communication', 
      label: 'Communication Hub', 
      icon: <Megaphone size={20} />
    },
    { 
      id: 'weddings', 
      label: 'Weddings & Notifs', 
      icon: <Heart size={20} />
    },
    { 
      id: 'conference-reports', 
      label: 'Conference Reports', 
      icon: <FileBarChart size={20} />
    }
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] sm:w-80 bg-[#020617] h-dvh lg:h-screen flex flex-col justify-between p-5 sm:p-6 border-r border-slate-800 flex-shrink-0 shadow-2xl font-['Plus_Jakarta_Sans',sans-serif] select-none transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      
      {/* 1. Header Section */}
      <div className="flex items-center justify-between gap-2 px-1 sm:px-2 pt-1 pb-4 border-b border-slate-800/60 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <Church size={26} />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-lg sm:text-xl font-black text-white tracking-wider uppercase leading-none truncate">
              NEWLIFE <span className="text-emerald-400">CCIS</span>
            </h1>
            <p className="text-xs text-slate-400 font-extrabold uppercase tracking-widest mt-1.5 truncate">
              {userRole} Portal
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 transition cursor-pointer shrink-0"
        >
          <X size={20} />
        </button>
      </div>

      {/* 2. Main Navigation Area */}
      <nav className="flex-1 flex flex-col justify-evenly my-3 sm:my-4 py-1 overflow-y-auto pr-1 gap-1">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3.5 sm:px-4 py-2.5 rounded-2xl transition-all duration-200 cursor-pointer ${
                isActive 
                  ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/25 lg:scale-[1.02]' 
                  : 'text-slate-300 hover:bg-slate-900/80 hover:text-white font-black'
              }`}
            >
              <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                <div className={isActive ? 'text-slate-900' : 'text-emerald-400/80'}>
                  {item.icon}
                </div>
                <span className="text-xs sm:text-sm font-black tracking-wide uppercase truncate">
                  {item.label}
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* 3. Footer / Logout Section */}
      <div className="pt-2 border-t border-slate-800/80 shrink-0">
        <button 
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-3 px-5 py-3 sm:py-3.5 rounded-2xl text-rose-400 bg-rose-500/10 hover:bg-rose-500 hover:text-white font-black text-sm uppercase tracking-wider transition-all duration-200 border border-rose-500/20 cursor-pointer shadow-sm"
        >
          <LogOut size={20} />
          <span>Log Out</span>
        </button>
      </div>

    </aside>
  );
};

export default ClerkSidebar;