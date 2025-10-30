import { User } from '../models/types';

export const DUMMY_USER: User = {
  id: 'u1',
  name: 'Alex Morgan',
  avatarUrl: 'https://picsum.photos/seed/alex/100/100',
  birthday: '10-25', // MM-DD format
  gender: 'Male',
  maritalStatus: 'Married',
};

export const NATIONAL_HOLIDAYS_2024 = [
    { name: 'Republic Day', date: '2024-01-26'},
    { name: 'Independence Day', date: '2024-08-15' },
    { name: 'Gandhi Jayanti', date: '2024-10-02' },
    { name: 'Christmas Day', date: '2024-12-25' },
];

export const RESTRICTED_HOLIDAYS_2024 = [
    { name: 'Makar Sankranti', date: '2024-01-15' },
    { name: 'Holi', date: '2024-03-25' },
    { name: 'Good Friday', date: '2024-03-29' },
    { name: 'Eid al-Fitr', date: '2024-04-11' },
    { name: 'Raksha Bandhan', date: '2024-08-19' },
    { name: 'Janmashtami', date: '2024-08-26' },
    { name: 'Ganesh Chaturthi', date: '2024-09-07' },
    { name: 'Dussehra', date: '2024-10-12' },
    { name: 'Diwali (Govardhan Puja)', date: '2024-11-02' },
    { name: 'Guru Nanak Jayanti', date: '2024-11-15' },
];

export const NATIONAL_HOLIDAYS_2025 = [
    { name: 'Republic Day', date: '2025-01-26'},
    { name: 'Independence Day', date: '2025-08-15' },
    { name: 'Gandhi Jayanti', date: '2025-10-02' },
    { name: 'Christmas Day', date: '2025-12-25' },
];

export const RESTRICTED_HOLIDAYS_2025 = [
    { name: 'Makar Sankranti', date: '2025-01-14' },
    { name: 'Holi', date: '2025-03-14' },
    { name: 'Good Friday', date: '2025-04-18' },
    { name: 'Eid al-Fitr', date: '2025-03-31' },
    { name: 'Diwali (Govardhan Puja)', date: '2025-10-22' },
    { name: 'Guru Nanak Jayanti', date: '2025-11-05' },
];


export const ALL_NATIONAL_HOLIDAYS = [...NATIONAL_HOLIDAYS_2024, ...NATIONAL_HOLIDAYS_2025];
export const ALL_RESTRICTED_HOLIDAYS = [...RESTRICTED_HOLIDAYS_2024, ...RESTRICTED_HOLIDAYS_2025];
