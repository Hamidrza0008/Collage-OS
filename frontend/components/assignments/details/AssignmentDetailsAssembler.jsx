"use client";

import { useState, useEffect } from "react";
import { isSaved as checkIsSaved, toggleSavedItem, subscribeToSavedChanges } from "@/components/saved/savedItemsStore";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getAssignmentDetails } from "./assignmentDetailsData";
import AssignmentHero from "./AssignmentHero";
import AssignmentOverview from "./AssignmentOverview";
import ProblemStatement from "./ProblemStatement";
import AssignmentRequirements from "./AssignmentRequirements";
import TeacherInstructions from "./TeacherInstructions";
import AssignmentResources from "./AssignmentResources";
import SubmissionWorkspace from "./SubmissionWorkspace";
import SubmissionHistory from "./SubmissionHistory";
import FacultyFeedback from "./FacultyFeedback";
import DeadlineCard from "./DeadlineCard";
import SubmissionStatusCard from "./SubmissionStatusCard";
import GradingRubric from "./GradingRubric";
import FacultyCard from "./FacultyCard";
import AssignmentQuickActions from "./AssignmentQuickActions";
import AskFacultyModal from "./AskFacultyModal";
import SubmitConfirmationModal from "./SubmitConfirmationModal";
import ReportProblemModal from "./ReportProblemModal";
import SubmissionHistoryModal from "./SubmissionHistoryModal";
import MobileSubmissionBar from "./MobileSubmissionBar";
import DocumentViewerModal from "@/components/shared/DocumentViewerModal";
import AssignmentNotFound from "./AssignmentNotFound";
import AssignmentDetailsSkeleton from "./AssignmentDetailsSkeleton";

const STUDENT_SUBMISSIONS_KEY = "college_os_student_submissions_v1";
const STUDENT_ASSIGNMENTS_KEY = "college_os_student_assignments_v1";
const STUDENT_ASSIGNMENTS_EVENT = "college_os_student_assignments_updated";

function syncAssignmentStatusInList(assignmentId, nextStatus, dueStatus, urgency) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STUDENT_ASSIGNMENTS_KEY);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    const updated = list.map((item) =>
      String(item.id) === String(assignmentId)
        ? {
            ...item,
            status: nextStatus,
            dueStatus,
            urgency,
          }
        : item
    );
    localStorage.setItem(STUDENT_ASSIGNMENTS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(STUDENT_ASSIGNMENTS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export default function AssignmentDetailsAssembler({ assignmentId, isLoading = false }) {
  const initialAssignment = getAssignmentDetails(assignmentId);

  // Interactive Component State (all hooks declared unconditionally at top level)
  const [assignment, setAssignment] = useState(initialAssignment);
  const [hasResolvedClient, setHasResolvedClient] = useState(Boolean(initialAssignment));
  const [isSaved, setIsSaved] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState(initialAssignment?.submission || null);
  const [submissionHistory, setSubmissionHistory] = useState(
    initialAssignment?.submissionHistory || []
  );
  const [pendingPayload, setPendingPayload] = useState(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyModalInitialAttempt, setHistoryModalInitialAttempt] = useState(null);
  const [activeDocument, setActiveDocument] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const resolved = getAssignmentDetails(assignmentId);
      if (resolved) {
        setAssignment((prev) => prev || resolved);
        setIsSaved(checkIsSaved("assignment", resolved.id));
        try {
          const raw = localStorage.getItem(STUDENT_SUBMISSIONS_KEY);
          if (raw) {
            const map = JSON.parse(raw);
            const stored = map?.[resolved.id];
            if (stored) {
              setActiveSubmission(stored.activeSubmission ?? null);
              setSubmissionHistory(stored.submissionHistory || []);
              if (stored.status) {
                setAssignment((prev) =>
                  (prev || resolved)
                    ? {
                        ...(prev || resolved),
                        status: stored.status,
                        dueStatus: stored.dueStatus || (prev || resolved).dueStatus,
                        currentAttempt: stored.currentAttempt ?? (prev || resolved).currentAttempt,
                      }
                    : null
                );
              }
            }
          }
        } catch {
          // Ignore parse error
        }
      }
      setHasResolvedClient(true);
    }, 0);

    const unsubscribe = subscribeToSavedChanges(() => {
      const resolved = getAssignmentDetails(assignmentId);
      const activeId = resolved?.id || assignmentId;
      if (activeId) setIsSaved(checkIsSaved("assignment", activeId));
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [assignmentId]);

  // Deep-link query param detection for ?modal=history or ?view=history
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("view") === "history" || urlParams.get("modal") === "history") {
        const timer = setTimeout(() => {
          setIsHistoryModalOpen(true);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  if (isLoading || (!assignment && !hasResolvedClient)) {
    return <AssignmentDetailsSkeleton />;
  }

  if (!assignment) {
    return <AssignmentNotFound assignmentId={assignmentId} />;
  }

  const handleOpenHistoryModal = (attemptNum = null) => {
    setHistoryModalInitialAttempt(attemptNum);
    setIsHistoryModalOpen(true);
  };

  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const handleToggleSave = () => {
    if (!assignment?.id) return;
    const res = toggleSavedItem("assignment", assignment.id);
    setIsSaved(res.isSaved);
    showToast(
      res.isSaved
        ? "Assignment saved! You can review it in your saved items."
        : "Assignment removed from saved items."
    );
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
    }
    showToast("Assignment link copied to clipboard.");
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: `${assignment.subject} — ${assignment.title}`,
          text: assignment.description,
          url: window.location.href,
        })
        .catch(() => handleCopyLink());
    } else {
      handleCopyLink();
    }
  };

  const handleScrollToSubmission = () => {
    const el = document.getElementById("submission-workspace");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleInitiateSubmit = (payload) => {
    setPendingPayload(payload);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmSubmit = (payload) => {
    const attemptNum = (activeSubmission ? activeSubmission.attempt : 0) + 1;
    const nowTime = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const newFiles = [];
    if (payload.primaryFile) {
      newFiles.push({
        name: payload.primaryFile.name,
        size: `${(payload.primaryFile.size / (1024 * 1024)).toFixed(1)} MB`,
        type: "Primary Solution",
      });
    }
    if (payload.docFile) {
      newFiles.push({
        name: payload.docFile.name,
        size: `${(payload.docFile.size / (1024 * 1024)).toFixed(1)} MB`,
        type: "Documentation",
      });
    }
    if (payload.screenshotFile) {
      newFiles.push({
        name: payload.screenshotFile.name,
        size: `${(payload.screenshotFile.size / (1024 * 1024)).toFixed(1)} MB`,
        type: "Screenshot Proof",
      });
    }

    const createdSubmission = {
      submittedAt: nowTime,
      attempt: attemptNum,
      status: "Under Review",
      files: newFiles,
      githubUrl: payload.githubUrl,
      demoUrl: payload.demoUrl,
      notes: payload.notes,
    };

    const newHistoryVersion = {
      version: `Version ${submissionHistory.length + 1}`,
      submittedAt: nowTime,
      status: "Submitted",
      reviewState: "Under Review",
      attemptNumber: attemptNum,
      files: newFiles,
      githubUrl: payload.githubUrl,
      demoUrl: payload.demoUrl,
      notes: payload.notes,
      marksEarned: null,
    };

    const nextHistory = [newHistoryVersion, ...submissionHistory];
    setActiveSubmission(createdSubmission);
    setSubmissionHistory(nextHistory);

    setAssignment((prev) => ({
      ...prev,
      status: "submitted",
      dueStatus: "Submitted before deadline",
      currentAttempt: attemptNum,
    }));

    if (typeof window !== "undefined" && assignment?.id) {
      try {
        const raw = localStorage.getItem(STUDENT_SUBMISSIONS_KEY);
        const map = raw ? JSON.parse(raw) : {};
        map[assignment.id] = {
          activeSubmission: createdSubmission,
          submissionHistory: nextHistory,
          status: "submitted",
          dueStatus: "Submitted before deadline",
          currentAttempt: attemptNum,
        };
        localStorage.setItem(STUDENT_SUBMISSIONS_KEY, JSON.stringify(map));
        syncAssignmentStatusInList(assignment.id, "submitted", "Submitted", "submitted");
      } catch {
        // Ignore
      }
    }

    showToast("Assignment submitted successfully! Solution queued for faculty evaluation.");
    handleScrollToSubmission();
  };

  const handleDownloadResource = (name) => {
    showToast(`Downloading "${name}"...`);
  };

  const handlePreviewResource = (file) => {
    const fileName = file.name || "Document.pdf";
    const ext = fileName.split(".").pop()?.toLowerCase();
    const isSupported = ext === "pdf" || ["png", "jpg", "jpeg", "webp", "gif"].includes(ext);

    if (!isSupported) {
      handleDownloadResource(fileName);
      return;
    }

    setActiveDocument({
      id: file.id || fileName,
      name: fileName,
      type: file.type || (ext === "pdf" ? "application/pdf" : "image/jpeg"),
      size: file.size || "",
      url: file.url && file.url !== "#" ? file.url : "/assets/documents/sample-assignment.pdf",
    });
  };

  const handleDownloadBrief = () => {
    const brief = assignment.resources?.[0]?.name || "Assignment_Brief.pdf";
    showToast(`Downloading "${brief}"...`);
  };

  const handleDownloadAllResources = () => {
    showToast(`Downloading all resources bundle for "${assignment.title}"...`);
  };

  const handleDownloadSubmittedFiles = () => {
    showToast("Downloading your submitted solution package...");
  };

  const handleAskQuestionSubmit = ({ subject, message }) => {
    showToast(`Question on "${subject}" sent to ${assignment.faculty?.name || "faculty"}!`);
  };

  const handleReportProblemSubmit = ({ issueType }) => {
    showToast(`Issue reported: "${issueType}". Academic committee will investigate.`);
  };

  const handleResetForTesting = () => {
    setActiveSubmission(null);
    setAssignment((prev) => ({
      ...prev,
      status: "pending",
      dueStatus: "Due in 2 days",
    }));
    if (typeof window !== "undefined" && assignment?.id) {
      try {
        const raw = localStorage.getItem(STUDENT_SUBMISSIONS_KEY);
        const map = raw ? JSON.parse(raw) : {};
        map[assignment.id] = {
          activeSubmission: null,
          submissionHistory,
          status: "pending",
          dueStatus: "Due in 2 days",
          currentAttempt: assignment.currentAttempt,
        };
        localStorage.setItem(STUDENT_SUBMISSIONS_KEY, JSON.stringify(map));
        syncAssignmentStatusInList(assignment.id, "pending", "Due in 2 days", "urgent");
      } catch {
        // Ignore
      }
    }
    showToast("Workspace reopened for new submission attempt.");
    handleScrollToSubmission();
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto pb-20 lg:pb-12 space-y-4">
      {/* Compact Back Navigation (Strictly no large breadcrumb) */}
      <div className="flex items-center justify-between">
        <Link
          href="/student/assignments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#55786B] dark:text-[#8FAFA4] hover:text-[#0B3024] dark:hover:text-[#F1FAF6] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Assignments</span>
        </Link>
      </div>

      {/* ========================================================================= */}
      {/* MASTER 2-COLUMN GRID (Left ~2/3 Main Content + Right ~1/3 Sticky Sidebar) */}
      {/* Both columns start at the EXACT SAME top vertical level                   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ========================================================================= */}
        {/* MAIN 2/3 COLUMN: Hero, Overview, Problem, Requirements, Instructions,     */}
        {/* Resources, Submission Workspace, Submission History, Faculty Feedback     */}
        {/* ========================================================================= */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Assignment Hero */}
          <AssignmentHero
            assignment={assignment}
            isSaved={isSaved}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onOpenReportModal={() => setIsReportModalOpen(true)}
            onSubmitClick={handleScrollToSubmission}
            onOpenHistoryModal={() => handleOpenHistoryModal()}
          />

          {/* 2. Assignment Overview */}
          <AssignmentOverview overview={assignment.overview} />

          {/* 3. Problem Statement & Specification */}
          <ProblemStatement problemStatement={assignment.problemStatement} />

          {/* 4. Submission Checklist & Requirements */}
          <AssignmentRequirements
            requirements={assignment.requirements}
            requiredStack={assignment.requiredStack}
          />

          {/* 5. Teacher Instructions */}
          <TeacherInstructions instructions={assignment.teacherInstructions} />

          {/* 6. Attached Resources */}
          <AssignmentResources
            resources={assignment.resources}
            onDownload={handleDownloadResource}
            onPreview={handlePreviewResource}
          />

          {/* 7. Central Submission Workspace (Most Important Section) */}
          <SubmissionWorkspace
            assignment={assignment}
            activeSubmission={activeSubmission}
            onInitiateSubmit={handleInitiateSubmit}
            onDownloadSubmittedFiles={handleDownloadSubmittedFiles}
            onResetSubmissionForTesting={handleResetForTesting}
            onOpenHistoryModal={() => handleOpenHistoryModal()}
          />

          {/* 8. Submission History */}
          <SubmissionHistory
            history={submissionHistory}
            onViewInModal={(attemptNum) => handleOpenHistoryModal(attemptNum)}
          />

          {/* 9. Faculty Evaluation Feedback */}
          <FacultyFeedback
            feedback={assignment.feedback}
            isSubmitted={Boolean(activeSubmission)}
            isGraded={assignment.status === "graded"}
            onViewHistoryModal={() => handleOpenHistoryModal()}
          />
        </div>

        {/* ========================================================================= */}
        {/* RIGHT 1/3 SIDEBAR: Sticky desktop, begins at exact same top level as Hero */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          {/* 1. Deadline Card */}
          <DeadlineCard assignment={assignment} activeSubmission={activeSubmission} />

          {/* 2. Submission Status Card */}
          <SubmissionStatusCard
            assignment={assignment}
            activeSubmission={activeSubmission}
            onViewHistoryModal={() => handleOpenHistoryModal()}
          />

          {/* 3. Grading Rubric Card */}
          <GradingRubric rubric={assignment.rubric} feedback={assignment.feedback} />

          {/* 4. Subject Faculty Card */}
          <FacultyCard
            faculty={assignment.faculty}
            onAskFaculty={() => setIsAskModalOpen(true)}
          />

          {/* 5. Quick Actions Card */}
          <AssignmentQuickActions
            onDownloadBrief={handleDownloadBrief}
            onDownloadResources={handleDownloadAllResources}
            onAskFaculty={() => setIsAskModalOpen(true)}
          />
        </div>
      </div>

      {/* Floating Feedback Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#06241F] text-white dark:bg-[#20D39B] dark:text-[#06241F] text-xs font-semibold shadow-xl border border-white/10 dark:border-black/10 animate-fade-in pointer-events-none">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-[#06241F] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile Sticky Bottom Action Bar */}
      <MobileSubmissionBar
        assignment={assignment}
        activeSubmission={activeSubmission}
        onActionClick={handleScrollToSubmission}
        onOpenHistoryModal={() => handleOpenHistoryModal()}
      />

      {/* Pre-Submission Confirmation Modal */}
      <SubmitConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        submissionPayload={pendingPayload}
        assignmentTitle={assignment.title}
        attemptNumber={(activeSubmission ? activeSubmission.attempt : 0) + 1}
        maxAttempts={assignment.maxAttempts || 3}
        onConfirm={handleConfirmSubmit}
      />

      {/* Ask Faculty Modal */}
      <AskFacultyModal
        isOpen={isAskModalOpen}
        onClose={() => setIsAskModalOpen(false)}
        facultyName={assignment.faculty?.name}
        subject={assignment.subject}
        onSubmitQuestion={handleAskQuestionSubmit}
      />

      {/* Report Problem Modal */}
      <ReportProblemModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        assignmentTitle={assignment.title}
        onSubmitReport={handleReportProblemSubmit}
      />

      {/* Submission History & Feedback Modal (MD-05) */}
      <SubmissionHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        assignment={assignment}
        activeSubmission={activeSubmission}
        submissionHistory={submissionHistory}
        feedback={assignment.feedback}
        initialAttemptNumber={historyModalInitialAttempt}
        onReopenWorkspace={handleResetForTesting}
        onDownloadAttachment={handleDownloadResource}
      />

      {/* Canonical Document Viewer Modal (MD-08) */}
      <DocumentViewerModal
        isOpen={Boolean(activeDocument)}
        onClose={() => setActiveDocument(null)}
        file={activeDocument}
        sourceContext={assignment.title}
        onDownload={() => {
          if (activeDocument?.name) {
            handleDownloadResource(activeDocument.name);
          }
        }}
      />
    </div>
  );
}
