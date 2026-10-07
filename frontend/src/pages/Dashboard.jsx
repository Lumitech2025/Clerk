import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

// Standardized Import Paths (Ensure directory names on disk match casing exactly)
import ClerkPortal from '../Portals/Clerk/ClerkDashboard';
import PastorDashboard from '../Portals/Pastor/PastorDashboard';
import ElderDashboard from '../Portals/Elders/ElderDashboard';
import DepartmentDashboard from '../Portals/Department/DepartmentDashboard';
import CommunicationDashboard from '../Portals/Communication/CommunicationDashboard';
import MemberDashboard from '../Portals/Members/MemberPortal';

const Dashboard = () => {
  const { user, loading } = useContext(AuthContext);

  // 1. Prevent execution before AuthContext finishes loading user state
  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', backgroundColor: '#020617', height: '100vh', color: '#fff' }}>
        <p>Loading session details...</p>
      </div>
    );
  }

  // 2. Safe designation resolution with lowest privilege ('MEMBER') as fallback
  const userDesignation = (user?.designation || user?.role || 'MEMBER').toUpperCase();

  switch (userDesignation) {
    case 'CLERK':
      return <ClerkPortal />;

    case 'PASTOR':
      return <PastorDashboard />;

    case 'ELDER':
      return <ElderDashboard />;

    case 'DEPT_LEADER':
      return <DepartmentDashboard />;

    case 'COMMUNICATION':
      return <CommunicationDashboard />;

    case 'MEMBER':
    case 'MEMBERS':
      return <MemberDashboard />;

    default:
      return (
        <div style={{ padding: '40px', textAlign: 'center', backgroundColor: '#020617', height: '100vh', color: '#fff' }}>
          <h2>Welcome, {user?.first_name || user?.username || 'Member'}!</h2>
          <p style={{ color: '#94a3b8', marginTop: '10px' }}>
            The module for <strong>{userDesignation}</strong> is under active development.
          </p>
        </div>
      );
  }
};

export default Dashboard;