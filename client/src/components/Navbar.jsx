
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaBell, FaCheck, FaPlus, FaUser, FaUsers } from "react-icons/fa6";

const API_URL = "http://localhost:8000/api/v1/events";
const NOTIFICATION_API =
  "http://localhost:8000/api/v1/notifications";

const Navbar = () => {
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [teacherEvent, setTeacherEvent] = useState(null);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const navigate = useNavigate();

  // =========================================
  // GET LOGGED-IN USER
  // =========================================

  const getUser = () => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Error reading user:", error);
        setUser(null);
      }
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    getUser();

    window.addEventListener("userLogin", getUser);

    return () => {
      window.removeEventListener("userLogin", getUser);
    };
  }, []);

  // =========================================
  // FETCH NOTIFICATIONS
  // =========================================

  const fetchNotifications = useCallback(async (showLoading = false) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    if (showLoading) {
      setNotificationsLoading(true);
    }

    try {
      const response = await fetch(NOTIFICATION_API, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch notifications"
        );
      }

      const notificationList = Array.isArray(data.notifications)
        ? data.notifications
        : [];

      setNotifications(notificationList);

      setUnreadCount(
        typeof data.unreadCount === "number"
          ? data.unreadCount
          : notificationList.filter(
              (item) => !item.isRead
            ).length
      );
    } catch (error) {
      console.error("Fetch notifications error:", error);
    } finally {
      if (showLoading) {
        setNotificationsLoading(false);
      }
    }
  }, []);

  // =========================================
  // FETCH HOD / TEACHER NOTIFICATIONS
  // REFRESH EVERY 30 SECONDS
  // =========================================

  useEffect(() => {
    if (
      !user ||
      !["hod", "teacher"].includes(user.role)
    ) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications(true);

    const interval = setInterval(() => {
      fetchNotifications(false);
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, [user, fetchNotifications]);

  // =========================================
  // GET TEACHER EVENT
  // =========================================

  useEffect(() => {
    const fetchTeacherEvent = async () => {
      if (!user || user.role !== "teacher") {
        setTeacherEvent(null);
        return;
      }

      try {
        const token = localStorage.getItem("token");

        if (!token) {
          return;
        }

        const response = await fetch(`${API_URL}/teacher`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch teacher events"
          );
        }

        let events = [];

        if (Array.isArray(data)) {
          events = data;
        } else if (Array.isArray(data.events)) {
          events = data.events;
        } else if (Array.isArray(data.data)) {
          events = data.data;
        }

        if (events.length > 0) {
          setTeacherEvent(events[0]);
        } else {
          setTeacherEvent(null);
        }
      } catch (error) {
        console.error("Fetch teacher event error:", error);
        setTeacherEvent(null);
      }
    };

    fetchTeacherEvent();
  }, [user]);

  // =========================================
  // MARK ONE NOTIFICATION AS READ
  // =========================================

  const handleNotificationClick = async (notification) => {
    if (!notification?._id) return;

    const token = localStorage.getItem("token");

    if (!token) return;

    // Close dropdown
    setNotificationsOpen(false);

    // If already read, no API update is needed.
    if (notification.isRead) return;

    try {
      const response = await fetch(
        `${NOTIFICATION_API}/${notification._id}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to mark notification as read"
        );
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) =>
        Math.max(0, previous - 1)
      );
    } catch (error) {
      console.error("Mark notification read error:", error);
      fetchNotifications(false);
    }
  };

  // =========================================
  // MARK ALL NOTIFICATIONS AS READ
  // =========================================

  const handleMarkAllAsRead = async () => {
    const token = localStorage.getItem("token");

    if (!token || unreadCount === 0) return;

    try {
      const response = await fetch(
        `${NOTIFICATION_API}/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to mark all as read"
        );
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications read error:", error);
      fetchNotifications(false);
    }
  };

  // =========================================
  // CLOSE MOBILE MENU ON RESIZE
  // =========================================

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // =========================================
  // LOGOUT
  // =========================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setTeacherEvent(null);
    setNotifications([]);
    setUnreadCount(0);
    setNotificationsOpen(false);
    setMenuOpen(false);

    navigate("/");
  };

  // =========================================
  // CLOSE MENU
  // =========================================

  const closeMenu = () => {
    setMenuOpen(false);
    setNotificationsOpen(false);
  };

  // =========================================
  // SUPER ADMIN NAVIGATION
  // =========================================

  const handleSuperAdminNavigation = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  // =========================================
  // TEACHER NAVIGATION
  // =========================================

  const handleTeacherNavigation = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  // =========================================
  // VIEW PARTICIPANTS
  // =========================================

  const handleViewParticipants = () => {
    if (!teacherEvent?._id) {
      alert("No event available.");
      return;
    }

    setMenuOpen(false);

    navigate(`/viewparticipants/${teacherEvent._id}`);
  };

  // =========================================
  // FORMAT NOTIFICATION DATE
  // =========================================

  const formatNotificationDate = (date) => {
    if (!date) return "";

    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) {
      return "";
    }

    return notificationDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <nav className="navbar">

      {/* =====================================
          LOGO
      ===================================== */}

      <div className="navbar-logo">
        <Link
          to="/"
          className="logo-link"
          onClick={closeMenu}
        >
          <img
            src="/KMV_EventHub_Blue_HD_Logo_1.png"
            alt="EventHub Logo"
            className="logo-image"
          />

          <h2>EventHub</h2>
        </Link>
      </div>

      {/* =====================================
          HAMBURGER BUTTON
      ===================================== */}

      <button
        className={`menu-toggle ${
          menuOpen ? "active" : ""
        }`}
        onClick={() =>
          setMenuOpen((previous) => !previous)
        }
        aria-label="Toggle menu"
        aria-expanded={menuOpen}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* =====================================
          NAVIGATION + BUTTONS
      ===================================== */}

      <div
        className={`navbar-menu ${
          menuOpen ? "open" : ""
        }`}
      >

        {/* =====================================
            NAVIGATION LINKS
        ===================================== */}

        <div className="navbar-links">

          <Link to="/" onClick={closeMenu}>
            Home
          </Link>

          {user && user.role === "student" && (
            <Link
              to="/userevents"
              onClick={closeMenu}
            >
              UserEvents
            </Link>
          )}

          <Link to="/about" onClick={closeMenu}>
            About
          </Link>

          <Link to="/contact" onClick={closeMenu}>
            Contact
          </Link>

          {/* HOD NAVIGATION */}

          {user && user.role === "hod" && (
            <>
              <Link
                to="/hod/dashboard"
                onClick={closeMenu}
              >
                Dashboard
              </Link>

              <Link
                to="/hod/teachers"
                onClick={closeMenu}
              >
                Teachers
              </Link>

              <Link
                to="/hod/events"
                onClick={closeMenu}
              >
                Events
              </Link>
            </>
          )}

          {/* SUPER ADMIN NAVIGATION */}

          {user && user.role === "superadmin" && (
            <Link
              to="/superadmin/dashboard"
              onClick={closeMenu}
            >
              Dashboard
            </Link>
          )}

          {/* TEACHER NAVIGATION */}

          {user && user.role === "teacher" && (
            <Link
              to="/teacher/dashboard"
              onClick={closeMenu}
            >
              Dashboard
            </Link>
          )}

        </div>

        {/* =====================================
            LOGIN / PROFILE
        ===================================== */}

        <div className="navbar-buttons">

          {user ? (
            <>

              {/* =================================
                  NOTIFICATION BELL
                  HOD + TEACHER ONLY
              ================================= */}

              {["hod", "teacher"].includes(user.role) && (
                <div
                  className="notification-wrapper"
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    marginRight: "14px",
                  }}
                >
                  <button
                    type="button"
                    className="notification-bell"
                    onClick={() => {
                      const nextState = !notificationsOpen;

                      setNotificationsOpen(nextState);

                      if (nextState) {
                        fetchNotifications(false);
                      }
                    }}
                    aria-label={`Notifications${
                      unreadCount
                        ? `, ${unreadCount} unread`
                        : ""
                    }`}
                    aria-expanded={notificationsOpen}
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "42px",
                      height: "42px",
                      border: "none",
                      borderRadius: "50%",
                      background: notificationsOpen
                        ? "#eaf1ff"
                        : "transparent",
                      color: "#24478f",
                      cursor: "pointer",
                      transition: "0.2s ease",
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="24"
                      height="24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                      <path d="M10 21h4" />
                    </svg>

                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: "absolute",
                          top: "1px",
                          right: "1px",
                          minWidth: "17px",
                          height: "17px",
                          padding: "0 4px",
                          borderRadius: "20px",
                          background: "#e53935",
                          color: "#fff",
                          fontSize: "10px",
                          fontWeight: "700",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* NOTIFICATION DROPDOWN */}

                  {notificationsOpen && (
                    <div
                      className="notification-dropdown"
                      style={{
                        position: "absolute",
                        top: "calc(100% + 12px)",
                        right: "0",
                        width: "340px",
                        maxWidth: "calc(100vw - 32px)",
                        background: "#fff",
                        border: "1px solid #e8eaf0",
                        borderRadius: "14px",
                        boxShadow:
                          "0 12px 35px rgba(28, 42, 75, 0.16)",
                        zIndex: 2000,
                        overflow: "hidden",
                        color: "#263248",
                      }}
                    >

                      {/* DROPDOWN HEADER */}

                      <div
                        style={{
                          padding: "16px 18px",
                          borderBottom: "1px solid #edf0f5",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <strong
                            style={{
                              fontSize: "15px",
                              display: "block",
                            }}
                          >
                            Notifications
                          </strong>

                          <span
                            style={{
                              fontSize: "12px",
                              color: "#788399",
                            }}
                          >
                            {unreadCount} unread
                          </span>
                        </div>

                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllAsRead}
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "#315bb5",
                              fontSize: "11px",
                              fontWeight: "700",
                              cursor: "pointer",
                              padding: "5px",
                            }}
                          >
                            Mark all as read
                          </button>
                        )}
                      </div>

                      {/* NOTIFICATION LIST */}

                      {notificationsLoading ? (
                        <div
                          style={{
                            padding: "28px 18px",
                            textAlign: "center",
                            color: "#788399",
                            fontSize: "13px",
                          }}
                        >
                          Loading notifications...
                        </div>
                      ) : notifications.length > 0 ? (
                        <div
                          style={{
                            maxHeight: "360px",
                            overflowY: "auto",
                          }}
                        >
                          {notifications.map((notification) => (
                            <button
                              type="button"
                              key={notification._id}
                              onClick={() =>
                                handleNotificationClick(notification)
                              }
                              style={{
                                width: "100%",
                                display: "block",
                                textAlign: "left",
                                padding: "14px 18px",
                                border: "none",
                                borderBottom: "1px solid #f0f2f6",
                                background: notification.isRead
                                  ? "#fff"
                                  : "#f1f5ff",
                                cursor: "pointer",
                                transition: "background 0.2s ease",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  gap: "10px",
                                }}
                              >
                                <span
                                  style={{
                                    width: "9px",
                                    height: "9px",
                                    minWidth: "9px",
                                    borderRadius: "50%",
                                    marginTop: "5px",
                                    background: notification.isRead
                                      ? "transparent"
                                      : "#315bb5",
                                  }}
                                />

                                <div style={{ flex: 1 }}>
                                  <strong
                                    style={{
                                      display: "block",
                                      fontSize: "13px",
                                      color: "#263248",
                                    }}
                                  >
                                    {notification.title}
                                  </strong>

                                  <p
                                    style={{
                                      margin: "5px 0",
                                      fontSize: "12px",
                                      lineHeight: "1.5",
                                      color: "#687386",
                                    }}
                                  >
                                    {notification.message}
                                  </p>

                                  {notification.createdAt && (
                                    <span
                                      style={{
                                        fontSize: "11px",
                                        color: "#929bad",
                                      }}
                                    >
                                      {formatNotificationDate(
                                        notification.createdAt
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div
                          style={{
                            padding: "28px 18px",
                            textAlign: "center",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "27px",
                              marginBottom: "8px",
                            }}
                          >
                            <FaBell />
                          </div>

                          <strong
                            style={{
                              fontSize: "13px",
                              color: "#35415a",
                            }}
                          >
                            You're all caught up!
                          </strong>

                          <p
                            style={{
                              margin: "6px 0 0",
                              fontSize: "12px",
                              color: "#8992a3",
                            }}
                          >
                            New updates will appear here.
                          </p>
                        </div>
                      )}

                    </div>
                  )}
                </div>
              )}

              {/* =================================
                  TEACHER PROFILE
              ================================= */}

              {user.role === "teacher" ? (
                <div className="teacher-profile-wrapper">

                  <button
                    type="button"
                    className="profile-avatar teacher-avatar-button"
                    aria-label="Teacher profile menu"
                  >
                    T
                  </button>

                  <div className="teacher-dropdown">

                    <button
                      type="button"
                      onClick={() =>
                        handleTeacherNavigation("/profile")
                      }
                      className="teacher-dropdown-item"
                    >
                      <span className="dropdown-icon"><FaUser /></span>
                      <span>Teacher Profile</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleViewParticipants}
                      className="teacher-dropdown-item"
                    >
                      <span className="dropdown-icon"><FaUsers /></span>
                      <span>View Participants</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleTeacherNavigation(
                          "/teacher/markattendance"
                        )
                      }
                      className="teacher-dropdown-item"
                    >
                      <span className="dropdown-icon"><FaCheck /></span>
                      <span>Mark Attendance</span>
                    </button>

                    <div className="teacher-dropdown-divider"></div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="teacher-dropdown-item teacher-dropdown-logout"
                    >
                      <span className="dropdown-icon">↪</span>
                      <span>Logout</span>
                    </button>

                  </div>
                </div>

              ) : user.role === "superadmin" ? (

                /* =================================
                   SUPER ADMIN PROFILE
                ================================= */

                <div className="superadmin-profile-wrapper">

                  <button
                    type="button"
                    className="profile-avatar superadmin-avatar-button"
                    aria-label="Super Admin profile menu"
                  >
                    {user.name
                      ? user.name.charAt(0).toUpperCase()
                      : "S"}
                  </button>

                  <div className="superadmin-dropdown">

                    <div className="superadmin-dropdown-header">
                      <div className="superadmin-dropdown-avatar">
                        {user.name
                          ? user.name.charAt(0).toUpperCase()
                          : "S"}
                      </div>

                      <div className="superadmin-dropdown-user-info">
                        <strong>
                          {user.name || "Super Admin"}
                        </strong>

                        <span>Super Admin</span>
                      </div>
                    </div>

                    <div className="superadmin-dropdown-divider"></div>

                    <button
                      type="button"
                      className="superadmin-dropdown-item"
                      onClick={() =>
                        handleSuperAdminNavigation(
                          "/superadmin/events/create"
                        )
                      }
                    >
                      <span className="dropdown-icon"><FaPlus /></span>
                      <span>Create Event</span>
                    </button>

                    <button
                      type="button"
                      className="superadmin-dropdown-item"
                      onClick={() =>
                        handleSuperAdminNavigation(
                          "/superadmin/hods"
                        )
                      }
                    >
                      <span className="dropdown-icon"><FaUsers /></span>
                      <span>Add / Manage HODs</span>
                    </button>

                    <button
                      type="button"
                      className="superadmin-dropdown-item"
                      onClick={() =>
                        handleSuperAdminNavigation("/profile")
                      }
                    >
                      <span className="dropdown-icon"><FaUser /></span>
                      <span>Super Admin Profile</span>
                    </button>

                    <div className="superadmin-dropdown-divider"></div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="superadmin-dropdown-item superadmin-dropdown-logout"
                    >
                      <span className="dropdown-icon">↪</span>
                      <span>Logout</span>
                    </button>

                  </div>
                </div>

              ) : (

                /* STUDENT / HOD PROFILE */

                <Link
                  to="/profile"
                  className="profile-link"
                  onClick={closeMenu}
                >
                  <div className="profile-avatar">
                    {user.name
                      ? user.name.charAt(0).toUpperCase()
                      : "U"}
                  </div>
                </Link>
              )}

              {/* NORMAL LOGOUT */}

              {user.role !== "teacher" &&
                user.role !== "superadmin" && (
                  <button
                    onClick={handleLogout}
                    className="logout-btn"
                  >
                    Logout
                  </button>
                )}

            </>

          ) : (

            <>
              <Link
                to="/signin"
                className="login-btn"
                onClick={closeMenu}
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="signup-btn"
                onClick={closeMenu}
              >
                Sign Up
              </Link>
            </>
          )}

        </div>
      </div>
    </nav>
  );
};

export default Navbar;
