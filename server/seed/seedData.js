import Admin from '../models/Admin.js';
import Faculty from '../models/Faculty.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Result from '../models/Result.js';
import Attendance from '../models/Attendance.js';

const SEED_ADMINS = [
  { username: 'admin', name: 'System Administrator', email: 'admin@fata.edu', password: '123' },
  { username: 'tipu', name: 'Tipu Sultan', email: 'tipu@fata.edu', password: '123' },
];

const SEED_FACULTY = [
  {
    username: 'robinson',
    name: 'Terry Robinson',
    email: 'terryr@gmail.com',
    password: '123',
    birthday: '1986-04-01',
    gender: 'Male',
    education: 'BIT, MIT',
    department: 'Computer Science',
    contact: '0900248750',
    address: '3962 Elk Rd Little',
  },
  {
    username: 'will',
    name: 'Will Williams',
    email: 'will@gmail.com',
    password: '123',
    birthday: '1985-12-12',
    gender: 'Male',
    education: 'MIT, PhD',
    department: 'Information Technology',
    contact: '0124785450',
    address: '3308 Valley Drive',
  },
];

const SEED_SUBJECTS = [
  { code: 'CS101', name: 'DBMS', creditHours: 3, semester: '1st', department: 'Computer Science' },
  { code: 'CS101L', name: 'DBMS Lab', creditHours: 1, semester: '1st', department: 'Computer Science' },
  { code: 'MTH101', name: 'Mathematics', creditHours: 3, semester: '1st', department: 'Mathematics' },
  { code: 'CS102', name: 'Programming', creditHours: 3, semester: '1st', department: 'Computer Science' },
  { code: 'CS102L', name: 'Programming Lab', creditHours: 1, semester: '1st', department: 'Computer Science' },
  { code: 'ENG101', name: 'English', creditHours: 3, semester: '1st', department: 'Humanities' },
  { code: 'PHY102', name: 'Physics', creditHours: 3, semester: '2nd', department: 'Applied Sciences' },
  { code: 'CHM102', name: 'Chemistry', creditHours: 3, semester: '2nd', department: 'Applied Sciences' },
  { code: 'PSY102', name: 'Psychology', creditHours: 3, semester: '2nd', department: 'Humanities' },
  { code: 'CS401', name: 'Advance Programming', creditHours: 4, semester: '7th', department: 'Computer Science' },
  { code: 'CS402', name: 'Parallel & Distributed Computing', creditHours: 3, semester: '7th', department: 'Computer Science' },
  { code: 'SE403', name: 'Software Project Management', creditHours: 3, semester: '7th', department: 'Software Engineering' },
  { code: 'NW404', name: 'Wireless Network', creditHours: 3, semester: '8th', department: 'Networking' },
  { code: 'FYP499', name: 'Final Year Project', creditHours: 3, semester: '8th', department: 'Computer Science' },
];

const ATTENDANCE_ACTIVE_IDS = new Set([
  '12103072',
  '13103072',
  '13203072',
  '14103053',
  '14203072',
  '17699619',
]);

const SEED_STUDENTS = [
  ['12103072', 'Robert Speer', '123', 'robert@gmail.com', '1995-10-10', 'BIT', '7548884541', 'Male', '950 Leo Street', 'F34FEDE2-0BE0-400A-82CC-2FCC984A21C4.png'],
  ['13103072', 'Mariea Moore', '123', 'moremar@mail.com', '1995-10-10', 'BIT', '2457778450', 'Female', '3983 Burnside Avenue', '7E230FB0-C157-4544-B270-97F3C8FDB1AA.png'],
  ['13203072', 'Pamela A Reed', '123', 'reedpar@mail.com', '1995-10-10', 'MsCIT', '4570002480', 'Female', '2526 Riverwood Drive', '20DE853C-35DC-4D91-BB0F-BBAEB2388294.png'],
  ['14103053', 'Stephen D Skaggs', '123', 'stephensk@mail.com', '1996-08-09', 'MIT', '97410000002', 'Male', '2684 Linden Avenue', 'FB637BF3-101A-4B7F-B365-5645CDF14AE4.png'],
  ['14203072', 'Evelyn K Ambrose', '123', 'ambrose@mail.com', '1995-10-10', 'BCSE', '3457854445', 'Female', '1568 Sugar Camp Road', 'A048670B-178D-4D31-B802-B5B7DBF00E78.png'],
  ['15103023', 'Gail A Jones', '123', 'jonesgail@mail.com', '1996-08-09', 'BsCIT', '7541112450', 'Male', '3444 Tree Top Lane', 'FFE697B5-F021-41FA-8267-53496890A002.png'],
  ['15103033', 'Sam Wilson', '123', 'wilsons@mail.com', '1996-08-09', 'MIT', '2145785550', 'Male', '292 Canis Heights Drive', 'C6F031D6-2249-4CDC-B513-DC16D9F2325E.png'],
  ['15103052', 'Sam A Ramirez', '123', 'ramirez@mail.com', '1995-10-10', 'BCSE', '8542145780', 'Male', '272 Shady Pines Drive', 'C9E6BD3E-8306-4385-BFE1-517DF1ACC505.png'],
  ['15103053', 'Thomas Bryant', '123', 'thoyant@mail.com', '1996-08-09', 'BIT', '1547854555', 'Male', '1937 Chapmans Lane', '70C5DB91-B97E-44D0-9B5D-298105F3FBE4.png'],
  ['15103057', 'Timothy Wilcher', '123', 'timothy@gmail.com', '1996-04-12', 'BIT', '7547854650', 'Male', '3435 Cabell Avenue', '0AD69827-DDEF-485F-8721-E18F29C9A1DE.png'],
  ['15103058', 'Bruno Den', '123', 'brunoden@gmail.com', '1996-10-28', 'MIT', '3124578450', 'Male', '919 Winding Way', '94E5BBB2-A0FF-4F19-BA12-C07F0C4C617A.png'],
  ['15103092', 'Rachel Johnson', '123', 'rachhel@mail.com', '1995-10-10', 'BCSE', '3457856969', 'Female', '919 Winding Way', '2112827E-7215-4CB3-BC87-590B2B848955.png'],
  ['16303053', 'Emma Farrell', '123', 'emmafck6@mail.com', '1996-08-09', 'MIT', '7531598520', 'Female', '431 Clover Drive', 'F6417D01-7D58-406A-B781-867ED93BACC0.png'],
  ['17699619', 'Amy Billington', '123', 'amy@gmail.com', '1995-04-01', 'BIT', '7410000058', 'Female', '2825 Alpaca Way', 'E2EB3AB3-379F-49E2-A558-E7CE535778A0.png'],
];

const SEED_RESULTS = [
  ['12103072', 95, 'DBMS', '1st'],
  ['12103072', 92, 'DBMS Lab', '1st'],
  ['12103072', 90, 'Mathematics', '1st'],
  ['12103072', 80, 'Programming', '1st'],
  ['12103072', 90, 'Programming Lab', '1st'],
  ['12103072', 95, 'Physics', '2nd'],
  ['12103072', 96, 'Mathematics', '2nd'],
  ['12103072', 85, 'Chemistry', '2nd'],
  ['12103072', 78, 'Psychology', '2nd'],
  ['15103058', 96, 'DBMS', '1st'],
  ['15103058', 98, 'DBMS Lab', '1st'],
  ['15103058', 65, 'Mathematics', '1st'],
  ['15103058', 90, 'Programming', '1st'],
  ['15103058', 92, 'Programming Lab', '1st'],
  ['15103058', 95, 'English', '2nd'],
  ['15103058', 50, 'Physics', '2nd'],
  ['15103058', 68, 'Chemistry', '2nd'],
  ['15103058', 92, 'Psychology', '2nd'],
  ['15103057', 89, 'DBMS', '1st'],
  ['15103057', 90, 'DBMS Lab', '1st'],
  ['15103057', 80, 'Mathematics', '1st'],
  ['15103057', 95, 'English', '1st'],
  ['16303053', 85, 'DBMS', '1st'],
  ['15103053', 75, 'DBMS Lab', '1st'],
  ['15103053', 40, 'Mathematics', '1st'],
  ['15103053', 85, 'Programming', '1st'],
  ['15103053', 90, 'Programming Lab', '1st'],
  ['15103053', 87, 'English', '1st'],
  ['15103053', 60, 'Physics', '1st'],
  ['15103053', 65, 'Chemistry', '1st'],
  ['15103053', 69, 'Psychology', '1st'],
  ['17699619', 71, 'DBMS', '1st'],
  ['17699619', 82, 'DBMS Lab', '1st'],
  ['17699619', 65, 'Mathematics', '1st'],
  ['17699619', 85, 'Programming', '1st'],
  ['17699619', 86, 'Programming Lab', '1st'],
  ['17699619', 87, 'English', '1st'],
  ['17699619', 70, 'Physics', '1st'],
  ['17699619', 75, 'Chemistry', '1st'],
  ['17699619', 70, 'Psychology', '1st'],
];

const SEED_ATTENDANCE = [
  ['2021-04-11', '12103072', 'absent'],
  ['2021-06-05', '12103072', 'absent'],
  ['2021-06-05', '13103072', 'absent'],
  ['2021-06-05', '13203072', 'absent'],
  ['2021-06-05', '14103053', 'present'],
  ['2021-06-05', '14203072', 'absent'],
  ['2021-06-06', '12103072', 'present'],
  ['2021-06-06', '13103072', 'present'],
  ['2021-06-06', '13203072', 'present'],
  ['2021-06-06', '14103053', 'absent'],
  ['2021-06-06', '14203072', 'absent'],
  ['2021-06-06', '17699619', 'present'],
];

export async function seedDatabase({ force = false } = {}) {
  const existingAdminCount = await Admin.countDocuments();
  if (!force && existingAdminCount > 0) {
    return { seeded: false };
  }

  if (force) {
    await Promise.all([
      Admin.deleteMany({}),
      Faculty.deleteMany({}),
      Student.deleteMany({}),
      Subject.deleteMany({}),
      Result.deleteMany({}),
      Attendance.deleteMany({}),
    ]);
  }

  for (const admin of SEED_ADMINS) {
    const exists = await Admin.findOne({ username: admin.username });
    if (!exists) await Admin.create(admin);
  }

  for (const fac of SEED_FACULTY) {
    const exists = await Faculty.findOne({ username: fac.username });
    if (!exists) await Faculty.create(fac);
  }

  const subjectMap = new Map();
  for (const subj of SEED_SUBJECTS) {
    let doc = await Subject.findOne({ name: subj.name });
    if (!doc) doc = await Subject.create(subj);
    subjectMap.set(doc.name, doc);
  }

  const studentMap = new Map();
  for (const row of SEED_STUDENTS) {
    const [studentId, name, password, email, birthday, program, contact, gender, address, avatar] = row;
    let doc = await Student.findOne({ studentId });
    if (!doc) {
      doc = await Student.create({
        studentId,
        name,
        password,
        email,
        birthday,
        program,
        contact,
        gender,
        address,
        avatar,
        isAttendanceActive: ATTENDANCE_ACTIVE_IDS.has(studentId),
      });
    }
    studentMap.set(studentId, doc);
  }

  for (const [studentId, marks, subjectName, semester] of SEED_RESULTS) {
    const student = studentMap.get(studentId);
    if (!student) continue;
    const subj = subjectMap.get(subjectName);
    const exists = await Result.findOne({ student: student._id, subjectName, semester });
    if (!exists) {
      await Result.create({
        student: student._id,
        studentId,
        subject: subj ? subj._id : null,
        subjectName,
        creditHours: subj ? subj.creditHours : 3,
        semester,
        marks,
      });
    }
  }

  for (const [date, studentId, status] of SEED_ATTENDANCE) {
    const student = studentMap.get(studentId);
    if (!student) continue;
    const exists = await Attendance.findOne({ date, student: student._id });
    if (!exists) {
      await Attendance.create({
        date,
        student: student._id,
        studentId,
        status,
        markedByRole: 'admin',
        markedByName: 'admin',
      });
    }
  }

  return { seeded: true };
}
