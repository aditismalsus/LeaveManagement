import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import Header from './Header';
import Dashboard from './Dashboard';
import AttendanceLog from './AttendanceLog';
import LeaveManagement from './LeaveManagement';
import { User, AttendanceRecord, LeaveRequestData, LeaveBalance, ActiveTab } from '../models/types';
import { fetchDashboardData, fetchAttendanceLog, fetchLeaveRequests } from '../services/mockApiService';
import { DUMMY_USER } from '../constants/constants';
import { IZenithProps } from './IZenithProps';
import styles from '../ZenithWebPart.module.scss';

const Zenith: React.FC<IZenithProps> = (props) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>(ActiveTab.Dashboard);
  const [user] = useState<User>(DUMMY_USER);
  const [isClockedIn, setIsClockedIn] = useState<boolean>(false);
  const [attendanceLog, setAttendanceLog] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestData[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadDashboardData = useCallback(async () => {
    const data = await fetchDashboardData();
    setIsClockedIn(data.isClockedIn);
    setLeaveBalance(data.leaveBalance);
  }, []);
  
  const loadAttendanceLog = useCallback(async () => {
    const data = await fetchAttendanceLog();
    setAttendanceLog(data);
  }, []);

  const loadLeaveRequests = useCallback(async () => {
    const data = await fetchLeaveRequests();
    setLeaveRequests(data);
  }, []);

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      await Promise.all([
        loadDashboardData(),
        loadAttendanceLog(),
        loadLeaveRequests(),
      ]);
      setIsLoading(false);
    };

    loadInitialData();
  }, [loadDashboardData, loadAttendanceLog, loadLeaveRequests]);
  
  const handleClockInOut = () => {
    setIsClockedIn(prev => !prev);
    // In a real app, this would also update the attendance log
  };

  const handleAddLeaveRequest = (newRequest: LeaveRequestData) => {
    setLeaveRequests(prev => [newRequest, ...prev]);
  };
  
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
          <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case ActiveTab.Dashboard:
        return <Dashboard 
                  user={user} 
                  isClockedIn={isClockedIn} 
                  handleClockInOut={handleClockInOut} 
                  leaveBalance={leaveBalance} 
                  attendanceLog={attendanceLog}
                  leaveRequests={leaveRequests}
                />;
      case ActiveTab.Attendance:
        return <AttendanceLog records={attendanceLog} />;
      case ActiveTab.Leave:
        return <LeaveManagement user={user} requests={leaveRequests} onAddRequest={handleAddLeaveRequest} leaveBalance={leaveBalance} />;
      default:
        return <Dashboard 
                  user={user} 
                  isClockedIn={isClockedIn} 
                  handleClockInOut={handleClockInOut} 
                  leaveBalance={leaveBalance} 
                  attendanceLog={attendanceLog}
                  leaveRequests={leaveRequests}
                />;
    }
  };

  return (
    <div className={`${styles.zenith} min-vh-100`}>
      <Header user={user} activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="container-fluid p-3 p-lg-4">
        {renderContent()}
      </main>
    </div>
  );
};

export default Zenith;