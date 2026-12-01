
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
  FaBuildingColumns,
  FaCalendarDays,
  FaChampagneGlasses,
  FaGraduationCap,
  FaLocationDot,
  FaTicket,
} from "react-icons/fa6";

// API
const API_BASE_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8000/api/v1"
    : "https://event-management-system-backend-hxr2.onrender.com/api/v1";

const SERVER_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8000"
    : "https://event-management-system-backend-hxr2.onrender.com";

const REGISTRATION_API = `${API_BASE_URL}/registrations`;
const EVENTS_API = `${API_BASE_URL}/events`;
const AUTH_API = `${API_BASE_URL}/auth`;
const CERTIFICATE_API = `${API_BASE_URL}/certificates`;

// =====================================================
// PROFILE COMPONENT
// =====================================================

const Profile = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [teacherEvents, setTeacherEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [forgotPasswordLoading, setForgotPasswordLoading] =
    useState(false);

  const [downloadingCertificateId, setDownloadingCertificateId] =
    useState("");

  // ===================================================
  // TOKEN
  // ===================================================

  const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken");

  // ===================================================
  // SAFE VALUE
  // ===================================================

  const getSafeValue = (value, fallback = "—") => {
    if (value === null || value === undefined || value === "") {
      return fallback;
    }

    return value;
  };

  // ===================================================
  // EVENT BANNER
  // ===================================================

  const getEventBanner = (event) => {
    if (!event?.banner) return null;

    const banner = String(event.banner).trim();

    if (!banner) return null;

    if (
      banner.startsWith("http://") ||
      banner.startsWith("https://")
    ) {
      return banner;
    }

    if (banner.startsWith("/")) {
      return `${SERVER_URL}${banner}`;
    }

    return `${SERVER_URL}/${banner}`;
  };

  // ===================================================
  // EVENT LEVEL - FIXED
  // ===================================================

  const getEventLevel = (event) => {
    if (!event) {
      return {
        label: "LEVEL NOT SPECIFIED",
        className: "level-unspecified",
        icon: <FaGraduationCap />,
      };
    }

    const rawLevel =
      event.eventLevel ||
      event.level ||
      event.eventType ||
      event.scope ||
      "";

    const level = String(rawLevel)
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ");

    // COLLEGE LEVEL
    if (
      level === "college" ||
      level === "college level" ||
      level.includes("institution") ||
      level.includes("university")
    ) {
      return {
        label: "COLLEGE LEVEL",
        className: "college-level",
        icon: <FaBuildingColumns />,
      };
    }

    // DEPARTMENT LEVEL
    if (
      level === "department" ||
      level === "department level" ||
      level === "dept"
    ) {
      return {
        label: "DEPARTMENT LEVEL",
        className: "department-level",
        icon: <FaGraduationCap />,
      };
    }

    // BACKWARD COMPATIBILITY FOR OLD EVENTS
    if (
      typeof event.department === "string" &&
      event.department.trim()
    ) {
      return {
        label: "DEPARTMENT LEVEL",
        className: "department-level",
        icon: <FaGraduationCap />,
      };
    }

    // COLLEGE EVENTS WITH HOD ASSIGNMENTS
    if (
      Array.isArray(event.inChargeHODs) &&
      event.inChargeHODs.length > 0
    ) {
      return {
        label: "COLLEGE LEVEL",
        className: "college-level",
        icon: <FaBuildingColumns />,
      };
    }

    return {
      label: "LEVEL NOT SPECIFIED",
      className: "level-unspecified",
      icon: <FaGraduationCap />,
    };
  };

  // ===================================================
  // EVENT STATUS
  // ===================================================

  const getEventStatusClass = (status) => {
    const normalized = String(status || "pending").toLowerCase();

    if (normalized === "approved") {
      return "event-status approved";
    }

    if (normalized === "rejected") {
      return "event-status rejected";
    }

    return "event-status pending";
  };

  // ===================================================
  // LOAD USER
  // ===================================================

  const loadUser = () => {
    try {
      const storedUser = localStorage.getItem("user");

      if (!storedUser) {
        navigate("/signin");
        return null;
      }

      const parsedUser = JSON.parse(storedUser);

      setUser(parsedUser);

      return parsedUser;
    } catch (error) {
      console.error("Load user error:", error);

      localStorage.removeItem("user");
      navigate("/signin");

      return null;
    }
  };

  // ===================================================
  // REGISTERED EVENT OBJECT
  // ===================================================

  const getRegistrationEvent = (registration) => {
    if (
      registration?.eventId &&
      typeof registration.eventId === "object"
    ) {
      return registration.eventId;
    }

    if (
      registration?.event &&
      typeof registration.event === "object"
    ) {
      return registration.event;
    }

    return null;
  };

  // ===================================================
  // EVENT ID
  // ===================================================

  const getRegistrationEventId = (registration, event) => {
    return (
      event?._id ||
      (typeof registration?.eventId === "string"
        ? registration.eventId
        : registration?.eventId?._id) ||
      registration?.event?._id ||
      ""
    );
  };

  // ===================================================
  // FETCH STUDENT REGISTRATIONS
  // ===================================================

  const fetchStudentRegistrations = async () => {
    try {
      const token = getToken();

      if (!token) return;

      const response = await fetch(`${REGISTRATION_API}/my`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      console.log("My Registrations API:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch registrations"
        );
      }

      let registrationData = [];

      if (Array.isArray(data)) {
        registrationData = data;
      } else if (Array.isArray(data.registrations)) {
        registrationData = data.registrations;
      } else if (Array.isArray(data.data)) {
        registrationData = data.data;
      }

      // REMOVE REGISTRATIONS WHOSE EVENTS WERE DELETED
      // FROM THE EVENTS COLLECTION.
      const validRegistrations = registrationData.filter(
        (registration) => {
          const event = getRegistrationEvent(registration);

          return Boolean(event && event._id);
        }
      );

      setRegistrations(validRegistrations);

    } catch (error) {
      console.error("Fetch registrations error:", error);

      setRegistrations([]);

      toast.error(
        error.message || "Unable to load registrations."
      );
    }
  };

  // ===================================================
  // FETCH TEACHER EVENTS
  // ===================================================

  const fetchTeacherEvents = async () => {
    try {
      const token = getToken();

      if (!token) return;

      const response = await fetch(`${EVENTS_API}/teacher`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      console.log("Teacher Events API:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch teacher events"
        );
      }

      let eventData = [];

      if (Array.isArray(data)) {
        eventData = data;
      } else if (Array.isArray(data.events)) {
        eventData = data.events;
      } else if (Array.isArray(data.data)) {
        eventData = data.data;
      }

      setTeacherEvents(eventData);

    } catch (error) {
      console.error("Fetch teacher events error:", error);

      setTeacherEvents([]);

      toast.error(
        error.message || "Unable to load teacher events."
      );
    }
  };

  // ===================================================
  // INITIAL LOAD
  // ===================================================

  useEffect(() => {
    const initializeProfile = async () => {
      try {
        setLoading(true);

        const currentUser = loadUser();

        if (!currentUser) return;

        if (currentUser.role === "student") {
          await fetchStudentRegistrations();
        }

        if (currentUser.role === "teacher") {
          await fetchTeacherEvents();
        }

      } catch (error) {
        console.error("Profile initialization error:", error);
      } finally {
        setLoading(false);
      }
    };

    initializeProfile();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===================================================
  // LOGOUT
  // ===================================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");

    window.dispatchEvent(new Event("userLogin"));

    navigate("/signin");
  };

  // ===================================================
  // FORMAT DATE
  // ===================================================

  const formatDate = (date) => {
    if (!date) return "Date not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Invalid date";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  };

  // ===================================================
  // EVENT DATE LABEL
  // ===================================================

  const getEventDateLabel = (date) => {
    if (!date) return "";

    const eventDate = new Date(date);

    if (Number.isNaN(eventDate.getTime())) {
      return "";
    }

    const today = new Date();

    const eventDay = new Date(
      eventDate.getFullYear(),
      eventDate.getMonth(),
      eventDate.getDate()
    );

    const todayDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    const difference = Math.round(
      (eventDay.getTime() - todayDay.getTime()) /
        (1000 * 60 * 60 * 24)
    );

    if (difference === 0) return "Today";
    if (difference === 1) return "Tomorrow";

    if (difference > 1) {
      return `${difference} days left`;
    }

    return "Past event";
  };

  // ===================================================
  // REGISTRATION STATUS
  // ===================================================

  const getRegistrationStatus = (registration) => {
    const status = registration?.status;

    if (!status) return "Registered";

    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // ===================================================
  // VIEW EVENT - STUDENT
  // ===================================================

  const handleViewEvent = (eventId) => {
    if (!eventId) {
      toast.error("Event details are unavailable.");
      return;
    }

    navigate(`/user/events/${eventId}`);
  };

  // ===================================================
  // VIEW EVENT - TEACHER
  // ===================================================

  const handleViewTeacherEvent = (eventId) => {
    if (!eventId) {
      toast.error("Event details are unavailable.");
      return;
    }

    navigate(`/user/events/${eventId}`);
  };

  // ===================================================
  // DOWNLOAD CERTIFICATE
  // ===================================================

  const handleDownloadCertificate = async (eventId) => {
    if (!eventId) {
      toast.error("Event information is unavailable.");
      return;
    }

    try {
      const token = getToken();

      if (!token) {
        navigate("/signin");
        return;
      }

      setDownloadingCertificateId(eventId);

      const response = await fetch(
        `${CERTIFICATE_API}/download/${eventId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        let message = "Unable to download certificate.";

        try {
          const data = await response.json();
          message = data.message || message;
        } catch {
          // Keep default message.
        }

        throw new Error(message);
      }

      const blob = await response.blob();

      if (blob.type && !blob.type.includes("pdf")) {
        throw new Error(
          "The server did not return a valid PDF certificate."
        );
      }

      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `KMV-Certificate-${eventId}.pdf`;

      document.body.appendChild(link);

      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 1000);

      toast.success("Certificate downloaded successfully!");

    } catch (error) {
      console.error("Certificate download error:", error);

      toast.error(
        error.message || "Unable to download certificate."
      );
    } finally {
      setDownloadingCertificateId("");
    }
  };

  // ===================================================
  // FORGOT PASSWORD
  // ===================================================

  const handleForgotPassword = async () => {
    if (!user?.email) {
      toast.error("Email address is not available.");
      return;
    }

    try {
      setForgotPasswordLoading(true);

      const response = await fetch(
        `${AUTH_API}/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: user.email.trim().toLowerCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to send password reset email."
        );
      }

      toast.success(
        data.message ||
          "Password reset link has been sent to your email."
      );

    } catch (error) {
      console.error("Forgot password error:", error);

      toast.error(
        error.message || "Unable to send password reset email."
      );
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <div className="profile-loading">
        <div className="profile-loading-spinner" />
        <p className="profile-loading-text">
          Loading profile...
        </p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const userRole = user.role || "student";

  // ===================================================
  // MAIN PROFILE
  // ===================================================

  return (
    <div className="profile-page">
      <div className="profile-container">

        {/* ===========================================
            PROFILE HEADER
        =========================================== */}

        <div className="profile-header">
          <div className="profile-header-inner">

            <div className="profile-avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="profile-header-content">

              <p className="profile-brand">
                EVENTHUB • KMV
              </p>

              <h1 className="profile-name">
                {getSafeValue(user.name, "User")}
              </h1>

              <p className="profile-email">
                {getSafeValue(
                  user.email,
                  "Email not available"
                )}
              </p>

            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="profile-logout-btn"
            >
              Logout
            </button>

          </div>
        </div>

        {/* ===========================================
            PROFILE INFORMATION
        =========================================== */}

        <div className="profile-section">

          <div className="profile-section-heading">

            <span className="profile-section-label">
              ACCOUNT INFORMATION
            </span>

            <h2 className="profile-section-title">
              Profile Details
            </h2>

          </div>

          <div className="profile-info-grid">

            <div className="profile-info-card">
              <small className="profile-info-label">
                Full Name
              </small>
              <strong>{getSafeValue(user.name)}</strong>
            </div>

            <div className="profile-info-card">
              <small className="profile-info-label">
                Email
              </small>
              <strong className="profile-break-word">
                {getSafeValue(user.email)}
              </strong>
            </div>

            <div className="profile-info-card">
              <small className="profile-info-label">
                Role
              </small>
              <strong className="profile-role">
                {getSafeValue(user.role)}
              </strong>
            </div>

            <div className="profile-info-card">
              <small className="profile-info-label">
                Department
              </small>
              <strong>{getSafeValue(user.department)}</strong>
            </div>

            <div className="profile-info-card">
              <small className="profile-info-label">
                Institution
              </small>
              <strong>
                {getSafeValue(user.institutionName)}
              </strong>
            </div>

            <div className="profile-info-card">
              <small className="profile-info-label">
                Account Status
              </small>
              <strong
                className={
                  user.status === "approved"
                    ? "profile-status approved"
                    : "profile-status warning"
                }
              >
                {getSafeValue(user.status, "Approved")}
              </strong>
            </div>

            {userRole === "student" && (
              <div className="profile-info-card">
                <small className="profile-info-label">
                  Student ID
                </small>
                <strong className="profile-id">
                  {getSafeValue(user.studentId)}
                </strong>
              </div>
            )}

            {userRole === "teacher" && (
              <div className="profile-info-card">
                <small className="profile-info-label">
                  Teacher ID
                </small>
                <strong className="profile-id">
                  {getSafeValue(user.teacherId)}
                </strong>
              </div>
            )}

            {userRole === "hod" && (
              <div className="profile-info-card">
                <small className="profile-info-label">
                  HOD ID
                </small>
                <strong className="profile-id">
                  {getSafeValue(user.hodId)}
                </strong>
              </div>
            )}

            <div className="profile-info-card">

              <small className="profile-info-label">
                Password
              </small>

              <div className="profile-password-row">

                <strong className="profile-password-dots">
                  ••••••••
                </strong>

                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={forgotPasswordLoading}
                  className="forgot-password-btn"
                >
                  {forgotPasswordLoading
                    ? "Sending..."
                    : "Forgot Password?"}
                </button>

              </div>
            </div>

          </div>
        </div>

        {/* ===========================================
            STUDENT REGISTERED EVENTS
        =========================================== */}

        {userRole === "student" && (

          <div className="profile-section registered-events-section">

            {/* PAGE HEADING */}

            <div className="registered-page-heading">

              <div>

                <span className="profile-section-label">
                  EVENTHUB
                </span>

                <h2 className="registered-page-title">
                  My Registered Events
                </h2>

                <p className="registered-page-subtitle">
                  Events you have successfully registered for.
                </p>

              </div>

              <span className="event-count">
                {registrations.length}
              </span>

            </div>

            {/* EMPTY STATE */}

            {registrations.length === 0 ? (

              <div className="empty-state">

                <div className="empty-state-icon">
                  <FaTicket />
                </div>

                <h3 className="empty-state-title">
                  No Registered Events
                </h3>

                <p className="empty-state-text">
                  You have not registered for any event yet.
                </p>

                <button
                  type="button"
                  onClick={() => navigate("/userevents")}
                  className="primary-btn"
                >
                  Browse Events
                </button>

              </div>

            ) : (

              <div className="registered-events-list">

                {registrations.map((registration, index) => {

                  const event = getRegistrationEvent(registration);

                  const eventId = getRegistrationEventId(
                    registration,
                    event
                  );

                  const eventLevel = getEventLevel(event);

                  const isDownloading =
                    downloadingCertificateId === eventId;

                  const qrCode = registration?.qrCode || "";

                  const registrationStatus = String(
                    registration?.status || "registered"
                  ).toLowerCase();

                  return (

                    <article
                      className="horizontal-event-card"
                      key={registration?._id || index}
                    >

                      {/* LEFT EVENT DETAILS */}

                      <div className="horizontal-event-content">

                        {/* CATEGORY AND LEVEL */}

                        <div className="horizontal-event-badges">

                          <span className="horizontal-category">
                            {getSafeValue(
                              event.category,
                              "KMV EVENT"
                            ).toString().toUpperCase()}
                          </span>

                          <span
                            className={`registered-event-level ${eventLevel.className}`}
                          >
                            <span aria-hidden="true">
                              {eventLevel.icon}
                            </span>
                            {eventLevel.label}
                          </span>

                        </div>

                        {/* TITLE */}

                        <h3 className="horizontal-event-title">
                          {getSafeValue(
                            event.title,
                            "Untitled Event"
                          )}
                        </h3>

                        {/* DESCRIPTION */}

                        <p className="horizontal-event-description">
                          {getSafeValue(
                            event.description,
                            "No event description available."
                          )}
                        </p>

                        {/* EVENT INFORMATION */}

                        <div className="horizontal-event-info-grid">

                          <div className="horizontal-info-box">

                            <FaCalendarDays className="horizontal-info-icon" />

                            <div>
                              <span>DATE</span>
                              <strong>
                                {formatDate(event.date)}
                              </strong>
                            </div>

                          </div>

                          <div className="horizontal-info-box">

                            <FaLocationDot className="horizontal-info-icon" />

                            <div>
                              <span>LOCATION</span>
                              <strong>
                                {getSafeValue(event.location)}
                              </strong>
                            </div>

                          </div>

                          <div className="horizontal-info-box">

                            <FaBuildingColumns className="horizontal-info-icon" />

                            <div>
                              <span>CAPACITY</span>
                              <strong>
                                {getSafeValue(event.capacity)}
                              </strong>
                            </div>

                          </div>

                        </div>

                        {/* EVENT TIME */}

                        <div className="horizontal-event-time">

                          <FaCalendarDays />

                          <span>
                            {getSafeValue(
                              event.time,
                              "Time not available"
                            )}
                          </span>

                          {getEventDateLabel(event.date) && (
                            <span className="horizontal-date-label">
                              {getEventDateLabel(event.date)}
                            </span>
                          )}

                        </div>

                        {/* REGISTRATION STATUS */}

                        <div className="horizontal-event-status-row">

                          <span
                            className={`horizontal-registration-status status-${registrationStatus}`}
                          >

                            <span className="registered-status-dot" />

                            {getRegistrationStatus(registration)}

                          </span>

                        </div>

                        {/* ACTIONS */}

                        <div className="horizontal-event-actions">

                          <button
                            type="button"
                            className="horizontal-view-btn"
                            disabled={!eventId}
                            onClick={() => handleViewEvent(eventId)}
                          >
                            View Event
                            <span>→</span>
                          </button>

                          <button
                            type="button"
                            className="horizontal-certificate-btn"
                            disabled={!eventId || isDownloading}
                            onClick={() =>
                              handleDownloadCertificate(eventId)
                            }
                          >
                            {isDownloading
                              ? "Generating..."
                              : "↓ Certificate"}
                          </button>

                        </div>

                      </div>

                      {/* RIGHT QR CODE */}

                      <div className="horizontal-event-qr">

                        <div className="qr-code-container">

                          {qrCode ? (

                            <img
                              src={qrCode}
                              alt={`Registration QR code for ${event.title}`}
                              className="horizontal-qr-image"
                            />

                          ) : (

                            <div className="qr-code-unavailable">
                              <FaTicket />
                              <span>QR unavailable</span>
                            </div>

                          )}

                        </div>

                        <span className="qr-code-caption">
                          ENTRY QR CODE
                        </span>

                        <span className="qr-code-note">
                          Show this code at event entry
                        </span>

                      </div>

                    </article>

                  );

                })}

              </div>

            )}

            {/* BOTTOM NAVIGATION */}

            <div className="registered-events-bottom-nav">

              <button
                type="button"
                onClick={() => navigate("/")}
                className="registered-back-btn"
              >
                ← Back to Home
              </button>

              <button
                type="button"
                onClick={() => navigate("/userevents")}
                className="registered-browse-btn"
              >
                Browse Events
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="registered-logout-btn"
              >
                Logout
              </button>

            </div>

          </div>

        )}

        {/* ===========================================
            TEACHER CREATED EVENTS
        =========================================== */}

        {userRole === "teacher" && (

          <div className="profile-section">

            <div className="profile-section-header">

              <div>

                <span className="profile-section-label">
                  TEACHER ACTIVITY
                </span>

                <h2 className="profile-section-title">
                  My Created Events
                </h2>

                <p className="registered-events-subtitle">
                  Manage and track your department events.
                </p>

              </div>

              <button
                type="button"
                onClick={() => navigate("/events/create")}
                className="primary-btn"
              >
                + Create Event
              </button>

            </div>

            {teacherEvents.length === 0 ? (

              <div className="empty-state">

                <div className="empty-state-icon">
                  <FaChampagneGlasses />
                </div>

                <h3 className="empty-state-title">
                  No Events Created
                </h3>

                <p className="empty-state-text">
                  Your created events will appear here.
                </p>

              </div>

            ) : (

              <div className="teacher-events-grid">

                {teacherEvents.map((event, index) => {

                  const eventLevel = getEventLevel(event);
                  const banner = getEventBanner(event);
                  const eventId = event._id;

                  return (

                    <article
                      key={eventId || index}
                      className="teacher-event-card registered-event-card"
                    >

                      <div className="registered-event-topline">

                        <span className="registered-event-category">
                          {getSafeValue(
                            event.category,
                            "KMV EVENT"
                          )}
                        </span>

                        <span className={getEventStatusClass(event.status)}>
                          {getSafeValue(event.status, "Pending")}
                        </span>

                      </div>

                      <div className="registered-event-media">

                        {banner && (

                          <img
                            src={banner}
                            alt={event.title || "KMV Event"}
                            className="registered-event-banner"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.classList.add("image-hidden");

                              const fallback =
                                e.currentTarget.nextElementSibling;

                              if (fallback) {
                                fallback.classList.remove(
                                  "placeholder-hidden"
                                );
                              }
                            }}
                          />

                        )}

                        <div
                          className={`registered-event-banner-placeholder ${
                            banner ? "placeholder-hidden" : ""
                          }`}
                        />

                      </div>

                      <div className="registered-event-content">

                        <div
                          className={`registered-event-level ${eventLevel.className}`}
                        >
                          {eventLevel.icon}
                          {eventLevel.label}
                        </div>

                        <h3 className="registered-event-title">
                          {getSafeValue(
                            event.title,
                            "Untitled Event"
                          )}
                        </h3>

                        <p className="registered-event-description">
                          {getSafeValue(
                            event.description,
                            "No event description available."
                          )}
                        </p>

                        <div className="registered-event-meta">

                          <p className="registered-event-info">
                            <FaCalendarDays />
                            <span>{formatDate(event.date)}</span>
                          </p>

                          <p className="registered-event-info">
                            <FaLocationDot />
                            <span>
                              {getSafeValue(event.location)}
                            </span>
                          </p>

                          <p className="registered-event-info">
                            <FaGraduationCap />
                            <span>
                              {getSafeValue(event.department)}
                            </span>
                          </p>

                        </div>

                        <button
                          type="button"
                          className="teacher-view-event-btn"
                          disabled={!eventId}
                          onClick={() =>
                            handleViewTeacherEvent(eventId)
                          }
                        >
                          View Full Event →
                        </button>

                      </div>

                    </article>

                  );

                })}

              </div>

            )}

          </div>

        )}

        {/* ===========================================
            HOD ACCOUNT
        =========================================== */}

        {userRole === "hod" && (

          <div className="profile-section">

            <div className="hod-account-box">

              <h3 className="hod-account-title">
                HOD Account
              </h3>

              <p className="hod-account-description">
                You are signed in as the Head of Department.
                Your dashboard allows you to manage teachers,
                events and department activities.
              </p>

              <button
                type="button"
                onClick={() => navigate("/hod/dashboard")}
                className="primary-btn hod-dashboard-btn"
              >
                Go to HOD Dashboard
              </button>

            </div>

          </div>

        )}

      </div>
    </div>
  );
};

export default Profile;
