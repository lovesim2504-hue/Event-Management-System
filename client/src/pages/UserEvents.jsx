
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FaBuildingColumns,
  FaCalendarDays,
  FaChampagneGlasses,
  FaClock,
  FaGraduationCap,
  FaLocationDot,
  FaTriangleExclamation,
  FaUsers,
  FaLock,
  FaCircleCheck,
} from "react-icons/fa6";

// =====================================================
// API URL
// =====================================================

const API_BASE_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8000/api/v1"
    : "https://event-management-system-backend-hxr2.onrender.com/api/v1";

const API_URL = `${API_BASE_URL}/events`;

// =====================================================
// USER EVENTS
// =====================================================

const UserEvents = () => {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ===================================================
  // CHECK EVENT STATUS
  // ===================================================

  const getEventStatus = (event) => {
    const status = String(event.status || "")
      .trim()
      .toLowerCase();

    if (status === "closed") {
      return {
        label: "EVENT CLOSED",
        type: "closed",
        registration: "Registrations Closed",
      };
    }

    if (status === "completed") {
      return {
        label: "COMPLETED",
        type: "completed",
        registration: "Event Completed",
      };
    }

    if (status === "rejected") {
      return {
        label: "REJECTED",
        type: "rejected",
        registration: "Registration Unavailable",
      };
    }

    if (status === "pending") {
      return {
        label: "PENDING APPROVAL",
        type: "pending",
        registration: "Awaiting Approval",
      };
    }

    if (status !== "approved") {
      return {
        label: status.toUpperCase() || "UNAVAILABLE",
        type: "closed",
        registration: "Registration Unavailable",
      };
    }

    // CHECK EVENT DATE
    if (event.date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const eventDate = new Date(event.date);
      eventDate.setHours(0, 0, 0, 0);

      if (eventDate < today) {
        return {
          label: "EVENT ENDED",
          type: "completed",
          registration: "Registrations Closed",
        };
      }
    }

    // APPROVED UPCOMING EVENT
    return {
      label: "REGISTRATION OPEN",
      type: "open",
      registration: "Registration Open",
    };
  };

  // ===================================================
  // GET ALL EVENTS
  // ===================================================

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login to view events.");
        return;
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      console.log("User Events API Response:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch events"
        );
      }

      // HANDLE DIFFERENT RESPONSE FORMATS
      let allEvents = [];

      if (Array.isArray(data)) {
        allEvents = data;
      } else if (Array.isArray(data.events)) {
        allEvents = data.events;
      } else if (Array.isArray(data.data)) {
        allEvents = data.data;
      } else if (Array.isArray(data.results)) {
        allEvents = data.results;
      }

      // SORT EVENTS BY DATE
      allEvents.sort((a, b) => {
        return (
          new Date(a.date).getTime() -
          new Date(b.date).getTime()
        );
      });

      setEvents(allEvents);

    } catch (err) {
      console.error("Fetch events error:", err);

      setError(
        err.message || "Unable to load events"
      );

    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // LOAD EVENTS
  // ===================================================

  useEffect(() => {
    fetchEvents();
  }, []);

  // ===================================================
  // FORMAT DATE
  // ===================================================

  const formatDate = (date) => {
    if (!date) {
      return "Date not available";
    }

    const eventDate = new Date(date);

    if (isNaN(eventDate.getTime())) {
      return "Invalid date";
    }

    return eventDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ===================================================
  // FORMAT TIME
  // ===================================================

  const formatTime = (time) => {
    if (!time) {
      return "Time not available";
    }

    if (
      typeof time === "string" &&
      /AM|PM/i.test(time)
    ) {
      return time;
    }

    if (
      typeof time === "string" &&
      /^\d{1,2}:\d{2}(:\d{2})?$/.test(time)
    ) {
      const [hours, minutes] = time
        .split(":")
        .map(Number);

      const date = new Date();

      date.setHours(hours);
      date.setMinutes(minutes);
      date.setSeconds(0);

      return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }

    return time;
  };

  // ===================================================
  // VIEW EVENT DETAILS
  // ===================================================

  const handleViewEvent = (eventId) => {
    if (!eventId) {
      console.error("Event ID is missing");
      return;
    }

    navigate(`/user/events/${eventId}`);
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <div className="user-events-page">
        <div className="user-events-loading">

          <div className="user-events-spinner"></div>

          <h3>Loading Events...</h3>

          <p>
            Please wait while we fetch the latest events.
          </p>

        </div>
      </div>
    );
  }

  // ===================================================
  // ERROR
  // ===================================================

  if (error) {
    return (
      <div className="user-events-page">
        <div className="user-events-error">

          <div className="user-events-error-icon">
            <FaTriangleExclamation />
          </div>

          <h2>Unable to Load Events</h2>

          <p>{error}</p>

          <button
            type="button"
            className="user-events-retry-btn"
            onClick={fetchEvents}
          >
            Try Again
          </button>

        </div>
      </div>
    );
  }

  // ===================================================
  // PAGE
  // ===================================================

  return (
    <div className="user-events-page">

      {/* =====================================
          HEADER
      ===================================== */}

      <section className="user-events-header">

        <div className="user-events-badge">
          EVENTHUB
        </div>

        <h1>Discover Events</h1>

        <p>
          Explore exciting events happening around
          your college and find something you would
          love to attend.
        </p>

      </section>

      {/* =====================================
          EVENT COUNT
      ===================================== */}

      <div className="user-events-count">

        <span>{events.length}</span>

        {events.length === 1
          ? " Event Available"
          : " Events Available"}

      </div>

      {/* =====================================
          NO EVENTS
      ===================================== */}

      {events.length === 0 && (
        <div className="user-no-events">

          <div className="user-no-events-icon">
            <FaCalendarDays />
          </div>

          <h2>No Events Available</h2>

          <p>
            There are currently no events available.
            Please check again later.
          </p>

          <button
            type="button"
            className="user-events-refresh-btn"
            onClick={fetchEvents}
          >
            Refresh Events
          </button>

        </div>
      )}

      {/* =====================================
          EVENT CARDS
      ===================================== */}

      {events.length > 0 && (
        <div className="user-events-grid">

          {events.map((event, index) => {

            const eventId = event._id || event.id;

            const eventStatus = getEventStatus(event);

            return (
              <div
                className="user-event-card"
                key={eventId || index}
                style={{
                  animationDelay: `${index * 0.08}s`,
                }}
              >

                {/* =================================
                    EVENT BANNER
                ================================= */}

                <div className="user-event-banner">

                  {event.banner ? (

                    <img
                      src={event.banner}
                      alt={event.title || "Event Banner"}
                      className="user-event-banner-image"
                    />

                  ) : (

                    <div className="user-event-banner-placeholder">

                      <span>
                        <FaChampagneGlasses />
                      </span>

                      <p>EVENTHUB</p>

                    </div>

                  )}

                  {/* STATUS BADGE */}

                  <span
                    className={`user-event-status-badge status-${eventStatus.type}`}
                  >

                    {eventStatus.type === "open" ? (
                      <FaCircleCheck />
                    ) : (
                      <FaLock />
                    )}

                    {eventStatus.label}

                  </span>

                </div>

                {/* =================================
                    CARD TOP
                ================================= */}

                {/* CATEGORY */}

{/* CATEGORY */}

<div className="user-event-card-top">
  <span className="user-event-category">
    CATEGORY: {event.category || "GENERAL"}
  </span>
</div>

                {/* =================================
                    CARD CONTENT
                ================================= */}

                <div className="user-event-content">

                  <h2>
                    {event.title || "Untitled Event"}
                  </h2>

                  <p className="user-event-description">
                    {event.description ||
                      "No description available."}
                  </p>

                  {/* DATE + TIME */}

                  <div className="user-event-date-time">

                    <div className="user-event-date-time-item">

                      <span className="user-event-icon">
                        <FaCalendarDays />
                      </span>

                      <div>
                        <small>Date</small>

                        <strong>
                          {formatDate(event.date)}
                        </strong>
                      </div>

                    </div>

                    <div className="user-event-date-time-item">

                      <span className="user-event-icon">
                        <FaClock />
                      </span>

                      <div>
                        <small>Time</small>

                        <strong>
                          {formatTime(event.time)}
                        </strong>
                      </div>

                    </div>

                  </div>

                  {/* LOCATION + CAPACITY */}

                  <div className="user-event-info">

                    <div className="user-event-info-item">

                      <span className="user-event-icon">
                        <FaLocationDot />
                      </span>

                      <div>
                        <small>Location</small>

                        <strong>
                          {event.location || "Not specified"}
                        </strong>
                      </div>

                    </div>

                    <div className="user-event-info-item">

                      <span className="user-event-icon">
                        <FaUsers />
                      </span>

                      <div>
                        <small>Capacity</small>

                        <strong>
                          {event.capacity || 0} Participants
                        </strong>
                      </div>

                    </div>

                  </div>

                  {/* EVENT LEVEL */}

                  <div className="user-event-info">

                    <div className="user-event-info-item">

                      <span className="user-event-icon">
                        <FaBuildingColumns />
                      </span>

                      <div>
                        <small>Event Level</small>

                        <strong>
                          {event.eventLevel === "college"
                            ? "College Level"
                            : "Department Level"}
                        </strong>
                      </div>

                    </div>

                    {/* DEPARTMENT */}

                    {event.eventLevel === "department" &&
                      event.department && (

                        <div className="user-event-info-item">

                          <span className="user-event-icon">
                            <FaGraduationCap />
                          </span>

                          <div>
                            <small>Department</small>

                            <strong>
                              {event.department}
                            </strong>
                          </div>

                        </div>

                      )}

                  </div>

                  {/* =================================
                      REGISTRATION STATUS
                  ================================= */}

                  <div
                    className={`user-event-registration-status registration-${eventStatus.type}`}
                  >

                    {eventStatus.type === "open" ? (
                      <FaCircleCheck />
                    ) : (
                      <FaLock />
                    )}

                    <span>
                      {eventStatus.registration}
                    </span>

                  </div>

                </div>

                {/* =================================
                    CARD FOOTER
                ================================= */}

                <div className="user-event-footer">

                  <button
                    type="button"
                    className="user-event-view-btn"
                    onClick={() => handleViewEvent(eventId)}
                  >
                    View Details

                    <span>→</span>

                  </button>

                </div>

              </div>
            );
          })}

        </div>
      )}

    </div>
  );
};

export default UserEvents;
