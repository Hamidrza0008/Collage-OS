// =============================================================================
// College OS - Faculty Client-Side Persistence Store
// Manages Assignments, Submissions Grading, Attendance Roll-Call, and Exports.
// =============================================================================

export const FACULTY_ASSIGNMENTS_KEY = "college_os_faculty_assignments_v1";
export const FACULTY_SUBMISSIONS_KEY = "college_os_faculty_submissions_v1";
export const FACULTY_ATTENDANCE_CLASSES_KEY = "college_os_faculty_attendance_classes_v1";
export const FACULTY_ATTENDANCE_ROSTERS_KEY = "college_os_faculty_attendance_rosters_v1";
export const FACULTY_STORE_EVENT = "college_os_faculty_store_updated";

export const INITIAL_FACULTY_ASSIGNMENTS = [
  {
    id: 1,
    title: "DSA Practice Set - Arrays",
    description: "Solve the given 10 problems on arrays, sliding window, and two pointers.",
    course: "DSA (CSE-301)",
    courseColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    iconColor: "text-blue-500",
    dueDate: "Sep 18, 2025",
    dueMeta: "(Today)",
    isDueToday: true,
    submitted: 28,
    total: 42,
    maxMarks: 25,
    status: "Pending",
    statusColor: "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    tabCategory: "pending",
  },
  {
    id: 2,
    title: "Web Dev - Portfolio Project",
    description: "Build a responsive personal portfolio using Next.js and Tailwind CSS.",
    course: "Web Dev (CSE-302)",
    courseColor: "bg-[#F3E8FF] dark:bg-[#34164D] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
    iconColor: "text-purple-500",
    dueDate: "Sep 20, 2025",
    dueMeta: "(2 days left)",
    isDueToday: false,
    submitted: 15,
    total: 38,
    maxMarks: 30,
    status: "Pending",
    statusColor: "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    tabCategory: "pending",
  },
  {
    id: 3,
    title: "DBMS - ER Diagram",
    description: "Create normalized ER diagram for online shopping database schema.",
    course: "DBMS (CSE-303)",
    courseColor: "bg-[#F3E8FF] dark:bg-[#34164D] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
    iconColor: "text-purple-500",
    dueDate: "Sep 22, 2025",
    dueMeta: "(4 days left)",
    isDueToday: false,
    submitted: 32,
    total: 40,
    maxMarks: 25,
    status: "Active",
    statusColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    tabCategory: "submitted",
  },
  {
    id: 4,
    title: "Computer Networks - Report",
    description: "Write a technical note on TCP/IP model, congestion control, and routing.",
    course: "CN (CSE-304)",
    courseColor: "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    iconColor: "text-orange-500",
    dueDate: "Sep 25, 2025",
    dueMeta: "(1 week left)",
    isDueToday: false,
    submitted: 12,
    total: 32,
    maxMarks: 20,
    status: "Active",
    statusColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    tabCategory: "submitted",
  },
  {
    id: 5,
    title: "OS - Assignment 2",
    description: "Explain process scheduling algorithms with Gantt charts and turnaround metrics.",
    course: "OS (CSE-305)",
    courseColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    iconColor: "text-emerald-500",
    dueDate: "Sep 26, 2025",
    dueMeta: "(1 week left)",
    isDueToday: false,
    submitted: 18,
    total: 30,
    maxMarks: 25,
    status: "Active",
    statusColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    tabCategory: "submitted",
  },
  {
    id: 6,
    title: "Data Structures - Quiz",
    description: "Online quiz (30 mins) on singly, doubly, and circular linked lists.",
    course: "DSA (CSE-301)",
    courseColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    iconColor: "text-blue-500",
    dueDate: "Sep 28, 2025",
    dueMeta: "(1 week left)",
    isDueToday: false,
    submitted: 0,
    total: 42,
    maxMarks: 20,
    status: "Pending",
    statusColor: "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    tabCategory: "pending",
  },
  {
    id: 7,
    title: "Web Dev - UI Design",
    description: "Design responsive dashboard components in Figma and export design tokens.",
    course: "Web Dev (CSE-302)",
    courseColor: "bg-[#F3E8FF] dark:bg-[#34164D] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
    iconColor: "text-purple-500",
    dueDate: "Sep 30, 2025",
    dueMeta: "(10 days left)",
    isDueToday: false,
    submitted: 6,
    total: 38,
    maxMarks: 25,
    status: "Active",
    statusColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    tabCategory: "submitted",
  },
  {
    id: 8,
    title: "DBMS - SQL Queries",
    description: "Write optimized SQL queries with joins, subqueries, and composite indexes.",
    course: "DBMS (CSE-303)",
    courseColor: "bg-[#F3E8FF] dark:bg-[#34164D] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
    iconColor: "text-purple-500",
    dueDate: "Oct 02, 2025",
    dueMeta: "(12 days left)",
    isDueToday: false,
    submitted: 0,
    total: 40,
    maxMarks: 25,
    status: "Upcoming",
    statusColor: "bg-[#EBF5FF] dark:bg-[#0A2E47] text-[#2563EB] dark:text-[#60A5FA] border-[#2563EB]/20",
    tabCategory: "upcoming",
  },
  {
    id: 9,
    title: "CN - Simulation Report",
    description: "Write a report on packet switching network simulation in Cisco Packet Tracer.",
    course: "CN (CSE-304)",
    courseColor: "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    iconColor: "text-orange-500",
    dueDate: "Oct 05, 2025",
    dueMeta: "(15 days left)",
    isDueToday: false,
    submitted: 0,
    total: 28,
    maxMarks: 30,
    status: "Upcoming",
    statusColor: "bg-[#EBF5FF] dark:bg-[#0A2E47] text-[#2563EB] dark:text-[#60A5FA] border-[#2563EB]/20",
    tabCategory: "upcoming",
  },
  {
    id: 10,
    title: "OS - Project Submission",
    description: "Submit final mini-OS scheduler project files and documentation report.",
    course: "OS (CSE-305)",
    courseColor: "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    iconColor: "text-emerald-500",
    dueDate: "Oct 10, 2025",
    dueMeta: "(20 days left)",
    isDueToday: false,
    submitted: 0,
    total: 25,
    maxMarks: 50,
    status: "Upcoming",
    statusColor: "bg-[#EBF5FF] dark:bg-[#0A2E47] text-[#2563EB] dark:text-[#60A5FA] border-[#2563EB]/20",
    tabCategory: "upcoming",
  },
];

export const INITIAL_SAMPLE_SUBMISSIONS = [
  { roll: "22CS001", name: "Aarav Sharma", date: "Sep 17, 2025 • 08:30 PM", file: "aarav_dsa_sol.cpp", marks: "24/25", score: 24, feedback: "Clean time complexity.", status: "Graded" },
  { roll: "22CS002", name: "Ananya Verma", date: "Sep 17, 2025 • 11:15 PM", file: "ananya_arrays.zip", marks: "25/25", score: 25, feedback: "All edge cases covered.", status: "Graded" },
  { roll: "22CS003", name: "Arjun Reddy", date: "Sep 18, 2025 • 09:05 AM", file: "arjun_reddy_ps1.pdf", marks: "--/25", score: "", feedback: "", status: "Pending" },
  { roll: "22CS005", name: "Chetan Gupta", date: "Sep 18, 2025 • 10:20 AM", file: "chetan_arrays.cpp", marks: "--/25", score: "", feedback: "", status: "Pending" },
  { roll: "22CS006", name: "Dev Patel", date: "Sep 18, 2025 • 11:00 AM", file: "dev_dsa_submission.zip", marks: "--/25", score: "", feedback: "", status: "Pending" },
];

export const INITIAL_ATTENDANCE_CLASSES = [
  {
    id: "dsa",
    code: "CSE-301",
    shortName: "DSA",
    fullName: "Data Structures & Algorithms",
    batch: "Sem 5 • B.Tech CSE",
    semester: 5,
    studentsCount: 42,
    attendance: 78,
    present: 32,
    absent: 10,
    dotColor: "bg-[#159B72]",
    trend: "6%",
    badgeStyle: "bg-[#DDF4EB] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
  },
  {
    id: "webdev",
    code: "CSE-302",
    shortName: "WD",
    fullName: "Web Development",
    batch: "Sem 3 • B.Tech CSE",
    semester: 3,
    studentsCount: 38,
    attendance: 85,
    present: 32,
    absent: 6,
    dotColor: "bg-[#2563EB]",
    trend: "8%",
    badgeStyle: "bg-[#E8F3FF] dark:bg-[#082A40] text-[#2563EB] dark:text-[#60A5FA] border-[#2563EB]/20",
  },
  {
    id: "dbms",
    code: "CSE-303",
    shortName: "DBMS",
    fullName: "Database Management Systems",
    batch: "Sem 5 • B.Tech CSE",
    semester: 5,
    studentsCount: 40,
    attendance: 72,
    present: 29,
    absent: 11,
    dotColor: "bg-[#9333EA]",
    trend: "4%",
    badgeStyle: "bg-[#F5EDFF] dark:bg-[#2C1340] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
  },
  {
    id: "cn",
    code: "CSE-304",
    shortName: "CN",
    fullName: "Computer Networks",
    batch: "Sem 3 • B.Tech CSE",
    semester: 3,
    studentsCount: 28,
    attendance: 90,
    present: 25,
    absent: 3,
    dotColor: "bg-[#EA580C]",
    trend: "7%",
    badgeStyle: "bg-[#FFF3E8] dark:bg-[#382008] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
  },
];

export const INITIAL_ATTENDANCE_ROSTER = [
  { roll: "22CS001", name: "Aarav Sharma", status: "P" },
  { roll: "22CS002", name: "Ananya Verma", status: "P" },
  { roll: "22CS003", name: "Arjun Reddy", status: "P" },
  { roll: "22CS004", name: "Bhavya Nair", status: "A" },
  { roll: "22CS005", name: "Chetan Gupta", status: "P" },
  { roll: "22CS006", name: "Dev Patel", status: "P" },
  { roll: "22CS007", name: "Divya Kapoor", status: "P" },
  { roll: "22CS008", name: "Farhan Ali", status: "A" },
  { roll: "22CS009", name: "Gayatri Joshi", status: "P" },
  { roll: "22CS010", name: "Hamid Rza", status: "P" },
  { roll: "22CS011", name: "Ishaan Malhotra", status: "L" },
  { roll: "22CS012", name: "Jaya Mishra", status: "P" },
  { roll: "22CS013", name: "Kunal Bansal", status: "P" },
  { roll: "22CS014", name: "Lavanya Rao", status: "A" },
  { roll: "22CS015", name: "Manish Tiwari", status: "P" },
];

function broadcastFacultyUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(FACULTY_STORE_EVENT));
  }
}

export function getStoredFacultyAssignments() {
  if (typeof window === "undefined") return INITIAL_FACULTY_ASSIGNMENTS;
  try {
    const raw = localStorage.getItem(FACULTY_ASSIGNMENTS_KEY);
    if (!raw) return INITIAL_FACULTY_ASSIGNMENTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_FACULTY_ASSIGNMENTS;
  } catch {
    return INITIAL_FACULTY_ASSIGNMENTS;
  }
}

export function addFacultyAssignment(payload) {
  const list = getStoredFacultyAssignments();
  const courseColors = {
    "DSA (CSE-301)": "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
    "Web Dev (CSE-302)": "bg-[#F3E8FF] dark:bg-[#34164D] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
    "DBMS (CSE-303)": "bg-[#F3E8FF] dark:bg-[#34164D] text-[#9333EA] dark:text-[#C084FC] border-[#9333EA]/20",
    "CN (CSE-304)": "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    "OS (CSE-305)": "bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B] border-[#159B72]/20",
  };
  const formattedDate = payload.dueDate
    ? new Date(payload.dueDate).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    : "Oct 15, 2025";

  const nextId = list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const newItem = {
    id: nextId,
    title: payload.title.trim(),
    description: payload.description?.trim() || "Complete the coursework according to rubric guidelines.",
    course: payload.course || "DSA (CSE-301)",
    courseColor: courseColors[payload.course] || courseColors["DSA (CSE-301)"],
    iconColor: "text-emerald-500",
    dueDate: formattedDate,
    dueMeta: "(Upcoming)",
    isDueToday: false,
    submitted: 0,
    total: 42,
    maxMarks: Number(payload.maxMarks) || 25,
    status: "Pending",
    statusColor: "bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C] border-[#EA580C]/20",
    tabCategory: "pending",
    isCustom: true,
  };

  const updated = [newItem, ...list];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(FACULTY_ASSIGNMENTS_KEY, JSON.stringify(updated));
      broadcastFacultyUpdate();
    } catch {
      // Ignore
    }
  }
  return newItem;
}

export function getSubmissionsForAssignment(assignmentId, maxMarks = 25) {
  if (typeof window === "undefined") return INITIAL_SAMPLE_SUBMISSIONS;
  try {
    const raw = localStorage.getItem(FACULTY_SUBMISSIONS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    if (Array.isArray(map[assignmentId])) return map[assignmentId];
    return INITIAL_SAMPLE_SUBMISSIONS.map((sub) => ({
      ...sub,
      marks: sub.status === "Graded" ? `${Math.min(Number(sub.score) || 24, maxMarks)}/${maxMarks}` : `--/${maxMarks}`,
    }));
  } catch {
    return INITIAL_SAMPLE_SUBMISSIONS;
  }
}

export function gradeStudentSubmission(assignmentId, roll, score, feedback, maxMarks = 25) {
  if (typeof window === "undefined") return INITIAL_SAMPLE_SUBMISSIONS;
  try {
    const raw = localStorage.getItem(FACULTY_SUBMISSIONS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const current = getSubmissionsForAssignment(assignmentId, maxMarks);
    const updatedList = current.map((sub) =>
      sub.roll === roll
        ? {
            ...sub,
            score,
            marks: `${score}/${maxMarks}`,
            feedback: feedback || sub.feedback,
            status: "Graded",
          }
        : sub
    );
    map[assignmentId] = updatedList;
    localStorage.setItem(FACULTY_SUBMISSIONS_KEY, JSON.stringify(map));
    broadcastFacultyUpdate();
    return updatedList;
  } catch {
    return INITIAL_SAMPLE_SUBMISSIONS;
  }
}

export function getStoredAttendanceClasses() {
  if (typeof window === "undefined") return INITIAL_ATTENDANCE_CLASSES;
  try {
    const raw = localStorage.getItem(FACULTY_ATTENDANCE_CLASSES_KEY);
    if (!raw) return INITIAL_ATTENDANCE_CLASSES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_ATTENDANCE_CLASSES;
  } catch {
    return INITIAL_ATTENDANCE_CLASSES;
  }
}

export function getRosterForClass(classId) {
  if (typeof window === "undefined") return INITIAL_ATTENDANCE_ROSTER;
  try {
    const raw = localStorage.getItem(FACULTY_ATTENDANCE_ROSTERS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return Array.isArray(map[classId]) ? map[classId] : INITIAL_ATTENDANCE_ROSTER;
  } catch {
    return INITIAL_ATTENDANCE_ROSTER;
  }
}

export function saveAttendanceForClass(classId, updatedRoster) {
  const presentCount = updatedRoster.filter((s) => s.status === "P" || s.status === "L").length;
  const absentCount = updatedRoster.filter((s) => s.status === "A").length;
  const total = updatedRoster.length || 1;
  const pct = Math.round((presentCount / total) * 100);

  const classes = getStoredAttendanceClasses();
  const updatedClasses = classes.map((cls) => {
    if (cls.id !== classId) return cls;
    const scaledPresent = Math.round((pct / 100) * cls.studentsCount);
    const scaledAbsent = Math.max(0, cls.studentsCount - scaledPresent);
    return {
      ...cls,
      attendance: pct,
      present: scaledPresent,
      absent: scaledAbsent,
    };
  });

  if (typeof window !== "undefined") {
    try {
      const rawRosters = localStorage.getItem(FACULTY_ATTENDANCE_ROSTERS_KEY);
      const rosterMap = rawRosters ? JSON.parse(rawRosters) : {};
      rosterMap[classId] = updatedRoster;
      localStorage.setItem(FACULTY_ATTENDANCE_ROSTERS_KEY, JSON.stringify(rosterMap));
      localStorage.setItem(FACULTY_ATTENDANCE_CLASSES_KEY, JSON.stringify(updatedClasses));
      broadcastFacultyUpdate();
    } catch {
      // Ignore
    }
  }

  return { presentCount, absentCount, pct, updatedClasses };
}

export function downloadTextFile(filename, content, mimeType = "text/plain;charset=utf-8;") {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
