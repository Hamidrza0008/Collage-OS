"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, Bell, Sun, Moon, ChevronDown, Menu, X, CheckCircle2 } from "lucide-react";
import { useTheme } from "../providers/ThemeProvider";
import { useAuth } from "../providers/AuthProvider";
import FontSwitcherDropdown from "./FontSwitcherDropdown";
import NavbarSearchModal from "./NavbarSearchModal";
import NotificationPanel from "./NotificationPanel";
import UserProfileDropdown from "./UserProfileDropdown";
import { STUDENT_USER } from "./navConfig";
import {
  getStoredNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  formatNotificationTime,
} from "@/components/notifications/notificationData";
import { loadProfileEditState } from "@/components/profile/edit/editProfileData";

export default function Navbar({ onMenuToggle, user = STUDENT_USER }) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { user: authUser } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [rawNotifications, setRawNotifications] = useState([]);
  const [profileState, setProfileState] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Sync profile edits with shared canonical store & listen for real-time changes
  useEffect(() => {
    const syncProfile = () => {
      try {
        const stored = loadProfileEditState();
        if (stored) {
          setProfileState(stored);
        }
      } catch (err) {
        console.warn("Failed to sync navbar profile:", err);
      }
    };

    syncProfile();
    window.addEventListener("college_os_profile_updated", syncProfile);
    window.addEventListener("storage", syncProfile);

    return () => {
      window.removeEventListener("college_os_profile_updated", syncProfile);
      window.removeEventListener("storage", syncProfile);
    };
  }, []);

  // Sync notifications with shared canonical store & listen for real-time changes
  useEffect(() => {
    const syncNotifications = () => {
      try {
        const stored = getStoredNotifications();
        setRawNotifications(stored);
      } catch (err) {
        console.error("Failed to sync navbar notifications:", err);
      }
    };

    syncNotifications();
    window.addEventListener("college_os_notifications_updated", syncNotifications);
    window.addEventListener("storage", syncNotifications);

    return () => {
      window.removeEventListener("college_os_notifications_updated", syncNotifications);
      window.removeEventListener("storage", syncNotifications);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Scroll elevation listener
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Global ⌘K / Ctrl+K keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const target = e.target;
        const isInput =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable);

        // Do not trigger while actively typing inside form fields outside the command palette
        if (isInput && !target.closest("[data-command-palette]")) {
          return;
        }

        e.preventDefault();
        setIsNotificationsOpen(false);
        setIsProfileDropdownOpen(false);
        setIsSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const notifications = rawNotifications.map((n) => ({
    id: n.id,
    type: n.type,
    priority: n.priority,
    title: n.title,
    message: n.message,
    source: n.source,
    createdAt: n.createdAt,
    timestamp: formatNotificationTime(n.createdAt),
    read: n.read,
    unread: !n.read,
    route: n.route,
    actionRequired: n.actionRequired,
    actionLabel: n.actionLabel,
  }));

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkNotificationAsRead = (id) => {
    markNotificationAsRead(id);
    showToast("Notification marked as read.");
  };

  const handleMarkAllRead = () => {
    markAllNotificationsAsRead();
    showToast("All notifications marked as read.");
  };

  const isFaculty = user?.role === "faculty" || (authUser?.role && authUser.role !== "student");

  const mapRouteForRole = (route) => {
    if (!isFaculty) return route || "/student/notifications";
    if (!route) return "/faculty/notices";
    if (route.startsWith("/faculty")) return route;
    if (route.includes("notice")) return "/faculty/notices";
    if (route.includes("assignment")) return "/faculty/assignments";
    if (route.includes("event")) return "/faculty/events";
    if (route.includes("academic") || route.includes("attendance")) return "/faculty/attendance";
    if (route.includes("grade") || route.includes("marks")) return "/faculty/marks";
    return "/faculty/notices";
  };

  const handleViewAllNotifications = () => {
    setIsNotificationsOpen(false);
    router.push(isFaculty ? "/faculty/notices" : "/student/notifications");
  };

  const handleNotificationClick = (item) => {
    setIsNotificationsOpen(false);
    if (item.unread) {
      markNotificationAsRead(item.id);
    }
    router.push(mapRouteForRole(item.route));
  };

  const currentUser = {
    ...user,
    name: isFaculty
      ? (authUser?.name || user?.name || "Dr. Arjun Mehta")
      : (authUser?.name || profileState?.name || user?.name || "Hamid Rza"),
    subtitle: isFaculty
      ? (authUser?.designation || user?.subtitle || "Faculty • Computer Science")
      : (profileState?.headline || user?.subtitle || "B.Tech • 7th Sem"),
    headline: isFaculty
      ? (authUser?.designation || user?.subtitle || "Faculty • Computer Science")
      : (profileState?.headline || "Full Stack Engineer & Open Source Builder"),
    username: isFaculty
      ? `@${(authUser?.name || "arjunmehta").toLowerCase().replace(/[^a-z0-9]/g, "")}`
      : (profileState?.username || "@hamidrza"),
    avatar: isFaculty
      ? (authUser?.avatar || user?.avatar || "/assets/profile/dr-arjun-mehta.jpg")
      : (profileState?.avatar || authUser?.avatar || user?.avatar || "/assets/profile/avatar.jpg"),
    id: isFaculty ? (authUser?.id || "fac_arjun_mehta") : (profileState?.id || "student-1"),
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full h-[68px] px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-4 backdrop-blur-md transition-all duration-200 ${
          isScrolled
            ? "bg-[#F7FBF9]/95 dark:bg-[#061F1B]/95 border-b border-[#D8E8E2] dark:border-[#16463D] shadow-[0_2px_12px_rgba(11,48,36,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
            : "bg-[#F7FBF9]/85 dark:bg-[#061F1B]/85 border-b border-[#D8E8E2]/60 dark:border-[#16463D]/60 shadow-none"
        }`}
      >
        {/* Left Area: Mobile Menu Toggle + Logo (Mobile only) + Search Bar */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-[660px]">
          {/* Mobile Hamburger Menu */}
          <button
            type="button"
            onClick={onMenuToggle}
            className="lg:hidden p-2 rounded-xl text-[#36594C] dark:text-[#B5CCC5] hover:bg-[#DDF3EB] dark:hover:bg-[#082A24] transition-colors shrink-0"
            aria-label="Open sidebar menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Mobile-only College OS Brand Tag */}
          <div className="flex sm:hidden items-center gap-1.5 shrink-0">
            <Image
              src={isDark ? "/assets/layout/logo-dark.svg" : "/assets/layout/logo-light.svg"}
              alt="Logo"
              width={22}
              height={22}
              className="object-contain"
            />
            <span className="text-[13px] font-bold text-[#0B3024] dark:text-[#F1FAF6] tracking-tight truncate">
              College OS
            </span>
          </div>

          {/* Mobile Search Toggle Icon */}
          <button
            type="button"
            onClick={() => {
              setIsNotificationsOpen(false);
              setIsProfileDropdownOpen(false);
              setIsSearchModalOpen(true);
            }}
            className="sm:hidden p-2 rounded-xl text-[#36594C] dark:text-[#B5CCC5] hover:bg-[#DDF3EB] dark:hover:bg-[#082A24] transition-colors ml-auto cursor-pointer"
            aria-label="Open search"
          >
            <Search className="w-4 h-4 text-[#658278] dark:text-[#789991]" strokeWidth={2} />
          </button>

          {/* Desktop / Tablet Search Input Button Container */}
          <div
            onClick={() => {
              setIsNotificationsOpen(false);
              setIsProfileDropdownOpen(false);
              setIsSearchModalOpen(true);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsNotificationsOpen(false);
                setIsProfileDropdownOpen(false);
                setIsSearchModalOpen(true);
              }
            }}
            aria-label="Open command palette (Ctrl+K or Cmd+K)"
            className="hidden sm:flex relative flex-1 w-full items-center h-10 pl-10 pr-3 rounded-xl bg-[#FFFFFF] dark:bg-[#0A2A24] border border-[#D8E8E2] dark:border-[#16463D] text-[13px] text-[#658278] dark:text-[#789991] shadow-[0_1px_2px_rgba(11,48,36,0.03)] dark:shadow-none hover:border-[#159B72]/60 dark:hover:border-[#20D39B]/60 transition-all cursor-pointer select-none"
          >
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="w-4 h-4 text-[#658278] dark:text-[#789991]" strokeWidth={2} />
            </div>
            <span className="truncate">
              {isFaculty ? "Search students, classes, assignments, notices..." : "Type a command or search College OS..."}
            </span>
            {/* Keyboard shortcut indicator */}
            <div className="ml-auto flex items-center pointer-events-none gap-1">
              <kbd className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-[#658278] dark:text-[#789991] bg-[#F1F8F5] dark:bg-[#06241F] border border-[#D8E8E2] dark:border-[#16463D] rounded-md">
                ⌘ K
              </kbd>
            </div>
          </div>
        </div>

        {/* Right Area: Notification, Theme Toggle, Divider, User Profile */}
        <div className="relative flex items-center gap-2 md:gap-3 shrink-0">
          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen((prev) => !prev);
                setIsProfileDropdownOpen(false);
                setIsSearchModalOpen(false);
              }}
              aria-expanded={isNotificationsOpen}
              aria-haspopup="dialog"
              aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
              className="relative p-2 rounded-xl text-[#36594C] dark:text-[#B5CCC5] hover:bg-[#DDF3EB]/60 dark:hover:bg-[#075A43]/50 hover:text-[#0B3024] dark:hover:text-[#F1FAF6] transition-colors cursor-pointer"
            >
              <Bell className="w-[19px] h-[19px]" strokeWidth={1.9} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex items-center justify-center min-w-[15px] h-[15px] px-1 rounded-full bg-[#E5484D] text-white text-[9px] font-bold leading-none shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Popover Panel */}
            <NotificationPanel
              isOpen={isNotificationsOpen}
              onClose={() => setIsNotificationsOpen(false)}
              notifications={notifications}
              onMarkAsRead={handleMarkNotificationAsRead}
              onMarkAllAsRead={handleMarkAllRead}
              onViewAllNotifications={handleViewAllNotifications}
              onNotificationClick={handleNotificationClick}
            />
          </div>

          {/* Real Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-[#36594C] dark:text-[#20D39B] hover:bg-[#DDF3EB]/60 dark:hover:bg-[#075A43]/50 hover:text-[#0B3024] dark:hover:text-[#F1FAF6] transition-all active:scale-95 cursor-pointer"
            title={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
            aria-label="Toggle theme"
          >
            {isDark ? (
              <Sun className="w-[19px] h-[19px] text-[#20D39B]" strokeWidth={2} />
            ) : (
              <Moon className="w-[19px] h-[19px] text-[#36594C]" strokeWidth={1.9} />
            )}
          </button>

          {/* Global Live Font Switcher Dropdown (Desktop & Tablet) */}
          <div className="hidden sm:block">
            <FontSwitcherDropdown variant="navbar" />
          </div>

          {/* Divider */}
          <div className="h-6 w-[1px] bg-[#D8E8E2] dark:bg-[#16463D] mx-1 hidden sm:block" />

          {/* User Profile Card */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsProfileDropdownOpen((prev) => !prev);
                setIsNotificationsOpen(false);
                setIsSearchModalOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setIsProfileDropdownOpen((prev) => !prev);
                  setIsNotificationsOpen(false);
                  setIsSearchModalOpen(false);
                }
              }}
              aria-haspopup="menu"
              aria-expanded={isProfileDropdownOpen}
              aria-label={`User account menu for ${currentUser.name}`}
              className="flex items-center gap-2.5 pl-1 py-1 rounded-xl hover:bg-[#F1F8F5] dark:hover:bg-[#082A24] cursor-pointer transition-colors group select-none text-left"
            >
              <div className="relative w-9 h-9 rounded-full overflow-hidden border border-[#D8E8E2] dark:border-[#16463D] shrink-0">
                <Image
                  src={currentUser.avatar || "/assets/profile/avatar.jpg"}
                  alt={currentUser.name || "User Avatar"}
                  width={36}
                  height={36}
                  className="object-cover"
                  priority
                />
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-[13px] font-semibold text-[#0B3024] dark:text-[#F1FAF6] leading-tight group-hover:text-[#159B72] dark:group-hover:text-[#20D39B] transition-colors">
                  {currentUser.name}
                </span>
                <span className="text-[11px] text-[#658278] dark:text-[#789991] leading-tight mt-0.5 truncate max-w-[140px]">
                  {currentUser.subtitle}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#658278] dark:text-[#789991] group-hover:text-[#0B3024] dark:group-hover:text-[#F1FAF6] transition-transform duration-200 shrink-0 ${
                  isProfileDropdownOpen ? "rotate-180" : ""
                }`}
                strokeWidth={2}
              />
            </button>

            {/* User Profile Popover Dropdown */}
            <UserProfileDropdown
              isOpen={isProfileDropdownOpen}
              onClose={() => setIsProfileDropdownOpen(false)}
              user={currentUser}
              onToast={showToast}
            />
          </div>
        </div>
      </header>

      {/* Global Command Palette / Search Modal */}
      <NavbarSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#063327] text-white border border-emerald-500/40 shadow-xl animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}
    </>
  );
}
