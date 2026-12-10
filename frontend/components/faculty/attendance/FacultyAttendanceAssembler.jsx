"use client";

import React, { useState, useEffect } from "react";
import AttendanceHeroBanner from "./AttendanceHeroBanner";
import AttendanceKPICards from "./AttendanceKPICards";
import AttendanceClassesList from "./AttendanceClassesList";
import AttendanceSummaryTable from "./AttendanceSummaryTable";
import AttendanceOverviewCard from "./AttendanceOverviewCard";
import AttendanceQuickActions from "./AttendanceQuickActions";
import AttendanceTodayClasses from "./AttendanceTodayClasses";
import AttendanceMarkModal from "./AttendanceMarkModal";
import { CheckCircle2 } from "lucide-react";
import {
  INITIAL_ATTENDANCE_CLASSES,
  FACULTY_STORE_EVENT,
  getStoredAttendanceClasses,
  downloadTextFile,
} from "../facultyStore";

export default function FacultyAttendanceAssembler() {
  const [classes, setClasses] = useState(INITIAL_ATTENDANCE_CLASSES);
  const [activeMarkClass, setActiveMarkClass] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    const sync = () => {
      setClasses(getStoredAttendanceClasses());
    };
    const timer = setTimeout(() => {
      const loaded = getStoredAttendanceClasses();
      setClasses(loaded);
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const classId = params.get("class");
        if (classId) {
          const matched = loaded.find((c) => c.id === classId);
          if (matched) setActiveMarkClass(matched);
        }
      }
    }, 0);

    window.addEventListener(FACULTY_STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(FACULTY_STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleBulkUploadFile = (file) => {
    showToast(`Imported attendance roster "${file.name}" (${Math.max(1, Math.round(file.size / 1024))} KB).`);
  };

  const handleExportReport = () => {
    const header = "Course Code,Class Name,Batch,Total Students,Present,Absent,Attendance %";
    const rows = classes.map((c) =>
      [
        c.code,
        `"${c.fullName}"`,
        `"${c.batch}"`,
        c.studentsCount,
        c.present,
        c.absent,
        `${c.attendance}%`,
      ].join(",")
    );
    downloadTextFile(
      "faculty_attendance_report.csv",
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8;"
    );
    showToast("Exported class-wise attendance report (CSV).");
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-[1600px] mx-auto pb-10">
      {/* 1. Hero Banner */}
      <AttendanceHeroBanner />

      {/* 2. Top 4 KPI Metrics */}
      <AttendanceKPICards classes={classes} />

      {/* 3. 2-Column Layout: Left (Classes & Summary Table) + Right (Overview, Quick Actions, Today's Classes) */}
      <div className="flex flex-col xl:flex-row gap-5 sm:gap-6 items-start">
        {/* Left Column (Main Section) */}
        <div className="flex-1 w-full space-y-5 sm:space-y-6 min-w-0">
          <AttendanceClassesList
            classes={classes}
            onMarkAttendance={(cls) => setActiveMarkClass(cls)}
          />
          <AttendanceSummaryTable classes={classes} />
        </div>

        {/* Right Column (Sidebar Widgets) */}
        <div className="w-full xl:w-[340px] 2xl:w-[380px] shrink-0 space-y-5 sm:space-y-6">
          <AttendanceOverviewCard />
          <AttendanceQuickActions
            onTakeAttendanceClick={() => setActiveMarkClass(classes[0] || INITIAL_ATTENDANCE_CLASSES[0])}
            onBulkUploadFile={handleBulkUploadFile}
            onExportReportClick={handleExportReport}
          />
          <AttendanceTodayClasses />
        </div>
      </div>

      {/* Mark Attendance Modal */}
      {activeMarkClass && (
        <AttendanceMarkModal
          activeClass={activeMarkClass}
          onClose={() => setActiveMarkClass(null)}
          onSaveSuccess={(msg, updatedClasses) => {
            if (updatedClasses) setClasses(updatedClasses);
            showToast(msg);
          }}
        />
      )}

      {/* Success Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#063327] text-white border border-emerald-500/40 shadow-xl animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
