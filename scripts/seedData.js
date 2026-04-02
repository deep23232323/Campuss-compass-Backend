
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Staff from '../models/Staff.js';
import Room from '../models/Room.js';
import Block from '../models/Block.js';
import Event from '../models/Event.js';
import Announcement from '../models/Announcement.js';
import Timetable from '../models/Timetable.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '.env') });

const seedData = async () => {
  try {
    console.log('MONGODB_URI:', process.env.MONGODB_URI);
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Teacher.deleteMany({}),
      Staff.deleteMany({}),
      Room.deleteMany({}),
      Block.deleteMany({}),
      Event.deleteMany({}),
      Announcement.deleteMany({}),
      Timetable.deleteMany({})
    ]);
    console.log('Cleared existing data');

    // Create Blocks
    const blocks = [
      {
        name: 'Engineering Block',
        code: 'EB',
        description: 'The main hub for all engineering disciplines, featuring state-of-the-art labs and workshops.',
        coordinates: { x: 10, y: 10, width: 30, height: 40 },
        floors: 4,
        totalRooms: 50,
        facilities: ['Wi-Fi', 'Projectors', 'Advanced Labs', 'Workshop'],
        departments: ['Engineering'],
        color: '#4A90E2',
        images: ['/images/blocks/engineering.jpg'],
        entrances: [{ name: 'Main Entrance', coordinates: { x: 10, y: 25 } }]
      },
      {
        name: 'Management Block',
        code: 'MB',
        description: 'A modern building dedicated to business and management studies, with corporate-style classrooms.',
        coordinates: { x: 50, y: 10, width: 30, height: 25 },
        floors: 3,
        totalRooms: 30,
        facilities: ['Wi-Fi', 'Conference Rooms', 'Auditorium'],
        departments: ['Management'],
        color: '#50E3C2',
        images: ['/images/blocks/management.jpg'],
        entrances: [{ name: 'Main Entrance', coordinates: { x: 50, y: 20 } }]
      },
      {
        name: 'Pharmacy Block',
        code: 'PB',
        description: 'A specialized facility for pharmaceutical sciences with cutting-edge research laboratories.',
        coordinates: { x: 10, y: 60, width: 30, height: 30 },
        floors: 3,
        totalRooms: 25,
        facilities: ['Wi-Fi', 'Research Labs', 'Chemical Storage'],
        departments: ['Pharma'],
        color: '#B8E986',
        images: ['/images/blocks/pharmacy.jpg'],
        entrances: [{ name: 'Main Entrance', coordinates: { x: 10, y: 70 } }]
      },
      {
        name: 'Hotel Management Block',
        code: 'HMB',
        description: 'A dedicated block for hospitality training, including a model hotel and restaurant.',
        coordinates: { x: 50, y: 45, width: 30, height: 30 },
        floors: 4,
        totalRooms: 40,
        facilities: ['Wi-Fi', 'Training Kitchen', 'Model Hotel', 'Restaurant'],
        departments: ['Hotel Management'],
        color: '#F8E71C',
        images: ['/images/blocks/hotel_management.jpg'],
        entrances: [{ name: 'Main Entrance', coordinates: { x: 50, y: 55 } }]
      }
    ];
    const createdBlocks = await Block.insertMany(blocks);
    console.log('Blocks seeded');

    // Create Rooms
    const rooms = [
      // Engineering Block
      { name: 'Computer Lab 101', code: 'EB101', block: 'Engineering', floor: 1, capacity: 60, type: 'Laboratory', facilities: ['PCs', 'Projector'], coordinates: { x: 12, y: 15 }, description: 'Advanced computer lab for programming.' },
      { name: 'Electronics Lab 102', code: 'EB102', block: 'Engineering', floor: 1, capacity: 40, type: 'Laboratory', facilities: ['Oscilloscopes', 'Soldering Stations'], coordinates: { x: 18, y: 15 }, description: 'Lab for electronics experiments.' },
      { name: 'Lecture Hall 201', code: 'EB201', block: 'Engineering', floor: 2, capacity: 120, type: 'Classroom', facilities: ['Projector', 'Sound System'], coordinates: { x: 15, y: 25 }, description: 'Large lecture hall for common classes.' },
      { name: 'Classroom 301', code: 'EB301', block: 'Engineering', floor: 3, capacity: 70, type: 'Classroom', facilities: ['Whiteboard', 'Projector'], coordinates: { x: 20, y: 30 }, description: 'Standard classroom for lectures.' },
      // Management Block
      { name: 'Seminar Hall 101', code: 'MB101', block: 'Management', floor: 1, capacity: 150, type: 'Auditorium', facilities: ['Stage', 'AV System'], coordinates: { x: 55, y: 15 }, description: 'For guest lectures and seminars.' },
      { name: 'Case Study Room 201', code: 'MB201', block: 'Management', floor: 2, capacity: 50, type: 'Classroom', facilities: ['U-shaped seating', 'Whiteboard'], coordinates: { x: 60, y: 20 }, description: 'For interactive case study sessions.' },
      { name: 'Conference Room 301', code: 'MB301', block: 'Management', floor: 3, capacity: 30, type: 'Conference', facilities: ['Video Conferencing', 'Projector'], coordinates: { x: 65, y: 25 }, description: 'Meeting room for faculty and guests.' },
      // Pharmacy Block
      { name: 'Pharmacology Lab 101', code: 'PB101', block: 'Pharma', floor: 1, capacity: 40, type: 'Laboratory', facilities: ['Microscopes', 'Chemicals'], coordinates: { x: 15, y: 65 }, description: 'For pharmacology practicals.' },
      { name: 'Research Lab 201', code: 'PB201', block: 'Pharma', floor: 2, capacity: 20, type: 'Laboratory', facilities: ['Spectrophotometer', 'Centrifuge'], coordinates: { x: 20, y: 70 }, description: 'Dedicated to advanced pharmaceutical research.' },
      // Hotel Management Block
      { name: 'Training Kitchen 101', code: 'HMB101', block: 'Hotel Management', floor: 1, capacity: 30, type: 'Laboratory', facilities: ['Gas Ranges', 'Ovens'], coordinates: { x: 55, y: 50 }, description: 'A fully equipped kitchen for culinary training.' },
      { name: 'Model Restaurant', code: 'HMB201', block: 'Hotel Management', floor: 2, capacity: 80, type: 'Other', facilities: ['Dining Area', 'Bar'], coordinates: { x: 60, y: 55 }, description: 'Simulated restaurant for practical training.' }
    ];
    const createdRooms = await Room.insertMany(rooms);
    console.log('Rooms seeded');

    // Create Users
    const users = [
      // Admin
      { name: 'Admin User', email: 'admin@test.com', password: 'password', role: 'admin', department: 'Administration', phone: '1234567890', avatar: '/images/avatars/admin.png', preferences: { theme: 'dark' } },
      // Students
      { name: 'Sahil Sharma', email: 'sahil.sharma@test.com', password: 'password', role: 'student', department: 'Engineering', semester: '5th', studentId: 'STU001', phone: '1234567891', avatar: '/images/avatars/student1.png' },
      { name: 'Priya Singh', email: 'priya.singh@test.com', password: 'password', role: 'student', department: 'Management', semester: '3rd', studentId: 'STU002', phone: '1234567892', avatar: '/images/avatars/student2.png' },
      { name: 'Amit Kumar', email: 'amit.kumar@test.com', password: 'password', role: 'student', department: 'Pharma', semester: '7th', studentId: 'STU003', phone: '1234567893', avatar: '/images/avatars/student3.png' },
      { name: 'Sneha Patel', email: 'sneha.patel@test.com', password: 'password', role: 'student', department: 'Hotel Management', semester: '1st', studentId: 'STU004', phone: '1234567894', avatar: '/images/avatars/student4.png' },
      { name: 'Rahul Verma', email: 'rahul.verma@test.com', password: 'password', role: 'student', department: 'Engineering', semester: '5th', studentId: 'STU005', phone: '1234567895', avatar: '/images/avatars/student5.png' },
      { name: 'Deepika Sharma', email: 'deepika.sharma@test.com', password: 'password', role: 'student', department: 'Management', semester: '3rd', studentId: 'STU006', phone: '1234567896', avatar: '/images/avatars/student6.png' }
    ];
    const createdUsers = await User.insertMany(users);
    const adminUser = createdUsers[0];
    console.log('Users seeded');

    // Create Teachers
    const teachers = [
      { name: 'Dr. Ramesh Gupta', email: 'ramesh.gupta@test.com', phone: '9876543210', employeeId: 'EMP001', designation: 'Professor', department: 'Engineering', office: { roomCode: 'EB301', block: 'Engineering', floor: 3 }, expertise: ['Data Structures', 'Algorithms'], qualifications: [{ degree: 'Ph.D. in Computer Science', institution: 'IIT Bombay', year: 2005 }], experience: 15, image: '/images/teachers/ramesh_gupta.jpg' },
      { name: 'Mrs. Sunita Menon', email: 'sunita.menon@test.com', phone: '9876543211', employeeId: 'EMP002', designation: 'Associate Professor', department: 'Management', office: { roomCode: 'MB205', block: 'Management', floor: 2 }, expertise: ['Marketing', 'HR'], qualifications: [{ degree: 'MBA', institution: 'IIM Ahmedabad', year: 2010 }], experience: 10, image: '/images/teachers/sunita_menon.jpg' },
      { name: 'Dr. Anil Verma', email: 'anil.verma@test.com', phone: '9876543212', employeeId: 'EMP003', designation: 'Professor', department: 'Pharma', office: { roomCode: 'PB202', block: 'Pharma', floor: 2 }, expertise: ['Pharmacology', 'Clinical Research'], qualifications: [{ degree: 'Ph.D. in Pharmacy', institution: 'NIPER', year: 2002 }], experience: 18, image: '/images/teachers/anil_verma.jpg' },
      { name: 'Mr. Vikram Rathore', email: 'vikram.rathore@test.com', phone: '9876543213', employeeId: 'EMP004', designation: 'Head Chef', department: 'Hotel Management', office: { roomCode: 'HMB401', block: 'Hotel Management', floor: 4 }, expertise: ['Continental Cuisine', 'Bakery'], qualifications: [{ degree: 'Diploma in Culinary Arts', institution: 'IHM Delhi', year: 2000 }], experience: 20, image: '/images/teachers/vikram_rathore.jpg' },
      { name: 'Ms. Pratiksha', email: 'pratiksha.sharma@test.com', phone: '9876543214', employeeId: 'EMP005', designation: 'Assistant Professor', department: 'Engineering', office: { roomCode: 'EB302', block: 'Engineering', floor: 3 }, expertise: ['Computer Graphics', 'Web Development'], qualifications: [{ degree: 'M.Tech in CS', institution: 'Delhi University', year: 2015 }], experience: 8, image: '/images/teachers/pratiksha.jpg' },
      { name: 'Ms. Roopali', email: 'roopali.gupta@test.com', phone: '9876543215', employeeId: 'EMP006', designation: 'Lecturer', department: 'Management', office: { roomCode: 'MB206', block: 'Management', floor: 2 }, expertise: ['Business Communication', 'Quantitative Techniques'], qualifications: [{ degree: 'MBA', institution: 'Punjab University', year: 2018 }], experience: 5, image: '/images/teachers/roopali.jpg' }
    ];
    const createdTeachers = await Teacher.insertMany(teachers);
    console.log('Teachers seeded');

    // Create Staff
    const staff = [
      { name: 'Mr. Rajesh Kumar', email: 'rajesh.kumar@test.com', phone: '8765432109', employeeId: 'STF001', designation: 'Lab Assistant', department: 'IT Support', office: { roomCode: 'EB101', block: 'Engineering', floor: 1 }, responsibility: 'Maintain computer labs', availability: { workingHours: { start: '09:00', end: '17:00' } }, image: '/images/staff/rajesh_kumar.jpg' },
      { name: 'Ms. Anita Desai', email: 'anita.desai@test.com', phone: '8765432108', employeeId: 'STF002', designation: 'Librarian', department: 'Library', office: { roomCode: 'MB105', block: 'Management', floor: 1 }, responsibility: 'Manage library resources', availability: { workingHours: { start: '10:00', end: '18:00' } }, image: '/images/staff/anita_desai.jpg' }
    ];
    await Staff.insertMany(staff);
    console.log('Staff seeded');

    // Create Events
    const events = [
      { title: 'Tech Fest 2025', description: 'Annual technical festival.', date: new Date('2025-09-15'), time: { start: '10:00', end: '18:00' }, location: 'Engineering Block', category: 'Festival', priority: 'high', organizer: adminUser._id, department: 'Engineering', maxAttendees: 500, status: 'published', images: ['/images/events/techfest.jpg'] },
      { title: 'Management Conclave', description: 'A conclave on modern management practices.', date: new Date('2025-10-20'), time: { start: '09:00', end: '17:00' }, location: 'Management Block', category: 'Academic', priority: 'high', organizer: adminUser._id, department: 'Management', maxAttendees: 200, status: 'published', images: ['/images/events/conclave.jpg'] }
    ];
    await Event.insertMany(events);
    console.log('Events seeded');

    // Create Announcements
    const announcements = [
      { title: 'Mid-Term Exams', content: 'The mid-term exams will be held from 1st to 15th October.', author: adminUser._id, department: 'All', targetAudience: 'Students', priority: 'high', type: 'academic', isPinned: true },
      { title: 'Library Closure', content: 'The library will be closed this weekend for maintenance.', author: adminUser._id, department: 'All', targetAudience: 'All', priority: 'medium', type: 'maintenance' }
    ];
    await Announcement.insertMany(announcements);
    console.log('Announcements seeded');

    // Create Timetable
    const timetableEntries = [
      // Engineering - BCA-1A (Semester 5th)
      { day: 'Monday', timeSlot: { start: '09:00', end: '10:00' }, subject: { name: 'BMPD', code: 'BCA101' }, teacher: createdTeachers[4]._id, room: createdRooms[3]._id, department: 'Engineering', semester: '5th', section: 'A', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Monday', timeSlot: { start: '11:25', end: '12:25' }, subject: { name: 'Data Structures', code: 'CS301' }, teacher: createdTeachers[0]._id, room: createdRooms[2]._id, department: 'Engineering', semester: '5th', section: 'A', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Monday', timeSlot: { start: '13:35', end: '14:35' }, subject: { name: 'C++', code: 'CS302' }, teacher: createdTeachers[0]._id, room: createdRooms[3]._id, department: 'Engineering', semester: '5th', section: 'A', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Monday', timeSlot: { start: '14:40', end: '15:40' }, subject: { name: 'MATHS', code: 'MA301' }, teacher: createdTeachers[5]._id, room: createdRooms[3]._id, department: 'Engineering', semester: '5th', section: 'A', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Tuesday', timeSlot: { start: '10:00', end: '11:00' }, subject: { name: 'Operating Systems', code: 'CS303' }, teacher: createdTeachers[4]._id, room: createdRooms[2]._id, department: 'Engineering', semester: '5th', section: 'A', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Wednesday', timeSlot: { start: '09:00', end: '11:00' }, subject: { name: 'Algorithms Lab', code: 'CS304' }, teacher: createdTeachers[0]._id, room: createdRooms[0]._id, department: 'Engineering', semester: '5th', section: 'A', academicYear: '2025-2026', type: 'lab' },

      // Engineering - BCA-1B (Semester 5th)
      { day: 'Monday', timeSlot: { start: '10:05', end: '11:05' }, subject: { name: 'Web Technologies', code: 'BCA102' }, teacher: createdTeachers[4]._id, room: createdRooms[3]._id, department: 'Engineering', semester: '5th', section: 'B', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Monday', timeSlot: { start: '12:30', end: '13:30' }, subject: { name: 'Software Engineering', code: 'CS305' }, teacher: createdTeachers[0]._id, room: createdRooms[2]._id, department: 'Engineering', semester: '5th', section: 'B', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Tuesday', timeSlot: { start: '09:00', end: '10:00' }, subject: { name: 'Database Management', code: 'CS306' }, teacher: createdTeachers[0]._id, room: createdRooms[3]._id, department: 'Engineering', semester: '5th', section: 'B', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Thursday', timeSlot: { start: '11:00', end: '13:00' }, subject: { name: 'Web Dev Lab', code: 'BCA103' }, teacher: createdTeachers[4]._id, room: createdRooms[1]._id, department: 'Engineering', semester: '5th', section: 'B', academicYear: '2025-2026', type: 'lab' },

      // Management - MBA-2A (Semester 3rd)
      { day: 'Monday', timeSlot: { start: '09:00', end: '10:00' }, subject: { name: 'Marketing Management', code: 'MBA201' }, teacher: createdTeachers[1]._id, room: createdRooms[5]._id, department: 'Management', semester: '3rd', section: 'A', academicYear: '2025-2026', type: 'lecture' },
      { day: 'Tuesday', timeSlot: { start: '10:00', end: '11:00' }, subject: { name: 'Financial Accounting', code: 'MBA202' }, teacher: createdTeachers[5]._id, room: createdRooms[6]._id, department: 'Management', semester: '3rd', section: 'A', academicYear: '2025-2026', type: 'lecture' },

      // Pharma - B.Pharm-4A (Semester 7th)
      { day: 'Wednesday', timeSlot: { start: '09:00', end: '11:00' }, subject: { name: 'Pharmacology Lab', code: 'PY301' }, teacher: createdTeachers[2]._id, room: createdRooms[7]._id, department: 'Pharma', semester: '7th', section: 'A', academicYear: '2025-2026', type: 'lab' },
      { day: 'Thursday', timeSlot: { start: '14:00', end: '15:00' }, subject: { name: 'Medicinal Chemistry', code: 'PY302' }, teacher: createdTeachers[2]._id, room: createdRooms[8]._id, department: 'Pharma', semester: '7th', section: 'A', academicYear: '2025-2026', type: 'lecture' },

      // Hotel Management - BHM-1A (Semester 1st)
      { day: 'Thursday', timeSlot: { start: '14:00', end: '17:00' }, subject: { name: 'Advanced Culinary Arts', code: 'HM101' }, teacher: createdTeachers[3]._id, room: createdRooms[9]._id, department: 'Hotel Management', semester: '1st', section: 'A', academicYear: '2025-2026', type: 'practical' },
      { day: 'Friday', timeSlot: { start: '10:00', end: '12:00' }, subject: { name: 'Food & Beverage Service', code: 'HM102' }, teacher: createdTeachers[3]._id, room: createdRooms[10]._id, department: 'Hotel Management', semester: '1st', section: 'A', academicYear: '2025-2026', type: 'practical' }
    ];
    await Timetable.insertMany(timetableEntries);
    console.log('Timetable seeded');

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

seedData();
