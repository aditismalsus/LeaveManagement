import * as React from 'react';
import { useState, useMemo } from 'react';
import { User, LeaveBalance, LeaveRequestData, AttendanceRecord, SelectableLeaveType, LeaveType, AttendanceStatus, LeaveStatus } from '../models/types';
import { CheckCircleIcon, XCircleIcon, ClockIcon } from './icons/Icons';
import { ALL_RESTRICTED_HOLIDAYS, ALL_NATIONAL_HOLIDAYS } from '../constants/constants';

interface DashboardProps {
  user: User;
  isClockedIn: boolean;
  handleClockInOut: () => void;
  leaveBalance: LeaveBalance | null;
  leaveRequests: LeaveRequestData[];
  attendanceLog: AttendanceRecord[];
}

const getStatusStyles = (status: LeaveStatus) => {
  switch (status) {
    case LeaveStatus.Approved:
      return { icon: <CheckCircleIcon className="text-success" />, text: 'text-success' };
    case LeaveStatus.Pending:
      return { icon: <ClockIcon className="w-5 h-5 text-warning" />, text: 'text-warning' };
    case LeaveStatus.Rejected:
      return { icon: <XCircleIcon className="text-danger" />, text: 'text-danger' };
    default:
      return { icon: <ClockIcon className="w-5 h-5 text-secondary" />, text: 'text-secondary' };
  }
};

const Clock: React.FC<{ isClockedIn: boolean, handleClockInOut: () => void }> = ({ isClockedIn, handleClockInOut }) => (
    <div className="d-flex flex-column align-items-center justify-content-center p-3 text-center h-100">
        <div className={`rounded-circle d-flex align-items-center justify-content-center mb-4 transition-all duration-300 ${isClockedIn ? 'bg-danger-subtle' : 'bg-success-subtle'}`} style={{width: '12rem', height: '12rem'}}>
            <div className={`rounded-circle d-flex align-items-center justify-content-center ${isClockedIn ? 'bg-danger-subtle' : 'bg-success-subtle'}`} style={{width: '10rem', height: '10rem', border: `4px solid ${isClockedIn ? 'var(--bs-danger)' : 'var(--bs-success)'}`}}>
                <span className="fs-1 fw-bold">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
        </div>
        <button onClick={handleClockInOut} className={`btn ${isClockedIn ? 'btn-danger' : 'btn-success'} btn-lg`}>
            {isClockedIn ? 'Clock Out' : 'Clock In'}
        </button>
        <p className="text-body-secondary mt-2">
            {isClockedIn ? 'Your shift has started.' : 'You are currently clocked out.'}
        </p>
    </div>
);

const LeaveBalanceWidget: React.FC<{
    balance: LeaveBalance | null;
    requests: LeaveRequestData[];
    selectedType: SelectableLeaveType | null;
    onSelectType: (type: SelectableLeaveType | null) => void;
}> = ({ balance, requests, selectedType, onSelectType }) => {

    const currentYear = new Date().getFullYear();

    const takenLeaves = useMemo(() => {
        const taken: { [key in LeaveType]?: number } = {};
        Object.values(LeaveType).forEach(lt => (taken[lt] = 0));

        requests
            .filter(r => (r.status === LeaveStatus.Approved || r.status === LeaveStatus.Pending))
            .forEach(r => {
                const requestYearStart = new Date(r.startDate).getFullYear();
                const requestYearEnd = new Date(r.endDate).getFullYear();
                
                // Only process if the request touches the current year
                if (requestYearStart > currentYear || requestYearEnd < currentYear) {
                    return;
                }

                let diffDays = 0;
                
                if (r.recurrence) {
                    const yearStartDate = new Date(currentYear, 0, 1);
                    const yearEndDate = new Date(currentYear, 11, 31);
                    
                    const effectiveStart = new Date(r.startDate) > yearStartDate ? new Date(r.startDate) : yearStartDate;
                    const effectiveEnd = new Date(r.endDate) < yearEndDate ? new Date(r.endDate) : yearEndDate;
                    effectiveStart.setHours(0, 0, 0, 0);
                    effectiveEnd.setHours(0, 0, 0, 0);

                    let count = 0;
                    if (effectiveStart <= effectiveEnd) {
                        const current = new Date(effectiveStart);
                        while (current <= effectiveEnd) {
                            if (r.recurrence.frequency === 'weekly' && r.recurrence.weeklyDays) {
                                if (r.recurrence.weeklyDays.includes(current.getDay())) {
                                    count++;
                                }
                            } else if (r.recurrence.frequency === 'monthly' && r.recurrence.monthlyDay) {
                                if (current.getDate() === r.recurrence.monthlyDay) {
                                    count++;
                                }
                            }
                            current.setDate(current.getDate() + 1);
                        }
                    }
                    diffDays = r.halfDay ? count * 0.5 : count;

                } else {
                    const start = new Date(r.startDate);
                    const end = new Date(r.endDate);
                    
                    const effectiveStart = start.getFullYear() < currentYear ? new Date(currentYear, 0, 1) : start;
                    const effectiveEnd = end.getFullYear() > currentYear ? new Date(currentYear, 11, 31) : end;

                    if (r.halfDay) {
                        diffDays = (start.getFullYear() === currentYear) ? 0.5 : 0;
                    } else if (effectiveEnd >= effectiveStart) {
                        const diffTime = Math.abs(effectiveEnd.getTime() - effectiveStart.getTime());
                        diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
                    }
                }

                if (taken[r.leaveType] !== undefined) {
                    taken[r.leaveType]! += diffDays;
                }
            });

        return taken as { [key in LeaveType]: number };
    }, [requests, currentYear]);


    if (!balance) {
        return <div className="p-3 text-center text-body-secondary">Loading balance...</div>;
    }
    
    const allLeaveItems = [
        { type: LeaveType.Sick, label: 'Sick Leave', total: balance.sick, icon: 'bi-bandaid text-danger' },
        { type: LeaveType.Earned, label: 'Earned Leave', total: balance.earned, icon: 'bi-sun text-warning' },
        { type: LeaveType.RestrictedHoliday, label: 'Restricted Holiday', total: balance.restricted, icon: 'bi-star text-info' },
        { type: LeaveType.Maternity, label: 'Maternity Leave', total: balance.maternity, icon: 'bi-person-heart text-danger-emphasis' },
        { type: LeaveType.Paternity, label: 'Paternity Leave', total: balance.paternity, icon: 'bi-person-arms-up text-primary' },
    ];

    const wfhItem = { type: LeaveType.WorkFromHome, label: 'Work From Home', icon: 'bi-house-door text-success-emphasis' };

    const leaveItems = allLeaveItems.filter(item => {
        // FIX: Corrected typo from `LeaveType.Paternity` to `LeaveType.Paternity`.
        if (item.type === LeaveType.Maternity || item.type === LeaveType.Paternity) {
            const taken = takenLeaves[item.type];
            // Show if there's a balance or if any leave was taken this year
            return item.total > 0 || taken > 0;
        }
        return true; // Show all other leave types
    });

    return (
        <div className="p-3 h-100">
            <h3 className="h5 mb-3">Leave Balance ({currentYear})</h3>
            <div className="list-group list-group-flush">
                {leaveItems.map(({ type, label, total, icon }) => {
                    const taken = takenLeaves[type];
                    const remaining = total - taken;
                    return (
                        <div
                            key={type}
                            onClick={() => onSelectType(selectedType === type ? null : type)}
                            className={`list-group-item list-group-item-action ${selectedType === type ? 'active' : ''}`}
                            role="button"
                        >
                            <div className="d-flex w-100 justify-content-between">
                                <h6 className="mb-1 d-flex align-items-center gap-2"><i className={icon}></i> {label}</h6>
                                <small className="fw-bold">
                                    <span >{taken}</span>
                                    <span className="text-body-tertiary mx-1">|</span>
                                    <span className="text-success">{remaining}</span>
                                </small>
                            </div>
                            <small className="text-body-secondary d-block text-end">Taken | Remaining</small>
                        </div>
                    );
                })}

                <div
                    onClick={() => onSelectType(selectedType === LeaveType.WorkFromHome ? null : LeaveType.WorkFromHome)}
                    className={`list-group-item list-group-item-action ${selectedType === LeaveType.WorkFromHome ? 'active' : ''}`}
                    role="button"
                >
                    <div className="d-flex w-100 justify-content-between align-items-center">
                        <h6 className="mb-0 d-flex align-items-center gap-2"><i className={wfhItem.icon}></i> {wfhItem.label}</h6>
                        <span className="fw-bold">{(takenLeaves[LeaveType.WorkFromHome] || 0)} Days</span>
                    </div>
                </div>

                <div
                    onClick={() => onSelectType(selectedType === 'Unplanned' ? null : 'Unplanned')}
                    className={`list-group-item list-group-item-action ${selectedType === 'Unplanned' ? 'active' : ''}`}
                    role="button"
                >
                    <div className="d-flex w-100 justify-content-between align-items-center">
                         <h6 className="mb-0 d-flex align-items-center gap-2"><i className="bi-exclamation-triangle text-warning-emphasis"></i> Unplanned</h6>
                         <span className="fw-bold">{balance.unplanned} Days</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

const LeaveDetailsTable: React.FC<{
  leaveType: SelectableLeaveType;
  requests: LeaveRequestData[];
  attendance: AttendanceRecord[];
  onClose: () => void;
}> = ({ leaveType, requests, attendance, onClose }) => {
    const currentYear = new Date().getFullYear();

    const details = useMemo(() => {
        if (leaveType === 'Unplanned') {
            return attendance
                .filter(r => r.status === AttendanceStatus.Absent && new Date(r.date).getFullYear() === currentYear)
                .map(r => ({ id: r.id, date: r.date, status: r.status }))
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        } else {
            return requests
                .filter(r => r.leaveType === leaveType && new Date(r.startDate).getFullYear() === currentYear)
                .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
        }
    }, [leaveType, requests, attendance, currentYear]);

    const title = `${leaveType === 'Work From Home' ? 'WFH' : leaveType} Details (${currentYear})`;

    return (
        <div className="card shadow-sm">
            <div className="card-header d-flex justify-content-between align-items-center">
                <h3 className="h5 mb-0">{title}</h3>
                <button onClick={onClose} className="btn-close" aria-label="Close details"></button>
            </div>
            <div className="card-body">
                {details.length > 0 ? (
                    <div className="table-responsive">
                        <table className="table table-hover">
                            <thead>
                                <tr>
                                    {leaveType === 'Unplanned' ? (
                                        <>
                                            <th scope="col">Date</th>
                                            <th scope="col">Status</th>
                                        </>
                                    ) : (
                                        <>
                                            <th scope="col">Start Date</th>
                                            <th scope="col">End Date</th>
                                            <th scope="col">Status</th>
                                            <th scope="col">Description</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {details.map(item => {
                                    if ('reason' in item) { // LeaveRequestData
                                        const { icon, text } = getStatusStyles(item.status);
                                        return (
                                            <tr key={item.id}>
                                                <td>{item.startDate}</td>
                                                <td>{item.endDate}</td>
                                                <td><span className={`d-flex align-items-center gap-1 ${text}`}>{icon} {item.status}</span></td>
                                                <td>{item.reason}</td>
                                            </tr>
                                        );
                                    } else { // Unplanned leave (AttendanceRecord)
                                        return (
                                            <tr key={item.id}>
                                                <td>{item.date}</td>
                                                <td><span className="text-danger">{item.status}</span></td>
                                            </tr>
                                        );
                                    }
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-5 text-body-secondary">
                        <p>No records found for {leaveType} in {currentYear}.</p>
                    </div>
                )}
            </div>
        </div>
    );
};


const Dashboard: React.FC<DashboardProps> = ({ user, isClockedIn, handleClockInOut, leaveBalance, leaveRequests, attendanceLog }) => {
  const [selectedLeaveType, setSelectedLeaveType] = useState<SelectableLeaveType | null>(null);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const upcomingHolidays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentYear = today.getFullYear();

    const holidays: { name: string; date: string; type: string; }[] = [];

    // Add national holidays
    const nationalHolidays = ALL_NATIONAL_HOLIDAYS.map(h => ({ ...h, type: 'National Holiday' }));
    holidays.push(...nationalHolidays);

    // Add restricted holidays
    const rhDates = ALL_RESTRICTED_HOLIDAYS.map(h => ({ ...h, type: 'Restricted Holiday' }));
    holidays.push(...rhDates);

    // Add birthday for current and next year to handle year-end cases
    const [month, day] = user.birthday.split('-');
    [currentYear, currentYear + 1].forEach(year => {
        const birthdayDateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isBirthdayTaken = leaveRequests.some(r => 
            r.leaveType === LeaveType.RestrictedHoliday && 
            r.startDate === birthdayDateString && 
            (r.status === LeaveStatus.Approved || r.status === LeaveStatus.Pending)
        );
        if (!isBirthdayTaken) {
            holidays.push({ name: 'Your Birthday', date: birthdayDateString, type: 'Restricted Holiday (Special)' });
        }
    });
    
    return holidays
      .filter(h => new Date(h.date + 'T00:00:00') >= today)
      .filter((h, index, self) => index === self.findIndex(t => t.date === h.date)) // Remove duplicates
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [user.birthday, leaveRequests]);


  return (
    <div className="d-grid gap-3">
      <div>
        <h2 className="display-6 fw-bold">{getGreeting()}, {user.name.split(' ')[0]}!</h2>
        <p className="text-body-secondary">Here's your dashboard for today.</p>
      </div>

      <div className="row g-3">
        <div className="col-lg-8">
            <div className="card shadow-sm h-100">
                <Clock isClockedIn={isClockedIn} handleClockInOut={handleClockInOut} />
            </div>
        </div>
        <div className="col-lg-4">
            <div className="card shadow-sm h-100">
                <LeaveBalanceWidget 
                  balance={leaveBalance} 
                  requests={leaveRequests} 
                  selectedType={selectedLeaveType} 
                  onSelectType={setSelectedLeaveType} 
                />
            </div>
        </div>
      </div>
      
       <div className="card shadow-sm">
            <div className="card-body">
                <h3 className="h5 mb-3 d-flex align-items-center gap-2"><i className="bi bi-calendar3"></i> Upcoming Holidays</h3>
                <ul className="list-group list-group-flush">
                    {upcomingHolidays.slice(0, 10).map(holiday => ( // Show top 10 upcoming
                        <li key={holiday.date} className="list-group-item d-flex justify-content-between align-items-center px-0">
                            <div>
                                <p className="fw-medium mb-0">{holiday.name}</p>
                                <p className="small text-body-secondary mb-0">{holiday.type}</p>
                            </div>
                            <span className={`fw-semibold ${holiday.type.includes('National') ? 'text-primary' : 'text-info'}`}>
                                {new Date(holiday.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                        </li>
                    ))}
                    {upcomingHolidays.length === 0 && (
                        <li className="list-group-item px-0 text-center text-body-secondary">No upcoming holidays.</li>
                    )}
                </ul>
            </div>
        </div>

        {selectedLeaveType && (
            <LeaveDetailsTable
                leaveType={selectedLeaveType}
                requests={leaveRequests}
                attendance={attendanceLog}
                onClose={() => setSelectedLeaveType(null)}
            />
        )}
    </div>
  );
};

export default Dashboard;
