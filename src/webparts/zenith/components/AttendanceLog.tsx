import * as React from 'react';
import { useState, useMemo } from 'react';
import { AttendanceRecord, AttendanceStatus } from '../models/types';

interface AttendanceLogProps {
  records: AttendanceRecord[];
}

const getStatusBadgeClass = (status: AttendanceStatus): string => {
  switch (status) {
    case AttendanceStatus.Present:
      return 'text-bg-success';
    case AttendanceStatus.Absent:
      return 'text-bg-danger';
    case AttendanceStatus.OnLeave:
      return 'text-bg-warning';
    case AttendanceStatus.Holiday:
      return 'text-bg-info';
    case AttendanceStatus.Weekend:
      return 'text-bg-secondary';
    case AttendanceStatus.Upcoming:
      return 'text-bg-light';
    default:
      return 'text-bg-light';
  }
};

const parseHoursStringToMinutes = (timeString: string | null): number => {
    if (!timeString) return 0;
    const hoursMatch = timeString.match(/(\d+)\s*h/);
    const minutesMatch = timeString.match(/(\d+)\s*m/);
    const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
    const minutes = minutesMatch ? parseInt(minutesMatch[1], 10) : 0;
    return hours * 60 + minutes;
};

const formatMinutesToHoursString = (totalMinutes: number): string => {
    if (totalMinutes < 0) totalMinutes = 0;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
};

const getRowClass = (record: AttendanceRecord): string => {
    const EXPECTED_MINUTES_PER_DAY = 9 * 60;
    const workedMinutes = parseHoursStringToMinutes(record.totalHours);

    if (record.status === AttendanceStatus.OnLeave) {
        return 'table-warning';
    }
    if (record.status === AttendanceStatus.Absent) {
        return 'table-danger';
    }
    if (record.status === AttendanceStatus.Present && workedMinutes > 0 && workedMinutes < EXPECTED_MINUTES_PER_DAY) {
        return 'table-danger';
    }
    return '';
};


const AttendanceLog: React.FC<AttendanceLogProps> = ({ records }) => {
  const [viewDate, setViewDate] = useState(new Date());

  const handlePrevMonth = () => {
    setViewDate(current => {
      const newDate = new Date(current.getFullYear(), current.getMonth() - 1, 1);
      return newDate;
    });
  };

  const handleNextMonth = () => {
    setViewDate(current => {
      const newDate = new Date(current.getFullYear(), current.getMonth() + 1, 1);
      return newDate;
    });
  };

  const isNextMonthButtonDisabled = useMemo(() => {
    const today = new Date();
    return viewDate.getFullYear() > today.getFullYear() || 
           (viewDate.getFullYear() === today.getFullYear() && viewDate.getMonth() >= today.getMonth());
  }, [viewDate]);

  const { monthRecords, summary } = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const currentMonthRecords: AttendanceRecord[] = [];
    const recordsMap = new Map(records.map(r => [r.date, r]));

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateString = date.toISOString().split('T')[0];
        
        const existingRecord = recordsMap.get(dateString);
        if (existingRecord) {
            currentMonthRecords.push(existingRecord as AttendanceRecord);
        } else {
            const dayOfWeek = date.getDay();
            let status: AttendanceStatus;
            
            if (date > today) {
                status = AttendanceStatus.Upcoming;
            } else if (dayOfWeek === 0 || dayOfWeek === 6) {
                status = AttendanceStatus.Weekend;
            } else {
                status = AttendanceStatus.Absent;
            }
            
            currentMonthRecords.push({
                id: `d-${dateString}`,
                date: dateString,
                clockIn: null,
                clockOut: null,
                totalHours: null,
                status: status,
            });
        }
    }

    const EXPECTED_MINUTES_PER_DAY = 9 * 60;
    const totalLeaves = currentMonthRecords.filter(r => r.status === AttendanceStatus.OnLeave || r.status === AttendanceStatus.Absent).length;
    let totalMinutesWorked = 0;
    let shortageMinutes = 0;

    currentMonthRecords.forEach(record => {
      if (record.status === AttendanceStatus.Present) {
        const workedMinutes = parseHoursStringToMinutes(record.totalHours);
        totalMinutesWorked += workedMinutes;
        if (workedMinutes < EXPECTED_MINUTES_PER_DAY) {
          shortageMinutes += (EXPECTED_MINUTES_PER_DAY - workedMinutes);
        }
      } else if (record.status === AttendanceStatus.Absent) {
        shortageMinutes += EXPECTED_MINUTES_PER_DAY;
      }
    });

    return {
      monthRecords: currentMonthRecords,
      summary: {
        totalLeaves: `${totalLeaves} Day(s)`,
        totalHours: formatMinutesToHoursString(totalMinutesWorked),
        shortageHours: formatMinutesToHoursString(shortageMinutes),
      }
    };
  }, [viewDate, records]);

  return (
    <div className="card shadow-sm">
      <div className="card-body p-3 p-sm-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center mb-4 pb-3 border-bottom">
          <h2 className="h4 fw-bold mb-3 mb-sm-0 d-flex align-items-center gap-2">
            <i className="bi bi-calendar-check"></i> Attendance History
          </h2>
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-outline-secondary" onClick={handlePrevMonth}>Prev</button>
            <span className="fw-semibold text-center" style={{minWidth: '150px'}} aria-live="polite">
              {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </span>
            <button className="btn btn-outline-secondary" onClick={handleNextMonth} disabled={isNextMonthButtonDisabled}>Next</button>
          </div>
        </div>

        <div className="row g-3 my-4">
            <div className="col-md-4">
                <div className="bg-body-tertiary p-3 rounded d-flex align-items-center h-100">
                    <div className="p-3 rounded-circle bg-warning-subtle me-3">
                        <i className="bi bi-file-earmark-text fs-4 text-warning-emphasis"></i>
                    </div>
                    <div>
                        <p className="small text-body-secondary mb-0">Leaves Taken</p>
                        <p className="h5 fw-bold mb-0">{summary.totalLeaves}</p>
                    </div>
                </div>
            </div>
             <div className="col-md-4">
                <div className="bg-body-tertiary p-3 rounded d-flex align-items-center h-100">
                    <div className="p-3 rounded-circle bg-success-subtle me-3">
                        <i className="bi bi-clock fs-4 text-success-emphasis"></i>
                    </div>
                    <div>
                        <p className="small text-body-secondary mb-0">Total Hours</p>
                        <p className="h5 fw-bold mb-0">{summary.totalHours}</p>
                    </div>
                </div>
            </div>
            <div className="col-md-4">
                <div className="bg-body-tertiary p-3 rounded d-flex align-items-center h-100">
                    <div className="p-3 rounded-circle bg-danger-subtle me-3">
                        <i className="bi bi-hourglass-split fs-4 text-danger-emphasis"></i>
                    </div>
                    <div>
                        <p className="small text-body-secondary mb-0">Shortage Hours</p>
                        <p className="h5 fw-bold text-danger mb-0">{summary.shortageHours}</p>
                    </div>
                </div>
            </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col">Clock In</th>
                <th scope="col">Clock Out</th>
                <th scope="col">Total Hours</th>
              </tr>
            </thead>
            <tbody>
              {monthRecords.map((record) => (
                <tr key={record.id} className={getRowClass(record)}>
                  <td className="fw-medium">
                    {new Date(record.date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                  </td>
                  <td>
                    <span className={`badge rounded-pill ${getStatusBadgeClass(record.status)}`}>
                      {record.status}
                    </span>
                  </td>
                  <td>{record.clockIn || '--:--'}</td>
                  <td>{record.clockOut || '--:--'}</td>
                  <td>{record.totalHours || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendanceLog;
