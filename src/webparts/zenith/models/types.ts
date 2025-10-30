// FIX: Removed self-import of 'User' to resolve a name conflict.
export enum ActiveTab {
    Dashboard = 'Dashboard',
    Attendance = 'Attendance',
    Leave = 'Leave',
}

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
  birthday: string; // MM-DD format
  gender: 'Male' | 'Female';
  maritalStatus: 'Single' | 'Married';
}

export enum AttendanceStatus {
  Present = 'Present',
  Absent = 'Absent',
  OnLeave = 'On Leave',
  Holiday = 'Holiday',
  Processing = 'Processing',
  Weekend = 'Weekend',
  Upcoming = 'Upcoming',
}

export interface AttendanceRecord {
  id: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  totalHours: string | null;
  status: AttendanceStatus;
}

export enum LeaveStatus {
  Pending = 'Pending',
  Approved = 'Approved',
  Rejected = 'Rejected',
}

export enum LeaveType {
  Sick = 'Sick',
  Earned = 'Earned',
  RestrictedHoliday = 'Restricted Holiday',
  Maternity = 'Maternity',
  Paternity = 'Paternity',
  WorkFromHome = 'Work From Home',
}

export type SelectableLeaveType = LeaveType | 'Unplanned';

export interface RecurrenceRule {
  frequency: 'weekly' | 'monthly';
  weeklyDays?: number[]; // Day of week, 0=Sun, 1=Mon, ..., 6=Sat
  monthlyDay?: number; // Day of month, 1-31
}


export interface LeaveRequestData {
  id: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  halfDay?: 'First Half' | 'Second Half' | null;
  recurrence?: RecurrenceRule | null;
}

export interface LeaveBalance {
  sick: number;
  earned: number;
  unplanned: number;
  restricted: number;
  maternity: number;
  paternity: number;
}
