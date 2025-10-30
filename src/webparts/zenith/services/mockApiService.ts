import { AttendanceRecord, AttendanceStatus, LeaveRequestData, LeaveStatus, LeaveType, LeaveBalance } from '../models/types';
import { ALL_NATIONAL_HOLIDAYS, DUMMY_USER } from '../constants/constants';

// Generates a more realistic, multi-month attendance history.
const generateMockAttendance = (): AttendanceRecord[] => {
    const records: AttendanceRecord[] = [];
    const today = new Date(); // Use a fixed date for consistent mock data
    
    const startDate = new Date(today);
    startDate.setMonth(startDate.getMonth() - 3); // Go back 3 months
    startDate.setDate(1);

    let idCounter = 1;

    for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
        const isoDate = d.toISOString().split('T')[0];
        const dayOfWeek = d.getDay();

        let record: Partial<AttendanceRecord> = {
            id: `att${idCounter++}`,
            date: isoDate,
            clockIn: null,
            clockOut: null,
            totalHours: null,
        };

        if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
            record.status = AttendanceStatus.Weekend;
        } else {
            // Randomly assign statuses for weekdays
            const rand = Math.random();
            if (rand < 0.85) { // 85% chance of being present
                const clockInHour = 8 + Math.floor(Math.random() * 2); // 8-9
                const clockInMinute = Math.floor(Math.random() * 60);
                const clockOutHour = 17 + Math.floor(Math.random() * 2); // 17-18
                const clockOutMinute = Math.floor(Math.random() * 60);
                
                const clockInTime = new Date(d);
                clockInTime.setHours(clockInHour, clockInMinute);
                
                const clockOutTime = new Date(d);
                clockOutTime.setHours(clockOutHour, clockOutMinute);

                const totalMs = clockOutTime.getTime() - clockInTime.getTime();
                const totalHours = Math.floor(totalMs / (1000 * 60 * 60));
                const totalMinutes = Math.floor((totalMs % (1000 * 60 * 60)) / (1000 * 60));

                record = {
                    ...record,
                    clockIn: clockInTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    clockOut: clockOutTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    totalHours: `${totalHours}h ${totalMinutes}m`,
                    status: AttendanceStatus.Present
                };
            } else if (rand < 0.95) { // 10% chance of being on leave
                record.status = AttendanceStatus.OnLeave;
            } else { // 5% chance of being absent
                record.status = AttendanceStatus.Absent;
            }
        }
        records.push(record as AttendanceRecord);
    }
    
    // Use national holidays from constants
    const holidays = Object.fromEntries(
        ALL_NATIONAL_HOLIDAYS.map(h => [h.date, h.name])
    );

    records.forEach(r => {
        if(holidays[r.date]) {
            r.status = AttendanceStatus.Holiday;
            r.clockIn = null;
            r.clockOut = null;
            r.totalHours = null;
        }
    });

    return records;
};

const MOCK_ATTENDANCE_LOG: AttendanceRecord[] = generateMockAttendance();


const MOCK_LEAVE_REQUESTS: LeaveRequestData[] = [
  { 
    id: 'lr-wfh-recurring', 
    leaveType: LeaveType.WorkFromHome, 
    startDate: '2024-08-01', 
    endDate: '2024-12-31', 
    reason: 'WFH every Friday.', 
    status: LeaveStatus.Approved,
    recurrence: {
      frequency: 'weekly',
      weeklyDays: [5], // Friday
    }
  },
  { id: 'lr-wfh', leaveType: LeaveType.WorkFromHome, startDate: '2024-08-05', endDate: '2024-08-06', reason: 'Project deadline.', status: LeaveStatus.Approved },
  { id: 'lr-hd', leaveType: LeaveType.Sick, startDate: '2024-07-25', endDate: '2024-07-25', reason: 'Migraine.', status: LeaveStatus.Approved, halfDay: 'First Half' },
  { id: 'lr-pat', leaveType: LeaveType.Paternity, startDate: '2024-05-20', endDate: '2024-05-29', reason: 'Paternity leave.', status: LeaveStatus.Approved },
  { id: 'lr2', leaveType: LeaveType.Sick, startDate: '2024-07-19', endDate: '2024-07-19', reason: 'Fever and cold.', status: LeaveStatus.Approved },
  { id: 'lr3', leaveType: LeaveType.Earned, startDate: '2024-06-10', endDate: '2024-06-14', reason: 'Vacation with family.', status: LeaveStatus.Approved },
  { id: 'lr5', leaveType: LeaveType.Sick, startDate: '2023-12-26', endDate: '2023-12-26', reason: 'Previous year sick leave.', status: LeaveStatus.Approved },
  { id: 'lr6', leaveType: LeaveType.RestrictedHoliday, startDate: '2024-09-07', endDate: '2024-09-07', reason: 'Ganesh Chaturthi.', status: LeaveStatus.Approved },
  { id: 'lr7', leaveType: LeaveType.Sick, startDate: '2024-08-12', endDate: '2024-08-12', reason: 'Doctor appointment.', status: LeaveStatus.Approved },
];

const BASE_LEAVE_ALLOCATION = {
  sick: 6,
  earned: 12,
  restricted: 3,
};

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const fetchDashboardData = async (): Promise<{ isClockedIn: boolean; leaveBalance: LeaveBalance }> => {
  await delay(500);
  
  const currentYear = new Date().getFullYear();
  const unplannedLeavesCount = MOCK_ATTENDANCE_LOG.filter(r => 
      new Date(r.date).getFullYear() === currentYear && r.status === AttendanceStatus.Absent
  ).length;

  let maternityAllocation = 0;
  let paternityAllocation = 0;

  if (DUMMY_USER.gender === 'Female') {
    maternityAllocation = 180;
  } else if (DUMMY_USER.gender === 'Male' && DUMMY_USER.maritalStatus === 'Married') {
    paternityAllocation = 15;
  }
  
  const leaveBalance: LeaveBalance = {
      ...BASE_LEAVE_ALLOCATION,
      maternity: maternityAllocation,
      paternity: paternityAllocation,
      unplanned: unplannedLeavesCount
  };

  return {
    isClockedIn: false,
    leaveBalance: leaveBalance,
  };
};

export const fetchAttendanceLog = async (): Promise<AttendanceRecord[]> => {
  await delay(800);
  return [...MOCK_ATTENDANCE_LOG];
};

export const fetchLeaveRequests = async (): Promise<LeaveRequestData[]> => {
  await delay(1000);
  return [...MOCK_LEAVE_REQUESTS];
};

export const submitLeaveRequest = async (request: Omit<LeaveRequestData, 'id' | 'status'>): Promise<LeaveRequestData> => {
  await delay(700);
  const newRequest: LeaveRequestData = {
    ...request,
    id: `lr${Date.now()}`,
    status: LeaveStatus.Pending,
  };
  // In a real app, you would add this to the server-side data
  MOCK_LEAVE_REQUESTS.unshift(newRequest); 
  return newRequest;
};
