"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_EDIT_PROFILE_DATA,
  PROFILE_STORAGE_KEY,
} from "@/components/profile/edit/editProfileData";

const AuthContext = createContext(null);

const DEMO_ACCOUNTS_KEY = "college_os_demo_accounts_v1";

const DEFAULT_STUDENT = {
  id: "std_22cs087",
  name: "Hamid Rza",
  email: "hamid@college.edu",
  enrollmentNo: "22CS087",
  rollNumber: "22CS087",
  phone: "+91 98765 43210",
  role: "student",
  department: "Computer Science & Engineering",
  semester: "7th Semester",
  section: "A",
  academicStatus: "Active",
  accountStatus: "ACTIVE",
  isActivated: true,
  avatar: "/assets/layout/profile-avatar.jpg",
  bio: "Student | Developer | Always learning",
  skills: ["React", "Next.js", "JavaScript", "MongoDB"],
};

const DEFAULT_FACULTY = {
  id: "fac_arjun_mehta",
  name: "Dr. Arjun Mehta",
  email: "arjun.mehta@college.edu",
  employeeId: "EMP-1042",
  role: "faculty",
  department: "Computer Science",
  designation: "Faculty • Computer Science",
  assignedClasses: [
    "Data Structures & Algorithms",
    "Web Development",
    "Database Management Systems",
    "Computer Networks",
  ],
  assignedSubjects: ["DSA", "Web Dev", "DBMS", "CN"],
  academicStatus: "Active",
  accountStatus: "ACTIVE",
  isActivated: true,
  avatar: "/assets/profile/dr-arjun-mehta.jpg",
};

function deriveNameFromEmail(email = "", fallback = "Campus User") {
  const local = email.split("@")[0]?.trim();
  if (!local) return fallback;
  const parts = local
    .replace(/[._-]+/g, " ")
    .replace(/\d+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

function getStoredAccounts() {
  if (typeof window === "undefined") return [DEFAULT_STUDENT, DEFAULT_FACULTY];
  try {
    const raw = localStorage.getItem(DEMO_ACCOUNTS_KEY);
    if (!raw) {
      const seed = [DEFAULT_STUDENT, DEFAULT_FACULTY];
      localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [DEFAULT_STUDENT, DEFAULT_FACULTY];
  } catch {
    return [DEFAULT_STUDENT, DEFAULT_FACULTY];
  }
}

function saveAccountToRegistry(account) {
  if (typeof window === "undefined" || !account) return;
  try {
    const accounts = getStoredAccounts();
    const idKey = account.role === "student"
      ? (account.enrollmentNo || "").toLowerCase()
      : (account.employeeId || "").toLowerCase();
    const emailKey = (account.email || "").toLowerCase();

    const idx = accounts.findIndex((a) => {
      if (a.role !== account.role) return false;
      const aId = a.role === "student"
        ? (a.enrollmentNo || "").toLowerCase()
        : (a.employeeId || "").toLowerCase();
      return (idKey && aId === idKey) || (emailKey && (a.email || "").toLowerCase() === emailKey);
    });

    const updated = [...accounts];
    if (idx >= 0) {
      updated[idx] = { ...updated[idx], ...account };
    } else {
      updated.unshift(account);
    }
    localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

function syncStudentProfileStorage(studentUser) {
  if (typeof window === "undefined" || !studentUser) return;
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : DEFAULT_EDIT_PROFILE_DATA;
    const handle = (studentUser.name || "student")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const updatedProfile = {
      ...DEFAULT_EDIT_PROFILE_DATA,
      ...existing,
      name: studentUser.name || existing.name,
      username: `@${handle || "student"}`,
      bio: studentUser.bio || existing.bio,
      avatar: studentUser.avatar || existing.avatar,
      academic: {
        ...DEFAULT_EDIT_PROFILE_DATA.academic,
        ...(existing.academic || {}),
        department: studentUser.department || DEFAULT_EDIT_PROFILE_DATA.academic.department,
        semester: studentUser.semester || DEFAULT_EDIT_PROFILE_DATA.academic.semester,
        rollNo: studentUser.enrollmentNo || DEFAULT_EDIT_PROFILE_DATA.academic.rollNo,
      },
    };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
    window.dispatchEvent(new CustomEvent("college_os_profile_updated"));
  } catch {
    // Ignore
  }
}

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Flow-state for Student Account Activation:
  // Step 1: Verify Identity -> Step 2: Confirm Details -> Step 3: Set Password
  const [activationState, setActivationState] = useState({
    step1Completed: false,
    step2Completed: false,
    enrollmentNo: "",
    email: "",
    name: "Hamid Rza",
    department: "Computer Science & Engineering",
    semester: "7th Semester",
    section: "A",
    rollNumber: "22CS087",
    phone: "+91 98765 43210",
    academicStatus: "Active",
    bio: "Student | Developer | Always learning",
    skills: ["React", "Next.js", "JavaScript", "MongoDB"],
  });

  // Rehydrate auth state on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const storedUser = localStorage.getItem("college_os_auth_user");
        const hasCookie = typeof document !== "undefined" && document.cookie.includes("college_os_session=true");

        if (storedUser && hasCookie) {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          setIsAuthenticated(true);
        } else if (hasCookie && !storedUser) {
          // Path-aware fallback demo user if cookie exists but localStorage was cleared
          const isFacultyPath = typeof window !== "undefined" && window.location.pathname.startsWith("/faculty");
          const fallbackUser = isFacultyPath ? DEFAULT_FACULTY : DEFAULT_STUDENT;
          setUser(fallbackUser);
          setIsAuthenticated(true);
          localStorage.setItem("college_os_auth_user", JSON.stringify(fallbackUser));
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }

        // Rehydrate activation state from sessionStorage if user refreshed during flow
        const storedActivation = sessionStorage.getItem("college_os_activation_state");
        if (storedActivation) {
          setActivationState(JSON.parse(storedActivation));
        }
      } catch {
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Helper to set cookie with role
  const setAuthCookie = (val = "true", role = "student") => {
    if (typeof document !== "undefined") {
      document.cookie = `college_os_session=${val}; path=/; max-age=86400; SameSite=Lax`;
      document.cookie = `college_os_role=${role}; path=/; max-age=86400; SameSite=Lax`;
    }
  };

  // Helper to remove cookie
  const clearAuthCookie = () => {
    if (typeof document !== "undefined") {
      document.cookie = "college_os_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
      document.cookie = "college_os_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    }
  };

  // 1. Student / Staff Login (supports registered localStorage accounts + open demo fallback)
  const login = async ({ identifier, password, role = "student", skipPasswordCheck = false }) => {
    setIsLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));

      const cleanId = (identifier || "").trim();
      const lowerId = cleanId.toLowerCase();
      const accounts = getStoredAccounts();

      const matched = accounts.find((acc) => {
        if (acc.role !== role) return false;
        const accId =
          role === "student"
            ? (acc.enrollmentNo || "").toLowerCase()
            : (acc.employeeId || "").toLowerCase();
        const accEmail = (acc.email || "").toLowerCase();
        return (accId && accId === lowerId) || (accEmail && accEmail === lowerId);
      });

      if (matched && matched.hasCustomPassword && !skipPasswordCheck) {
        if (matched.password !== password) {
          throw new Error(
            "Incorrect password for this account. Try Forgot Password or use Auto-fill Demo."
          );
        }
      }

      let authUser;
      if (matched) {
        authUser = { ...matched };
        delete authUser.password;
      } else if (role === "student") {
        const isEmail = cleanId.includes("@");
        const derivedName = isEmail ? deriveNameFromEmail(cleanId, "Hamid Rza") : "Hamid Rza";
        const resolvedEnrollment = isEmail
          ? DEFAULT_STUDENT.enrollmentNo
          : cleanId.toUpperCase() || DEFAULT_STUDENT.enrollmentNo;
        const resolvedEmail = isEmail ? lowerId : DEFAULT_STUDENT.email;

        authUser = {
          ...DEFAULT_STUDENT,
          id: `std_${resolvedEnrollment.toLowerCase()}`,
          name: derivedName,
          enrollmentNo: resolvedEnrollment,
          rollNumber: resolvedEnrollment,
          email: resolvedEmail,
        };
      } else {
        const isEmail = cleanId.includes("@");
        const derivedName = isEmail
          ? `Dr. ${deriveNameFromEmail(cleanId, "Arjun Mehta")}`
          : DEFAULT_FACULTY.name;
        const resolvedEmpId = isEmail
          ? DEFAULT_FACULTY.employeeId
          : cleanId.toUpperCase() || DEFAULT_FACULTY.employeeId;
        const resolvedEmail = isEmail ? lowerId : DEFAULT_FACULTY.email;

        authUser = {
          ...DEFAULT_FACULTY,
          id: `fac_${resolvedEmpId.toLowerCase()}`,
          name: derivedName,
          employeeId: resolvedEmpId,
          email: resolvedEmail,
        };
      }

      setUser(authUser);
      setIsAuthenticated(true);
      setAuthCookie("true", authUser.role);
      localStorage.setItem("college_os_auth_user", JSON.stringify(authUser));
      if (authUser.role === "student") {
        syncStudentProfileStorage(authUser);
      }

      if (authUser.role === "student") {
        router.push("/student");
      } else {
        router.push("/faculty");
      }

      return { success: true, user: authUser };
    } finally {
      setIsLoading(false);
    }
  };

  // 1b. One-click Google Demo Sign-In
  const loginWithGoogleDemo = async (role = "student") => {
    const demoAccount = role === "faculty" ? DEFAULT_FACULTY : DEFAULT_STUDENT;
    return login({
      identifier: role === "faculty" ? demoAccount.employeeId : demoAccount.enrollmentNo,
      password: "",
      role,
      skipPasswordCheck: true,
    });
  };

  // 2. Logout
  const logout = () => {
    const isFaculty = user?.role === "faculty";
    setUser(null);
    setIsAuthenticated(false);
    clearAuthCookie();
    localStorage.removeItem("college_os_auth_user");
    router.push(isFaculty ? "/auth/faculty" : "/auth/student");
  };

  // 3. Activation Flow: Step 1 -> Verify Identity
  const verifyIdentity = async ({ enrollmentNo, email, name, department, semester }) => {
    setIsLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 350));

      const cleanEnroll = enrollmentNo.trim().toUpperCase();
      const cleanEmail = email.trim().toLowerCase();
      const isDefaultStudent =
        cleanEnroll === "22CS087" || cleanEmail === "hamid@college.edu";
      const resolvedName =
        name?.trim() ||
        (isDefaultStudent ? "Hamid Rza" : deriveNameFromEmail(cleanEmail, "Student User"));

      const updatedState = {
        ...activationState,
        step1Completed: true,
        step2Completed: false,
        enrollmentNo: cleanEnroll,
        email: cleanEmail,
        rollNumber: cleanEnroll,
        name: resolvedName,
        department: department?.trim() || activationState.department,
        semester: semester?.trim() || activationState.semester,
      };

      setActivationState(updatedState);
      sessionStorage.setItem("college_os_activation_state", JSON.stringify(updatedState));
      return { success: true };
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Activation Flow: Step 2 -> Confirm Institutional Details
  const confirmDetails = async ({ bio, skills, name, department } = {}) => {
    setIsLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 250));

      const updatedState = {
        ...activationState,
        step2Completed: true,
        name: name !== undefined && name.trim() ? name.trim() : activationState.name,
        department:
          department !== undefined && department.trim()
            ? department.trim()
            : activationState.department,
        bio: bio !== undefined ? bio : activationState.bio,
        skills: skills !== undefined ? skills : activationState.skills,
      };

      setActivationState(updatedState);
      sessionStorage.setItem("college_os_activation_state", JSON.stringify(updatedState));
      return { success: true };
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Activation Flow: Step 3 -> Create & Set Password (persists to demo registry)
  const setPasswordAndActivate = async (password) => {
    setIsLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 400));

      const enroll = activationState.enrollmentNo || "22CS087";
      const newStudentUser = {
        ...DEFAULT_STUDENT,
        id: `std_${enroll.toLowerCase()}`,
        enrollmentNo: enroll,
        email: activationState.email || "hamid@college.edu",
        name: activationState.name || "Hamid Rza",
        department: activationState.department,
        semester: activationState.semester,
        section: activationState.section,
        rollNumber: activationState.rollNumber || enroll,
        phone: activationState.phone,
        bio: activationState.bio,
        skills: activationState.skills,
        isActivated: true,
        accountStatus: "ACTIVE",
      };

      saveAccountToRegistry({
        ...newStudentUser,
        password,
        hasCustomPassword: true,
      });

      // Transition account to ACTIVE and establish authenticated session
      setUser(newStudentUser);
      setIsAuthenticated(true);
      setAuthCookie("true", "student");
      localStorage.setItem("college_os_auth_user", JSON.stringify(newStudentUser));
      syncStudentProfileStorage(newStudentUser);
      sessionStorage.removeItem("college_os_activation_state");

      router.push("/student");
      return { success: true, user: newStudentUser };
    } finally {
      setIsLoading(false);
    }
  };

  // 6. Faculty Activation Persistence
  const activateFacultyAccount = async ({
    employeeId,
    email,
    name,
    department,
    designation,
    password,
    autoLogin = false,
  }) => {
    const cleanEmpId = (employeeId || "EMP-1042").trim().toUpperCase();
    const cleanEmail = (email || "arjun.mehta@college.edu").trim().toLowerCase();
    const newFacultyUser = {
      ...DEFAULT_FACULTY,
      id: `fac_${cleanEmpId.toLowerCase()}`,
      employeeId: cleanEmpId,
      email: cleanEmail,
      name: name || deriveNameFromEmail(cleanEmail, "Dr. Arjun Mehta"),
      department: department || "Computer Science",
      designation: designation || `Faculty • ${department || "Computer Science"}`,
      isActivated: true,
      accountStatus: "ACTIVE",
    };

    saveAccountToRegistry({
      ...newFacultyUser,
      password,
      hasCustomPassword: true,
    });

    if (autoLogin) {
      setUser(newFacultyUser);
      setIsAuthenticated(true);
      setAuthCookie("true", "faculty");
      localStorage.setItem("college_os_auth_user", JSON.stringify(newFacultyUser));
      router.push("/faculty");
    }

    return { success: true, user: newFacultyUser };
  };

  // 7. Password Reset Persistence
  const resetAccountPassword = async ({ identifier, email, role = "student", newPassword }) => {
    const cleanId = (identifier || "").trim().toUpperCase();
    const cleanEmail = (email || "").trim().toLowerCase();
    const accounts = getStoredAccounts();

    const matched = accounts.find((acc) => {
      if (acc.role !== role) return false;
      const accId =
        role === "student"
          ? (acc.enrollmentNo || "").toUpperCase()
          : (acc.employeeId || "").toUpperCase();
      return (cleanId && accId === cleanId) || (cleanEmail && (acc.email || "").toLowerCase() === cleanEmail);
    });

    if (matched) {
      saveAccountToRegistry({
        ...matched,
        password: newPassword,
        hasCustomPassword: true,
      });
    } else if (role === "student") {
      saveAccountToRegistry({
        ...DEFAULT_STUDENT,
        id: `std_${(cleanId || "22cs087").toLowerCase()}`,
        enrollmentNo: cleanId || DEFAULT_STUDENT.enrollmentNo,
        rollNumber: cleanId || DEFAULT_STUDENT.rollNumber,
        email: cleanEmail || DEFAULT_STUDENT.email,
        name: deriveNameFromEmail(cleanEmail, DEFAULT_STUDENT.name),
        password: newPassword,
        hasCustomPassword: true,
      });
    } else {
      saveAccountToRegistry({
        ...DEFAULT_FACULTY,
        id: `fac_${(cleanId || "emp-1042").toLowerCase()}`,
        employeeId: cleanId || DEFAULT_FACULTY.employeeId,
        email: cleanEmail || DEFAULT_FACULTY.email,
        name: deriveNameFromEmail(cleanEmail, DEFAULT_FACULTY.name),
        password: newPassword,
        hasCustomPassword: true,
      });
    }

    return { success: true };
  };

  // 8. Update active user profile in session + registry
  const updateCurrentUser = (updates = {}) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      try {
        localStorage.setItem("college_os_auth_user", JSON.stringify(updated));
        saveAccountToRegistry(updated);
      } catch {
        // Ignore
      }
      return updated;
    });
  };

  // Reset activation flow
  const resetActivation = () => {
    setActivationState({
      step1Completed: false,
      step2Completed: false,
      enrollmentNo: "",
      email: "",
      name: "Hamid Rza",
      department: "Computer Science & Engineering",
      semester: "7th Semester",
      section: "A",
      rollNumber: "22CS087",
      phone: "+91 98765 43210",
      academicStatus: "Active",
      bio: "Student | Developer | Always learning",
      skills: ["React", "Next.js", "JavaScript", "MongoDB"],
    });
    sessionStorage.removeItem("college_os_activation_state");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        loginWithGoogleDemo,
        logout,
        activationState,
        verifyIdentity,
        confirmDetails,
        setPasswordAndActivate,
        activateFacultyAccount,
        resetAccountPassword,
        updateCurrentUser,
        resetActivation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
