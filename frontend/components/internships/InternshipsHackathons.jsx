"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import OpportunitiesHero from "./OpportunitiesHero";
import OpportunityTabsAndSearch from "./OpportunityTabsAndSearch";
import OpportunityFilterDrawer from "./OpportunityFilterDrawer";
import InternshipsSection from "./InternshipsSection";
import HackathonsSection from "./HackathonsSection";
import QuickActionsCard from "./QuickActionsCard";
import FeaturedOpportunitiesCard from "./FeaturedOpportunitiesCard";
import TopSkillsInDemandCard from "./TopSkillsInDemandCard";
import CareerCtaCard from "./CareerCtaCard";
import SubmitOpportunityCta from "./SubmitOpportunityCta";
import OpportunityDetailsModal from "./OpportunityDetailsModal";
import ApplyRegisterModal from "./ApplyRegisterModal";
import SubmitOpportunityModal from "./SubmitOpportunityModal";
import QuickActionModals from "./QuickActionModals";
import InternshipsSkeleton from "./InternshipsSkeleton";
import {
  INITIAL_INTERNSHIPS,
  INITIAL_HACKATHONS,
} from "./internshipsData";
import {
  getSavedItems,
  toggleSavedItem,
  subscribeToSavedChanges,
} from "@/components/saved/savedItemsStore";
import {
  loadApplicationsState,
  saveApplicationsState,
} from "./applications/applicationsData";
import { CheckCircle2 } from "lucide-react";

const INTERNSHIPS_STATE_KEY = "college_os_student_internships_v1";

function loadStudentInternshipsState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(INTERNSHIPS_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStudentInternshipsState(stateObj) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INTERNSHIPS_STATE_KEY, JSON.stringify(stateObj));
  } catch {
    // Ignore storage quota errors
  }
}

// Pure filter function outside component
function filterOpportunities(list, { activeTab, searchQuery, selectedSkill, advancedFilters }) {
  return list.filter((item) => {
    // 1. Open to All tab filter
    if (activeTab === "open-to-all" && !item.openToAll) {
      return false;
    }

    // 2. Search query (title, company, description, skills, location)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchComp = item.company.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchSkills = item.skills?.some((s) => s.toLowerCase().includes(q));
      const matchLoc = item.location?.toLowerCase().includes(q);
      const matchBadge = item.badge?.toLowerCase().includes(q);

      if (!matchTitle && !matchComp && !matchDesc && !matchSkills && !matchLoc && !matchBadge) {
        return false;
      }
    }

    // 3. Top skill in demand filter
    if (selectedSkill) {
      const hasSkill = item.skills?.some(
        (s) => s.toLowerCase() === selectedSkill.toLowerCase()
      );
      if (!hasSkill) return false;
    }

    // 4. Advanced Filters: Work Mode
    if (
      advancedFilters.workMode !== "All" &&
      item.workMode &&
      !item.workMode.toLowerCase().includes(advancedFilters.workMode.toLowerCase())
    ) {
      return false;
    }

    // 5. Advanced Filters: Location
    if (
      advancedFilters.location !== "All" &&
      item.location &&
      !item.location.toLowerCase().includes(advancedFilters.location.toLowerCase())
    ) {
      return false;
    }

    // 6. Advanced Filters: Duration
    if (
      advancedFilters.duration !== "All" &&
      item.durationCategory &&
      item.durationCategory !== advancedFilters.duration
    ) {
      return false;
    }

    // 7. Advanced Filters: Eligibility
    if (
      advancedFilters.eligibility !== "All" &&
      advancedFilters.eligibility !== "Open to All" &&
      item.eligibility &&
      !item.eligibility.toLowerCase().includes(advancedFilters.eligibility.toLowerCase())
    ) {
      return false;
    }

    // 8. Advanced Filters: Skills Multi-select
    if (advancedFilters.skills && advancedFilters.skills.length > 0) {
      const matchesAnySkill = advancedFilters.skills.some((sk) =>
        item.skills?.some((s) => s.toLowerCase().includes(sk.toLowerCase()))
      );
      if (!matchesAnySkill) return false;
    }

    return true;
  });
}

export default function InternshipsHackathons({ isLoading = false }) {
  const router = useRouter();
  // Master Datasets State
  const [internships, setInternships] = useState(INITIAL_INTERNSHIPS);
  const [hackathons, setHackathons] = useState(INITIAL_HACKATHONS);
  const [customInternships, setCustomInternships] = useState([]);
  const [customHackathons, setCustomHackathons] = useState([]);

  // Interaction Sets
  const [savedIds, setSavedIds] = useState(
    new Set([
      ...INITIAL_INTERNSHIPS.filter((i) => i.saved).map((i) => i.id),
      ...INITIAL_HACKATHONS.filter((h) => h.saved).map((h) => h.id),
    ])
  );
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [registeredIds, setRegisteredIds] = useState(new Set());

  useEffect(() => {
    const syncState = () => {
      const stored = loadStudentInternshipsState();
      if (stored) {
        if (Array.isArray(stored.customInternships)) {
          setCustomInternships(stored.customInternships);
          setInternships([...stored.customInternships, ...INITIAL_INTERNSHIPS]);
        }
        if (Array.isArray(stored.customHackathons)) {
          setCustomHackathons(stored.customHackathons);
          setHackathons([...stored.customHackathons, ...INITIAL_HACKATHONS]);
        }
        if (Array.isArray(stored.appliedIds)) {
          setAppliedIds(new Set(stored.appliedIds));
        }
        if (Array.isArray(stored.registeredIds)) {
          setRegisteredIds(new Set(stored.registeredIds));
        }
      }

      const savedOpps = getSavedItems()
        .filter((s) => s.entityType === "opportunity")
        .map((s) => s.entityId);
      const apps = loadApplicationsState();
      const trackedIds = new Set(apps.map((a) => a.opportunityId));

      setSavedIds((prev) => new Set([...prev, ...savedOpps]));
      setAppliedIds((prev) => new Set([...prev, ...trackedIds]));
    };

    const timer = setTimeout(syncState, 0);
    const unsubscribe = subscribeToSavedChanges(() => {
      const savedOpps = getSavedItems()
        .filter((s) => s.entityType === "opportunity")
        .map((s) => s.entityId);
      setSavedIds(new Set(savedOpps));
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  // Filter States
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'internships' | 'hackathons' | 'open-to-all'
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    workMode: "All",
    location: "All",
    duration: "All",
    eligibility: "All",
    skills: [],
  });

  // Independent Pagination States (Max 4 items per page per section)
  const [internshipsPage, setInternshipsPage] = useState(1);
  const [hackathonsPage, setHackathonsPage] = useState(1);

  // Modals States
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [opportunityToApply, setOpportunityToApply] = useState(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [activeQuickModal, setActiveQuickModal] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Active filter count for badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (advancedFilters.workMode !== "All") count++;
    if (advancedFilters.location !== "All") count++;
    if (advancedFilters.duration !== "All") count++;
    if (advancedFilters.eligibility !== "All") count++;
    if (advancedFilters.skills?.length > 0) count += advancedFilters.skills.length;
    if (selectedSkill) count++;
    return count;
  }, [advancedFilters, selectedSkill]);

  // Filtered Datasets using pure filter function
  const filteredInternships = useMemo(
    () =>
      filterOpportunities(internships, {
        activeTab,
        searchQuery,
        selectedSkill,
        advancedFilters,
      }),
    [internships, activeTab, searchQuery, selectedSkill, advancedFilters]
  );

  const filteredHackathons = useMemo(
    () =>
      filterOpportunities(hackathons, {
        activeTab,
        searchQuery,
        selectedSkill,
        advancedFilters,
      }),
    [hackathons, activeTab, searchQuery, selectedSkill, advancedFilters]
  );

  // Applied opportunities array for "My Applications"
  const appliedOpportunities = useMemo(() => {
    const list = [];
    internships.forEach((i) => {
      if (appliedIds.has(i.id)) list.push(i);
    });
    hackathons.forEach((h) => {
      if (registeredIds.has(h.id)) list.push(h);
    });
    return list;
  }, [internships, hackathons, appliedIds, registeredIds]);

  // =========================================================================
  // Handlers with automatic reset to Page 1 (Rules 20 & 21)
  // =========================================================================
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setInternshipsPage(1);
    setHackathonsPage(1);
  };

  const handleSearchChange = (query) => {
    setSearchQuery(query);
    setInternshipsPage(1);
    setHackathonsPage(1);
  };

  const handleSkillSelect = (skill) => {
    setSelectedSkill(skill);
    setInternshipsPage(1);
    setHackathonsPage(1);
    if (skill) {
      showToast(`Filtered opportunities for skill: ${skill}`);
    } else {
      showToast("Cleared skill filter");
    }
  };

  const handleApplyAdvancedFilters = (newFilters) => {
    setAdvancedFilters(newFilters);
    setInternshipsPage(1);
    setHackathonsPage(1);
    showToast("Filters applied successfully");
  };

  const handleClearFilters = () => {
    setActiveTab("all");
    setSearchQuery("");
    setSelectedSkill("");
    setAdvancedFilters({
      workMode: "All",
      location: "All",
      duration: "All",
      eligibility: "All",
      skills: [],
    });
    setInternshipsPage(1);
    setHackathonsPage(1);
    showToast("Reset all filters");
  };

  // Interactions: Bookmark toggle
  const handleToggleBookmark = (id) => {
    const res = toggleSavedItem("opportunity", id);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (res.isSaved) {
        next.add(id);
        showToast("Opportunity bookmarked successfully!");
      } else {
        next.delete(id);
        showToast("Removed opportunity from saved bookmarks");
      }
      return next;
    });
  };

  // Interactions: Apply / Register trigger
  const handleOpenApplyOrRegister = (opportunity) => {
    setOpportunityToApply(opportunity);
  };

  const handleApplySuccess = (opportunityId, actionType) => {
    const target =
      internships.find((i) => i.id === opportunityId) ||
      hackathons.find((h) => h.id === opportunityId);

    const todayStr = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    if (target) {
      const existingApps = loadApplicationsState();
      const alreadyTracked = existingApps.some(
        (a) => a.opportunityId === opportunityId || a.id === `app-${opportunityId}`
      );
      if (!alreadyTracked) {
        const isHack = target.type === "hackathon" || actionType === "registered";
        const newApp = {
          id: `app-${opportunityId}-${Date.now()}`,
          applicationId: `APP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          opportunityId,
          opportunityTitle: target.title,
          type: isHack ? "Hackathon" : "Internship",
          company: target.company || "Campus Partner",
          logoType: target.logoType || "custom",
          location: target.location || "Remote / Campus",
          workMode: target.mode || "Hybrid",
          stipend: target.stipend || target.prize || "Certificate & Stipend",
          appliedAt: todayStr,
          updatedAt: todayStr,
          deadline: target.deadline || "30 Oct 2025",
          status: "Submitted",
          currentStage: isHack ? "Registered" : "Application Submitted",
          nextAction: isHack ? "Await team verification & problem statement" : "Recruiter resume screening",
          nextActionDue: "7 days",
          withdrawable: true,
          resume: "College_OS_Resume.pdf",
          coverNote: "Submitted via College OS Student Opportunities Portal.",
          timeline: [
            {
              date: todayStr,
              title: isHack ? "Registration Confirmed" : "Application Submitted",
              description: `Successfully submitted for ${target.title}.`,
            },
          ],
        };
        saveApplicationsState([newApp, ...existingApps]);
      }
    }

    if (actionType === "registered") {
      const nextReg = new Set([...registeredIds, opportunityId]);
      setRegisteredIds(nextReg);
      saveStudentInternshipsState({
        customInternships,
        customHackathons,
        appliedIds: [...appliedIds],
        registeredIds: [...nextReg],
      });
      showToast("Registration Confirmed! Added to My Applications.");
    } else {
      const nextApp = new Set([...appliedIds, opportunityId]);
      setAppliedIds(nextApp);
      saveStudentInternshipsState({
        customInternships,
        customHackathons,
        appliedIds: [...nextApp],
        registeredIds: [...registeredIds],
      });
      showToast("Application Submitted successfully! Track in My Applications.");
    }
  };

  // Quick Actions Handler
  const handleQuickAction = (actionId) => {
    switch (actionId) {
      case "apply-internship":
        handleTabChange("internships");
        const elInt = document.getElementById("internships-section");
        if (elInt) elInt.scrollIntoView({ behavior: "smooth", block: "start" });
        break;

      case "register-hackathon":
        handleTabChange("hackathons");
        const elHack = document.getElementById("hackathons-section");
        if (elHack) elHack.scrollIntoView({ behavior: "smooth", block: "start" });
        break;

      case "my-applications":
        router.push("/student/internships/applications");
        break;

      case "saved-opportunities":
        if (savedIds.size === 0) {
          showToast("No saved opportunities yet. Click the bookmark icon on any card!");
        } else {
          showToast(`Showing ${savedIds.size} bookmarked opportunities`);
        }
        break;

      case "resume-builder":
        router.push("/student/internships/resume-builder");
        break;

      case "career-resources":
        setActiveQuickModal("career-resources");
        break;

      default:
        break;
    }
  };

  // Submit New Opportunity Callback
  const handleOpportunitySubmitted = (newOpp) => {
    if (newOpp.type === "hackathon") {
      const updatedCustom = [newOpp, ...customHackathons];
      setCustomHackathons(updatedCustom);
      setHackathons((prev) => [newOpp, ...prev]);
      setActiveTab("hackathons");
      setHackathonsPage(1);
      saveStudentInternshipsState({
        customInternships,
        customHackathons: updatedCustom,
        appliedIds: [...appliedIds],
        registeredIds: [...registeredIds],
      });
    } else {
      const updatedCustom = [newOpp, ...customInternships];
      setCustomInternships(updatedCustom);
      setInternships((prev) => [newOpp, ...prev]);
      setActiveTab("internships");
      setInternshipsPage(1);
      saveStudentInternshipsState({
        customInternships: updatedCustom,
        customHackathons,
        appliedIds: [...appliedIds],
        registeredIds: [...registeredIds],
      });
    }
    showToast(`Opportunity "${newOpp.title}" posted to student portal!`);
  };

  const handleSelectFeaturedOpportunity = (oppId) => {
    const found =
      internships.find((i) => i.id === oppId) ||
      hackathons.find((h) => h.id === oppId);
    if (found) {
      setSelectedOpportunity(found);
    }
  };

  if (isLoading) {
    return <InternshipsSkeleton />;
  }

  return (
    <div className="w-full min-h-screen pb-12 transition-colors">
      {/* ========================================================================= */}
      {/* Master 2-Column Desktop Grid: Main 2/3 + Right Sidebar 1/3                */}
      {/* Both columns start at the EXACT SAME TOP VERTICAL LEVEL                   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ========================================================================= */}
        {/* MAIN 2/3 COLUMN: Hero + Tabs/Search + Internships + Hackathons + CTA      */}
        {/* ========================================================================= */}
        <div className="lg:col-span-8 space-y-4">
          {/* 1. Hero Banner (Restricted strictly to 2/3 column) */}
          <OpportunitiesHero />

          {/* 2. Main Navigation Tabs + Search + Filter Button */}
          <OpportunityTabsAndSearch
            activeTab={activeTab}
            onTabChange={handleTabChange}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            onToggleFilters={() => setIsFilterDrawerOpen(true)}
            activeFilterCount={activeFilterCount}
          />

          {/* 3. Internships Section (Shown if tab is 'all', 'internships', or 'open-to-all') */}
          {(activeTab === "all" || activeTab === "internships" || activeTab === "open-to-all") && (
            <InternshipsSection
              internships={filteredInternships}
              currentPage={internshipsPage}
              onPageChange={(page) => {
                setInternshipsPage(page);
                const el = document.getElementById("internships-section");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              onViewDetails={(item) => setSelectedOpportunity(item)}
              onApply={handleOpenApplyOrRegister}
              onToggleBookmark={handleToggleBookmark}
              savedIds={savedIds}
              appliedIds={appliedIds}
              onViewAll={() => handleTabChange("internships")}
              onResetFilters={handleClearFilters}
            />
          )}

          {/* 4. Hackathons Section (Shown if tab is 'all', 'hackathons', or 'open-to-all') */}
          {(activeTab === "all" || activeTab === "hackathons" || activeTab === "open-to-all") && (
            <HackathonsSection
              hackathons={filteredHackathons}
              currentPage={hackathonsPage}
              onPageChange={(page) => {
                setHackathonsPage(page);
                const el = document.getElementById("hackathons-section");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              onViewDetails={(item) => setSelectedOpportunity(item)}
              onRegister={handleOpenApplyOrRegister}
              onToggleBookmark={handleToggleBookmark}
              savedIds={savedIds}
              registeredIds={registeredIds}
              onViewAll={() => handleTabChange("hackathons")}
              onResetFilters={handleClearFilters}
            />
          )}

          {/* 5. Submit Opportunity Banner CTA */}
          <SubmitOpportunityCta onOpenModal={() => setIsSubmitModalOpen(true)} />
        </div>

        {/* ========================================================================= */}
        {/* RIGHT 1/3 SIDEBAR: Starts at TOP level beside Hero                        */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. Quick Actions Card */}
          <QuickActionsCard
            onAction={handleQuickAction}
            onViewAll={() => handleClearFilters()}
          />

          {/* 2. Featured Opportunities Card */}
          <FeaturedOpportunitiesCard
            onSelectOpportunity={handleSelectFeaturedOpportunity}
            onViewAll={() => handleClearFilters()}
          />

          {/* 3. Top Skills in Demand Card */}
          <TopSkillsInDemandCard
            selectedSkill={selectedSkill}
            onSelectSkill={handleSkillSelect}
            onViewAll={() => setSelectedSkill("")}
          />

          {/* 4. Career CTA Card */}
          <CareerCtaCard
            onExplore={() => {
              handleClearFilters();
              const el = document.getElementById("internships-section");
              if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Interactive Modals & Toast Notification                                    */}
      {/* ========================================================================= */}
      {selectedOpportunity && (
        <OpportunityDetailsModal
          opportunity={selectedOpportunity}
          onClose={() => setSelectedOpportunity(null)}
          onApplyOrRegister={(opp) => {
            setSelectedOpportunity(null);
            handleOpenApplyOrRegister(opp);
          }}
          onToggleBookmark={handleToggleBookmark}
          isSaved={savedIds.has(selectedOpportunity.id)}
          isAppliedOrRegistered={
            appliedIds.has(selectedOpportunity.id) ||
            registeredIds.has(selectedOpportunity.id)
          }
        />
      )}

      {opportunityToApply && (
        <ApplyRegisterModal
          isOpen={!!opportunityToApply}
          onClose={() => setOpportunityToApply(null)}
          opportunity={opportunityToApply}
          onSubmitSuccess={handleApplySuccess}
        />
      )}

      <SubmitOpportunityModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onSubmit={handleOpportunitySubmitted}
      />

      <OpportunityFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        filters={advancedFilters}
        onApplyFilters={handleApplyAdvancedFilters}
        onClearFilters={handleClearFilters}
      />

      <QuickActionModals
        activeModal={activeQuickModal}
        onClose={() => setActiveQuickModal(null)}
        appliedOpportunities={appliedOpportunities}
        onSelectOpportunity={handleSelectFeaturedOpportunity}
      />

      {/* Floating Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B3024] dark:bg-[#10B981] text-white dark:text-[#021512] px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-[#021512] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
