import * as React from 'react';
import { useState, useMemo, useRef, useEffect } from 'react';
import { LeaveRequestData, LeaveStatus, LeaveType, LeaveBalance, User, RecurrenceRule } from '../models/types';
import { submitLeaveRequest } from '../services/mockApiService';
import { CheckCircleIcon, XCircleIcon, ClockIcon } from './icons/Icons';
import { ALL_RESTRICTED_HOLIDAYS } from '../constants/constants';
import type { Modal } from 'bootstrap';

declare global {
    interface Window {
        bootstrap: any;
    }
}

interface LeaveManagementProps {
  requests: LeaveRequestData[];
  onAddRequest: (request: LeaveRequestData) => void;
  leaveBalance: LeaveBalance | null;
  user: User;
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

const calculateDuration = (
    startDateStr: string,
    endDateStr: string,
    halfDay: 'First Half' | 'Second Half' | null,
    recurrence: RecurrenceRule | null
): number => {
    if (!startDateStr || !endDateStr) return 0;

    const start = new Date(startDateStr + 'T00:00:00');
    const end = new Date(endDateStr + 'T00:00:00');

    if (end < start) return 0;

    if (recurrence) {
        let count = 0;
        const current = new Date(start);
        while (current <= end) {
            if (recurrence.frequency === 'weekly' && recurrence.weeklyDays?.length) {
                if (recurrence.weeklyDays.includes(current.getDay())) count++;
            } else if (recurrence.frequency === 'monthly' && recurrence.monthlyDay) {
                if (current.getDate() === recurrence.monthlyDay) count++;
            }
            current.setDate(current.getDate() + 1);
        }
        return halfDay ? count * 0.5 : count;
    }

    if (halfDay) return 0.5;
    
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
};


const LeaveRequestForm: React.FC<{ 
    onAddRequest: (request: LeaveRequestData) => void; 
    closeModal: () => void;
    leaveBalance: LeaveBalance | null;
    requests: LeaveRequestData[];
    user: User;
}> = ({ onAddRequest, closeModal, leaveBalance, requests, user }) => {
    
    const availableLeaveTypes = useMemo(() => {
        return Object.values(LeaveType).filter(type => {
            if (type === LeaveType.Maternity) {
                return user.gender === 'Female';
            }
            if (type === LeaveType.Paternity) {
                return user.gender === 'Male' && user.maritalStatus === 'Married';
            }
            return true;
        });
    }, [user]);

    const [leaveType, setLeaveType] = useState<LeaveType>(availableLeaveTypes[0] || LeaveType.Sick);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [duration, setDuration] = useState<number>(0);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [selectedHoliday, setSelectedHoliday] = useState('');
    const [halfDay, setHalfDay] = useState<'First Half' | 'Second Half' | null>(null);

    // Recurrence state
    const [isRecurring, setIsRecurring] = useState(false);
    const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>({ frequency: 'weekly', weeklyDays: [] });


    const isHalfDayApplicable = useMemo(() => {
      return (leaveType === LeaveType.Sick || leaveType === LeaveType.Earned) && !isRecurring
    }, [leaveType, isRecurring]);

    const takenHolidayDates = useMemo(() => {
        return requests
            .filter(r => r.leaveType === LeaveType.RestrictedHoliday && (r.status === LeaveStatus.Approved || r.status === LeaveStatus.Pending))
            .map(r => r.startDate);
    }, [requests]);
    
    const availableHolidays = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const currentYear = today.getFullYear();

        const holidays = ALL_RESTRICTED_HOLIDAYS
            .filter(h => 
                !takenHolidayDates.includes(h.date) && new Date(h.date + 'T00:00:00') >= today
            );
        
        const [month, day] = user.birthday.split('-');

        [currentYear, currentYear + 1].forEach(year => {
            const birthdayDate = new Date(year, parseInt(month) - 1, parseInt(day));
            const birthdayDateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isBirthdayTaken = takenHolidayDates.includes(birthdayDateString);
            const isBirthdayAlreadyInList = holidays.some(h => h.date === birthdayDateString);

            if (birthdayDate >= today && !isBirthdayTaken && !isBirthdayAlreadyInList) {
                holidays.push({ name: 'My Birthday', date: birthdayDateString });
            }
        });

        holidays.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        return holidays;
    }, [takenHolidayDates, user.birthday]);


    const getBalanceKeyForLeaveType = (type: LeaveType): keyof Omit<LeaveBalance, 'unplanned'> | null => {
        switch (type) {
            case LeaveType.Sick: return 'sick';
            case LeaveType.Earned: return 'earned';
            case LeaveType.RestrictedHoliday: return 'restricted';
            case LeaveType.Maternity: return 'maternity';
            case LeaveType.Paternity: return 'paternity';
            default: return null;
        }
    };

    useEffect(() => {
        const MATERNITY_LEAVE_DAYS = 180;
        const PATERNITY_LEAVE_DAYS = 10;
        
        let calculatedDuration: number = 0;
        let validationMsg: string | null = null;
        
        // Reset non-applicable options
        if (!isHalfDayApplicable && halfDay) setHalfDay(null);
        if (isRecurring && (leaveType === LeaveType.Maternity || leaveType === LeaveType.Paternity || leaveType === LeaveType.RestrictedHoliday)) {
            setIsRecurring(false);
        }

        // Auto-set end dates for fixed-duration leaves
        if (leaveType === LeaveType.Maternity && startDate) {
            const start = new Date(startDate);
            const end = new Date(start);
            end.setDate(start.getDate() + MATERNITY_LEAVE_DAYS - 1);
            setEndDate(end.toISOString().split('T')[0]);
        } else if (leaveType === LeaveType.Paternity && startDate) {
            const start = new Date(startDate);
            const end = new Date(start);
            end.setDate(start.getDate() + PATERNITY_LEAVE_DAYS - 1);
            setEndDate(end.toISOString().split('T')[0]);
        }
        
        if (halfDay && startDate) setEndDate(startDate);
        
        // Step 1: Determine duration
        calculatedDuration = calculateDuration(startDate, endDate, halfDay, isRecurring ? recurrenceRule : null);
        setDuration(calculatedDuration);

        if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
            validationMsg = "End date cannot be before start date.";
        }

        // Step 2: Validate against available leave balance
        if (calculatedDuration > 0 && leaveBalance && startDate && leaveType !== LeaveType.WorkFromHome) {
            const requestYear = new Date(startDate).getFullYear();
            const balanceKey = getBalanceKeyForLeaveType(leaveType);
            if (balanceKey) {
                const takenForRequestYear = requests
                    .filter(r => (r.status === LeaveStatus.Approved || r.status === LeaveStatus.Pending) && new Date(r.startDate).getFullYear() === requestYear && r.leaveType === leaveType)
                    .reduce((acc, r) => acc + calculateDuration(r.startDate, r.endDate, r.halfDay, r.recurrence), 0);

                const total = leaveBalance[balanceKey];
                const remaining = total - takenForRequestYear;
                
                if (calculatedDuration > remaining) {
                    validationMsg = `Exceeds available balance. You have ${remaining} day(s) of ${leaveType} leave remaining for ${requestYear}.`;
                }
            }
        }
        
        setValidationError(validationMsg);
    }, [startDate, endDate, leaveType, leaveBalance, requests, halfDay, isHalfDayApplicable, isRecurring, recurrenceRule]);

    const handleLeaveTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newType = e.target.value as LeaveType;
        setLeaveType(newType);
        // Reset fields
        setStartDate('');
        setEndDate('');
        setSelectedHoliday('');
        setDuration(0);
        setValidationError(null);
        setHalfDay(null);
        setIsRecurring(false);

        if (newType === LeaveType.Maternity) setReason('Maternity Leave');
        else if (newType === LeaveType.Paternity) setReason('Paternity Leave');
        else if (newType === LeaveType.WorkFromHome) setReason('Working from home.');
        else setReason('');
    };

    const handleHolidayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const holidayDate = e.target.value;
        const holiday = availableHolidays.find(h => h.date === holidayDate);
        setSelectedHoliday(holidayDate);

        if (holiday) {
            setStartDate(holiday.date);
            setEndDate(holiday.date);
            setReason(holiday.name);
        } else {
            setStartDate('');
            setEndDate('');
            setReason('');
        }
    };

    const handleHalfDayCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setHalfDay('First Half');
        } else {
            setHalfDay(null);
        }
    };

    const handleWeeklyRecurrenceChange = (dayIndex: number) => {
        const currentDays = recurrenceRule.weeklyDays || [];
        const newDays = currentDays.includes(dayIndex)
            ? currentDays.filter(d => d !== dayIndex)
            : [...currentDays, dayIndex];
        setRecurrenceRule(prev => ({ ...prev, weeklyDays: newDays }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if(!startDate || !endDate || !reason || duration <= 0 || !!validationError) {
            alert('Please fill all fields correctly, ensure a duration is calculated, and resolve any validation errors.');
            return;
        }
        setIsSubmitting(true);
        const newRequestData = { leaveType, startDate, endDate, reason, halfDay, recurrence: isRecurring ? recurrenceRule : null };
        const submittedRequest = await submitLeaveRequest(newRequestData);
        onAddRequest(submittedRequest);
        setIsSubmitting(false);
        closeModal();
    };
    
    const isSpecialLeave = leaveType === LeaveType.Maternity || leaveType === LeaveType.Paternity;
    const isReasonReadOnly = isSpecialLeave || leaveType === LeaveType.RestrictedHoliday;
    const isReasonRequired = !isReasonReadOnly;
    const canBeRecurring = !isSpecialLeave && leaveType !== LeaveType.RestrictedHoliday;


    return (
        <form onSubmit={handleSubmit} className="d-grid gap-3">
            <div>
                <label htmlFor="leaveType" className="form-label">Leave Type / WFH</label>
                <select id="leaveType" value={leaveType} onChange={handleLeaveTypeChange} className="form-select">
                    {availableLeaveTypes.map(type => <option key={type} value={type}>{type}</option>)}
                </select>
            </div>

            {leaveType === LeaveType.RestrictedHoliday ? (
                <div>
                    <label htmlFor="restrictedHoliday" className="form-label">Select Holiday</label>
                    <select id="restrictedHoliday" value={selectedHoliday} onChange={handleHolidayChange} className="form-select" required>
                        <option value="">Choose a holiday...</option>
                        {availableHolidays.map(h => <option key={h.date} value={h.date}>{h.name} - {new Date(h.date + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</option>)}
                    </select>
                    {availableHolidays.length === 0 && <p className="form-text text-muted mt-2">No restricted holidays available to claim.</p>}
                </div>
            ) : (
                <div className="row g-3">
                    <div className="col-md-6">
                        <label htmlFor="startDate" className="form-label">{isRecurring ? 'From' : 'Start Date'}</label>
                        <input type="date" id="startDate" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="form-control" required/>
                    </div>
                    
                    <div className="col-md-6">
                        <label htmlFor="endDate" className="form-label">{isRecurring ? 'Until' : 'End Date'}</label>
                        <input type="date" id="endDate" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="form-control" required disabled={!!halfDay || isSpecialLeave}/>
                    </div>
                </div>
            )}
            
            {isHalfDayApplicable && (
                <div className="bg-body-secondary p-2 rounded">
                    <div className="form-check">
                        <input className="form-check-input" type="checkbox" checked={!!halfDay} onChange={handleHalfDayCheckboxChange} id="isHalfDay" />
                        <label className="form-check-label" htmlFor="isHalfDay">Request a Half Day</label>
                    </div>
                    {halfDay && (
                        <div className="mt-2 ps-4">
                            <div className="form-check form-check-inline">
                                <input className="form-check-input" type="radio" name="halfDayOption" id="firstHalf" value="First Half" checked={halfDay === 'First Half'} onChange={(e) => setHalfDay(e.target.value as any)} />
                                <label className="form-check-label" htmlFor="firstHalf">First Half</label>
                            </div>
                            <div className="form-check form-check-inline">
                                <input className="form-check-input" type="radio" name="halfDayOption" id="secondHalf" value="Second Half" checked={halfDay === 'Second Half'} onChange={(e) => setHalfDay(e.target.value as any)} />
                                <label className="form-check-label" htmlFor="secondHalf">Second Half</label>
                            </div>
                        </div>
                    )}
                </div>
            )}

             {canBeRecurring && (
                <div className="bg-body-secondary p-2 rounded">
                    <div className="form-check">
                        <input className="form-check-input" type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} id="isRecurring" />
                        <label className="form-check-label" htmlFor="isRecurring">Set as recurring</label>
                    </div>
                    {isRecurring && (
                        <div className="mt-2 ps-2">
                             <select className="form-select form-select-sm mb-2" value={recurrenceRule.frequency} onChange={e => setRecurrenceRule({ frequency: e.target.value as 'weekly' | 'monthly', weeklyDays: [], monthlyDay: undefined })}>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                            </select>
                            {recurrenceRule.frequency === 'weekly' ? (
                                <div>
                                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                                        <div key={index} className="form-check form-check-inline">
                                            <input className="form-check-input" type="checkbox" id={`day-${index}`} checked={recurrenceRule.weeklyDays?.includes(index)} onChange={() => handleWeeklyRecurrenceChange(index)} />
                                            <label className="form-check-label" htmlFor={`day-${index}`}>{day}</label>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="d-flex align-items-center gap-2">
                                     <label htmlFor="monthlyDay" className="form-label-sm mb-0">Day of month:</label>
                                    <input type="number" id="monthlyDay" className="form-control form-control-sm" style={{width: '80px'}} min="1" max="31" value={recurrenceRule.monthlyDay || ''} onChange={e => setRecurrenceRule(prev => ({ ...prev, monthlyDay: parseInt(e.target.value) }))} />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            <div className="col-12">
                <p className="text-body-secondary mb-0">
                    Total days requested: <span className="fw-bold">{duration > 0 ? duration : '--'}</span>
                </p>
            </div>
          
            <div>
                <label htmlFor="reason" className="form-label">Reason</label>
                <textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="form-control" required={isReasonRequired} readOnly={isReasonReadOnly}></textarea>
            </div>

            {validationError && <div className="alert alert-danger p-2 small" role="alert">{validationError}</div>}

            <div className="d-flex justify-content-end gap-2 pt-3">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting || !!validationError || duration <= 0}>
                    {isSubmitting ? <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> : null}
                    {isSubmitting ? ' Submitting...' : 'Submit Request'}
                </button>
            </div>
        </form>
    );
};


const LeaveManagement: React.FC<LeaveManagementProps> = ({ requests, onAddRequest, leaveBalance, user }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const modalRef = useRef<HTMLDivElement>(null);
  const bsModalRef = useRef<Modal | null>(null);

  // Initialize and cleanup the modal instance
  useEffect(() => {
    if (modalRef.current) {
        bsModalRef.current = new window.bootstrap.Modal(modalRef.current, {
            keyboard: false,
            backdrop: 'static'
        });

        const modalElement = modalRef.current;
        const handleHide = () => setIsModalOpen(false);
        modalElement.addEventListener('hidden.bs.modal', handleHide);

        return () => {
            modalElement.removeEventListener('hidden.bs.modal', handleHide);
            bsModalRef.current?.dispose();
        };
    }
  }, []);

  // Show or hide the modal based on isModalOpen state
  useEffect(() => {
    if (bsModalRef.current) {
        if (isModalOpen) {
            bsModalRef.current.show();
        } else {
            bsModalRef.current.hide();
        }
    }
  }, [isModalOpen]);


  const handlePrevYear = () => setViewYear(current => current - 1);
  const handleNextYear = () => setViewYear(current => current + 1);

  const isNextYearDisabled = useMemo(() => viewYear >= new Date().getFullYear() + 1, [viewYear]); // Allow viewing next year

  const filteredRequests = useMemo(() => {
    return requests.filter(req => new Date(req.startDate).getFullYear() === viewYear)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }, [requests, viewYear]);


  return (
    <div className="d-grid gap-3">
        <div className="card shadow-sm">
            <div className="card-body p-3 p-sm-4 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center">
                <div>
                    <h2 className="h4 fw-bold d-flex align-items-center gap-2"><i className="bi bi-file-earmark-text"></i> Leave & WFH Requests</h2>
                    <p className="text-body-secondary mb-3 mb-sm-0">Manage and track your leave and work from home applications.</p>
                </div>
                <button onClick={() => setIsModalOpen(true)} className="btn btn-primary d-flex align-items-center gap-2">
                    <i className="bi bi-plus-lg"></i> <span className="whitespace-nowrap">New Request</span>
                </button>
            </div>
        </div>
        
        <div className="card shadow-sm">
            <div className="card-body p-3 p-sm-4">
                 <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center mb-3">
                    <h3 className="h5 mb-3 mb-sm-0">Request History</h3>
                    <div className="d-flex align-items-center gap-2">
                        <button className="btn btn-outline-secondary" onClick={handlePrevYear}>Prev Year</button>
                        <span className="fw-semibold text-center" style={{minWidth: '80px'}} aria-live="polite">{viewYear}</span>
                        <button className="btn btn-outline-secondary" onClick={handleNextYear} disabled={isNextYearDisabled}>Next Year</button>
                    </div>
                </div>

                {filteredRequests.length > 0 ? (
                    <div className="list-group">
                        {filteredRequests.map(req => {
                            const { icon, text } = getStatusStyles(req.status);
                            
                            const duration = calculateDuration(req.startDate, req.endDate, req.halfDay, req.recurrence);
                            let durationText = '';

                            if (req.halfDay) {
                                durationText = `(Half Day - ${req.halfDay})`;
                            } else if (duration > 0) {
                                durationText = `(${duration} ${duration > 1 ? 'days' : 'day'})`;
                            }

                            return (
                                <div key={req.id} className="list-group-item">
                                    <div className="d-flex w-100 justify-content-between">
                                        <h5 className="mb-1 d-flex align-items-center gap-2">
                                            {req.leaveType}
                                            {req.recurrence && <i className="bi bi-arrow-repeat text-primary" title="Recurring"></i>}
                                        </h5>
                                        <small className={`fw-bold d-flex align-items-center gap-1 ${text}`}>{icon} {req.status}</small>
                                    </div>
                                    <p className="mb-1 text-body-secondary">{`From ${req.startDate} to ${req.endDate}`} <span className="fw-medium">{durationText}</span></p>
                                    <small className="text-body-secondary fst-italic">"{req.reason}"</small>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-5 text-body-secondary border-top">
                        <p>No leave requests found for {viewYear}.</p>
                    </div>
                )}
            </div>
        </div>
        
        <div className="modal fade" ref={modalRef} tabIndex={-1} aria-labelledby="leaveRequestModalLabel" aria-hidden="true">
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title" id="leaveRequestModalLabel">New Leave / WFH Request</h5>
                        <button type="button" className="btn-close" onClick={() => setIsModalOpen(false)} aria-label="Close"></button>
                    </div>
                    <div className="modal-body">
                       {isModalOpen && <LeaveRequestForm user={user} onAddRequest={onAddRequest} closeModal={() => setIsModalOpen(false)} leaveBalance={leaveBalance} requests={requests} />}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default LeaveManagement;
