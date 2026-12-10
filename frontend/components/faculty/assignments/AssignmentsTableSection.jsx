"use client";

import React, { useState } from "react";
import { Search, ChevronDown, FileText, MoreHorizontal, ChevronLeft, ChevronRight } from "lucide-react";

const ITEMS_PER_PAGE = 6;

export default function AssignmentsTableSection({
  assignments = [],
  activeTab: controlledTab,
  onTabChange,
  onSelectAssignment,
}) {
  const [internalTab, setInternalTab] = useState("all");
  const activeTab = controlledTab !== undefined ? controlledTab : internalTab;
  const setActiveTab = (tab) => {
    setInternalTab(tab);
    setCurrentPage(1);
    if (onTabChange) onTabChange(tab);
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const pendingCount = assignments.filter((a) => a.status === "Pending").length;
  const submittedCount = assignments.filter((a) => a.status === "Active" || a.submitted > 0).length;
  const overdueCount = assignments.filter((a) => a.isDueToday).length;

  // Filter logic
  const filtered = assignments.filter((item) => {
    const matchesTab =
      activeTab === "all" ||
      (activeTab === "pending" && item.status === "Pending") ||
      (activeTab === "submitted" && (item.status === "Active" || item.submitted > 0)) ||
      (activeTab === "overdue" && item.isDueToday);

    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.course.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClass =
      selectedClass === "all" || item.course.toLowerCase().includes(selectedClass.toLowerCase());

    return matchesTab && matchesSearch && matchesClass;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  return (
    <div id="assignments-table-section" className="rounded-2xl bg-white dark:bg-[#06241F] border border-[#D8E8E2] dark:border-[#10372F] p-4 sm:p-5 md:p-6 shadow-xs overflow-hidden">
      {/* Tabs and Toolbar Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#F0F5F2] dark:border-[#0E352E]">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-semibold overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`pb-2.5 transition-colors relative cursor-pointer whitespace-nowrap ${
              activeTab === "all"
                ? "text-[#159B72] dark:text-[#20D39B] font-bold"
                : "text-[#658278] dark:text-[#789991] hover:text-[#0B3024] dark:hover:text-[#F1FAF6]"
            }`}
          >
            <span>All Assignments</span>
            {activeTab === "all" && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#159B72] dark:bg-[#20D39B] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`pb-2.5 transition-colors relative cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "pending"
                ? "text-[#159B72] dark:text-[#20D39B] font-bold"
                : "text-[#658278] dark:text-[#789991] hover:text-[#0B3024] dark:hover:text-[#F1FAF6]"
            }`}
          >
            <span>Pending</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#FFF4E5] dark:bg-[#3D2509] text-[#EA580C] dark:text-[#FB923C]">
              {pendingCount}
            </span>
            {activeTab === "pending" && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#159B72] dark:bg-[#20D39B] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("submitted")}
            className={`pb-2.5 transition-colors relative cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "submitted"
                ? "text-[#159B72] dark:text-[#20D39B] font-bold"
                : "text-[#658278] dark:text-[#789991] hover:text-[#0B3024] dark:hover:text-[#F1FAF6]"
            }`}
          >
            <span>Submitted</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#E6F7F0] dark:bg-[#073629] text-[#159B72] dark:text-[#20D39B]">
              {submittedCount}
            </span>
            {activeTab === "submitted" && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#159B72] dark:bg-[#20D39B] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("overdue")}
            className={`pb-2.5 transition-colors relative cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "overdue"
                ? "text-[#159B72] dark:text-[#20D39B] font-bold"
                : "text-[#658278] dark:text-[#789991] hover:text-[#0B3024] dark:hover:text-[#F1FAF6]"
            }`}
          >
            <span>Overdue</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#FEE2E2] dark:bg-[#450A0A] text-[#DC2626] dark:text-[#F87171]">
              {overdueCount}
            </span>
            {activeTab === "overdue" && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#159B72] dark:bg-[#20D39B] rounded-full" />
            )}
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-2.5 self-stretch sm:self-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#658278] dark:text-[#789991]" />
            <input
              type="text"
              placeholder="Search assignments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-8.5 pl-8 pr-3 text-xs rounded-xl bg-[#F7FBF9] dark:bg-[#082A24] border border-[#D8E8E2] dark:border-[#10372F] text-[#0B3024] dark:text-[#F1FAF6] placeholder:text-[#658278] dark:placeholder:text-[#789991] focus:outline-hidden focus:border-[#159B72]"
            />
          </div>

          {/* Class Filter Dropdown */}
          <div className="relative">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="h-8.5 pl-3 pr-7 text-xs font-semibold rounded-xl bg-[#F7FBF9] dark:bg-[#082A24] border border-[#D8E8E2] dark:border-[#10372F] text-[#0B3024] dark:text-[#F1FAF6] focus:outline-hidden focus:border-[#159B72] cursor-pointer appearance-none"
            >
              <option value="all">All Classes</option>
              <option value="dsa">DSA (CSE-301)</option>
              <option value="web dev">Web Dev (CSE-302)</option>
              <option value="dbms">DBMS (CSE-303)</option>
              <option value="cn">CN (CSE-304)</option>
              <option value="os">OS (CSE-305)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#658278] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#F0F5F2] dark:border-[#0E352E] text-[11px] font-bold text-[#658278] dark:text-[#789991] uppercase tracking-wider">
              <th className="py-3 px-3 w-8">#</th>
              <th className="py-3 px-3 min-w-[220px]">Title</th>
              <th className="py-3 px-3 min-w-[120px]">Class</th>
              <th className="py-3 px-3 min-w-[130px]">Due Date</th>
              <th className="py-3 px-3 min-w-[110px]">Submissions</th>
              <th className="py-3 px-3 min-w-[90px]">Status</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F5F2] dark:divide-[#0E352E] text-xs font-medium">
            {paginated.map((item) => {
              const submissionPct = item.total > 0 ? (item.submitted / item.total) * 100 : 0;

              return (
                <tr
                  key={item.id}
                  onClick={() => onSelectAssignment && onSelectAssignment(item)}
                  className="hover:bg-[#F7FBF9] dark:hover:bg-[#082A24]/60 transition-colors cursor-pointer group"
                >
                  {/* # */}
                  <td className="py-3.5 px-3 font-semibold text-[#658278] dark:text-[#789991]">
                    {item.id}
                  </td>

                  {/* Title & Icon & Subtitle */}
                  <td className="py-3.5 px-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-6 h-6 rounded-md bg-[#F0FAF5] dark:bg-[#082A24] flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className={`w-3.5 h-3.5 ${item.iconColor}`} />
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-[#0B3024] dark:text-[#F1FAF6] group-hover:text-[#159B72] dark:group-hover:text-[#20D39B] transition-colors block truncate">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-[#658278] dark:text-[#789991] block truncate mt-0.5">
                          {item.description}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Class Badge */}
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${item.courseColor}`}
                    >
                      {item.course}
                    </span>
                  </td>

                  {/* Due Date */}
                  <td className="py-3.5 px-3">
                    <span className="text-[#0B3024] dark:text-[#F1FAF6] font-semibold block">
                      {item.dueDate}
                    </span>
                    <span
                      className={`text-[10.5px] block ${
                        item.isDueToday
                          ? "text-[#DC2626] dark:text-[#F87171] font-bold"
                          : "text-[#658278] dark:text-[#789991]"
                      }`}
                    >
                      {item.dueMeta}
                    </span>
                  </td>

                  {/* Submissions */}
                  <td className="py-3.5 px-3">
                    <div className="space-y-1">
                      <span className="font-bold text-[#0B3024] dark:text-[#F1FAF6] block">
                        {item.submitted} / {item.total}
                      </span>
                      <div className="w-20 h-1.5 rounded-full bg-[#E2EFE9] dark:bg-[#0C382D] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#159B72]"
                          style={{ width: `${submissionPct}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${item.statusColor}`}
                    >
                      {item.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectAssignment && onSelectAssignment(item);
                      }}
                      className="p-1 rounded-lg text-[#658278] hover:text-[#0B3024] dark:hover:text-[#F1FAF6] hover:bg-[#F0F5F2] dark:hover:bg-[#0C382D] transition-colors"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="pt-4 mt-2 border-t border-[#F0F5F2] dark:border-[#0E352E] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#658278] dark:text-[#789991]">
        <span>
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1}-
          {Math.min(safePage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} assignments
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="w-7 h-7 rounded-lg border border-[#D8E8E2] dark:border-[#10372F] flex items-center justify-center hover:bg-[#F7FBF9] dark:hover:bg-[#082A24] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => setCurrentPage(pageNum)}
              className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center cursor-pointer ${
                safePage === pageNum
                  ? "bg-[#159B72] text-white"
                  : "border border-[#D8E8E2] dark:border-[#10372F] hover:bg-[#F7FBF9] dark:hover:bg-[#082A24]"
              }`}
            >
              {pageNum}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="w-7 h-7 rounded-lg border border-[#D8E8E2] dark:border-[#10372F] flex items-center justify-center hover:bg-[#F7FBF9] dark:hover:bg-[#082A24] disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
