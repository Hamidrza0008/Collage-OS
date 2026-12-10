"use client";

import React, { useState, useEffect } from "react";
import AssignmentsHeroBanner from "./AssignmentsHeroBanner";
import AssignmentsKPICards from "./AssignmentsKPICards";
import AssignmentsTableSection from "./AssignmentsTableSection";
import AssignmentsQuickActions from "./AssignmentsQuickActions";
import AssignmentsUpcomingDeadlines from "./AssignmentsUpcomingDeadlines";
import AssignmentsAnalyticsCard from "./AssignmentsAnalyticsCard";
import AssignmentsAICard from "./AssignmentsAICard";
import CreateAssignmentModal from "./CreateAssignmentModal";
import AssignmentDetailsModal from "./AssignmentDetailsModal";
import { CheckCircle2 } from "lucide-react";
import {
  INITIAL_FACULTY_ASSIGNMENTS,
  FACULTY_STORE_EVENT,
  getStoredFacultyAssignments,
  addFacultyAssignment,
  downloadTextFile,
} from "../facultyStore";

export default function FacultyAssignmentsAssembler() {
  const [assignments, setAssignments] = useState(INITIAL_FACULTY_ASSIGNMENTS);
  const [activeTab, setActiveTab] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [initialClassId, setInitialClassId] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    const sync = () => {
      setAssignments(getStoredFacultyAssignments());
    };
    const timer = setTimeout(() => {
      sync();
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("create") === "1") {
          setInitialClassId(params.get("class"));
          setIsCreateModalOpen(true);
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

  const handleAssignmentCreated = (payload) => {
    const created = addFacultyAssignment(payload);
    setAssignments(getStoredFacultyAssignments());
    showToast(`Assignment "${created.title}" published for ${created.course}!`);
  };

  const handleDownloadReports = () => {
    const header = "ID,Title,Course,Due Date,Submitted,Total,Max Marks,Status";
    const rows = assignments.map((a) =>
      [
        a.id,
        `"${a.title}"`,
        `"${a.course}"`,
        `"${a.dueDate}"`,
        a.submitted,
        a.total,
        a.maxMarks || 25,
        a.status,
      ].join(",")
    );
    downloadTextFile(
      "faculty_assignments_report.csv",
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8;"
    );
    showToast("Downloaded faculty assignments report (CSV).");
  };

  const scrollToTable = (tab = "all") => {
    setActiveTab(tab);
    const el = document.getElementById("assignments-table-section");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-[1600px] mx-auto pb-10">
      {/* 1. Hero Banner */}
      <AssignmentsHeroBanner />

      {/* 2. Top 4 KPI Metrics */}
      <AssignmentsKPICards assignments={assignments} />

      {/* 3. 2-Column Grid: Left (Assignments Table) + Right (Quick Actions, Deadlines, Analytics, AI) */}
      <div className="flex flex-col xl:flex-row gap-5 sm:gap-6 items-start">
        {/* Left Column (Main Section) */}
        <div className="flex-1 w-full min-w-0">
          <AssignmentsTableSection
            assignments={assignments}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onSelectAssignment={(item) => setSelectedAssignment(item)}
          />
        </div>

        {/* Right Column (Sidebar Widgets) */}
        <div className="w-full xl:w-[340px] 2xl:w-[380px] shrink-0 space-y-5 sm:space-y-6">
          <AssignmentsQuickActions
            onCreateNewClick={() => {
              setInitialClassId(null);
              setIsCreateModalOpen(true);
            }}
            onViewSubmissionsClick={() => scrollToTable("submitted")}
            onManageAllClick={() => scrollToTable("all")}
            onDownloadReportsClick={handleDownloadReports}
          />
          <AssignmentsUpcomingDeadlines
            assignments={assignments}
            onSelectAssignment={(item) => setSelectedAssignment(item)}
            onViewAll={() => scrollToTable("pending")}
          />
          <AssignmentsAnalyticsCard
            assignments={assignments}
            onViewDetails={() => scrollToTable("submitted")}
          />
          <AssignmentsAICard />
        </div>
      </div>

      {/* Create New Assignment Modal */}
      <CreateAssignmentModal
        isOpen={isCreateModalOpen}
        initialClassId={initialClassId}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={handleAssignmentCreated}
      />

      {/* Assignment Details / Submissions Inspection Modal */}
      <AssignmentDetailsModal
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignment(null)}
        onToast={(msg) => showToast(msg)}
      />

      {/* Success Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#063327] text-white border border-emerald-500/40 shadow-xl animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
