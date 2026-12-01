
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { FaCalendarDays, FaCheck, FaHandSparkles, FaRocket, FaTrophy, FaUsers } from "react-icons/fa6";

// =====================================================
// API CONFIGURATION
// =====================================================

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

const API_URL = `${API_BASE_URL}/events`;

const TeacherDashboard = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completingEventId, setCompletingEventId] = useState(null);
  const [deletingEventId, setDeletingEventId] = useState(null);

  // =====================================================
  // GET AUTH TOKEN
  // =====================================================

  const getToken = () => {
    try {
      const storedUser = localStorage.getItem("user");
      const parsedUser = storedUser
        ? JSON.parse(storedUser)
        : null;

      return (
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("authToken") ||
        parsedUser?.token ||
        parsedUser?.accessToken ||
        ""
      );
    } catch (error) {
      console.error("Token error:", error);
      return "";
    }
  };

  // =====================================================
  // AUTH HEADERS
  // =====================================================

  const getAuthHeaders = () => {
    const token = getToken();

    const headers = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  };

  // =====================================================
  // CUSTOM TOAST CONFIRMATION
  // =====================================================

  const confirmWithToast = (message, onConfirm) => {
    toast.custom(
      (t) => (
        <div className="teacher-confirm-toast">
          <div className="teacher-confirm-icon">?</div>

          <div className="teacher-confirm-content">
            <p>{message}</p>

            <div className="teacher-confirm-actions">
              <button
                type="button"
                className="teacher-confirm-yes"
                onClick={() => {
                  toast.dismiss(t.id);
                  onConfirm();
                }}
              >
                Confirm
              </button>

              <button
                type="button"
                className="teacher-confirm-no"
                onClick={() => toast.dismiss(t.id)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ),
      {
        duration: Infinity,
        position: "top-center",
      }
    );
  };

  // =====================================================
  // GET BANNER URL
  // =====================================================

  const getBannerUrl = (banner) => {
    if (!banner) {
      return "/default-event-banner.jpg";
    }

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

  // =====================================================
  // LOAD USER
  // =====================================================

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      navigate("/signin");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);

      if (parsedUser.role !== "teacher") {
        navigate("/");
        return;
      }

      setUser(parsedUser);
      fetchEvents();
    } catch (error) {
      console.error("User error:", error);

      localStorage.removeItem("user");
      localStorage.removeItem("token");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("authToken");

      navigate("/signin");
    }
  }, [navigate]);

  // =====================================================
  // FETCH TEACHER EVENTS
  // =====================================================

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/teacher`,
        {
          method: "GET",
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const responseText = await response.text();

      let data;

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch {
        throw new Error(
          `Invalid server response. Status: ${response.status}`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch teacher events."
        );
      }

      let teacherEvents = [];

      if (Array.isArray(data)) {
        teacherEvents = data;
      } else if (Array.isArray(data.events)) {
        teacherEvents = data.events;
      }

      teacherEvents.sort((a, b) => {
        return new Date(a.date) - new Date(b.date);
      });

      setEvents(teacherEvents);
    } catch (error) {
      console.error("Fetch events error:", error);

      setError(
        error.message || "Unable to load teacher events."
      );

      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // DELETE EVENT
  // =====================================================

  const handleDelete = (eventId) => {
    if (!eventId) {
      toast.error("Event ID is missing.");
      return;
    }

    confirmWithToast(
      "Are you sure you want to delete this event?",
      () => deleteEvent(eventId)
    );
  };

  const deleteEvent = async (eventId) => {
    try {
      setDeletingEventId(eventId);

      const response = await fetch(
        `${API_URL}/${eventId}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const responseText = await response.text();

      let data;

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch {
        throw new Error("Invalid server response.");
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete event."
        );
      }

      setEvents((previousEvents) =>
        previousEvents.filter(
          (event) => (event._id || event.id) !== eventId
        )
      );

      toast.success("Event deleted successfully!");
    } catch (error) {
      console.error("Delete event error:", error);

      toast.error(
        error.message || "Failed to delete event."
      );
    } finally {
      setDeletingEventId(null);
    }
  };

  // =====================================================
  // CHECK EVENT DATE
  // =====================================================

  const isEventDatePassed = (date) => {
    if (!date) return false;

    const eventDate = new Date(date);

    if (isNaN(eventDate.getTime())) {
      return false;
    }

    eventDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return eventDate < today;
  };

  // =====================================================
  // COMPLETE EVENT
  // =====================================================

  const handleCompleteEvent = (eventId) => {
    if (!eventId) {
      toast.error("Event ID is missing.");
      return;
    }

    confirmWithToast(
      "Mark this event as completed? You can then manage results and certificates.",
      () => completeEvent(eventId)
    );
  };

  const completeEvent = async (eventId) => {
    try {
      setCompletingEventId(eventId);

      const response = await fetch(
        `${API_URL}/${eventId}/complete`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const responseText = await response.text();

      let data;

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch {
        throw new Error("Invalid server response.");
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to complete event."
        );
      }

      setEvents((previousEvents) =>
        previousEvents.map((event) =>
          (event._id || event.id) === eventId
            ? {
                ...event,
                isCompleted: true,
                completedAt:
                  data.event?.completedAt || new Date(),
              }
            : event
        )
      );

      toast.success(
        "Event completed successfully!"
      );
    } catch (error) {
      console.error("Complete event error:", error);

      toast.error(
        error.message || "Failed to complete event."
      );
    } finally {
      setCompletingEventId(null);
    }
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (date) => {
    if (!date) return "N/A";

    const formattedDate = new Date(date);

    if (isNaN(formattedDate.getTime())) {
      return "Invalid date";
    }

    return formattedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // =====================================================
  // GET DATE KEY
  // =====================================================

  const getDateKey = (date) => {
    if (!date) return "No Date";

    const formattedDate = new Date(date);

    if (isNaN(formattedDate.getTime())) {
      return "No Date";
    }

    return formattedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // =====================================================
  // GROUP EVENTS BY DATE
  // =====================================================

  const groupedEvents = events.reduce(
    (groups, event) => {
      const dateKey = getDateKey(event.date);

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }

      groups[dateKey].push(event);

      return groups;
    },
    {}
  );

  // =====================================================
  // LOADING USER
  // =====================================================

  if (!user) {
    return (
      <div className="dashboard-loading">
        Loading...
      </div>
    );
  }

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalEvents = events.length;

  const pendingEvents = events.filter(
    (event) => event.status === "pending"
  ).length;

  const approvedEvents = events.filter(
    (event) => event.status === "approved"
  ).length;

  const rejectedEvents = events.filter(
    (event) => event.status === "rejected"
  ).length;

  const upcomingEvents = events.filter((event) => {
    if (!event.date) return false;

    return new Date(event.date) >= new Date();
  }).length;

  const totalParticipants = events.reduce(
    (total, event) =>
      total + Number(event.capacity || 0),
    0
  );

  const completedEvents = events.filter(
    (event) => event.isCompleted
  ).length;

  // =====================================================
  // DASHBOARD
  // =====================================================

  return (
    <div className="teacher-dashboard">

      {/* DASHBOARD HEADER */}

      <div className="dashboard-header">
        <div className="dashboard-welcome">
          <span className="dashboard-label">
            TEACHER DASHBOARD
          </span>

          <h1>
            Welcome, {user.name || "Teacher"} 
          </h1>

          <p>
            {user.department || "Teacher"}
          </p>
        </div>

        <button
          className="create-event-btn"
          onClick={() => navigate("/events/create")}
        >
          <span>+</span>
          Create Event
        </button>
      </div>

      {/* STATISTICS */}

      <div className="dashboard-stats">

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Total Events</span>
            <strong>{totalEvents}</strong>
          </div>
          <div className="stat-icon"><FaCalendarDays /></div>
        </div>

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Pending</span>
            <strong>{pendingEvents}</strong>
          </div>
          <div className="stat-icon">⏳</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Approved</span>
            <strong>{approvedEvents}</strong>
          </div>
          <div className="stat-icon"><FaCheck /></div>
        </div>

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Rejected</span>
            <strong>{rejectedEvents}</strong>
          </div>
          <div className="stat-icon">×</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Upcoming</span>
            <strong>{upcomingEvents}</strong>
          </div>
          <div className="stat-icon"><FaRocket /></div>
        </div>

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Capacity</span>
            <strong>{totalParticipants}</strong>
          </div>
          <div className="stat-icon"><FaUsers /></div>
        </div>

        <div className="stat-card">
          <div className="stat-card-content">
            <span className="stat-title">Completed</span>
            <strong>{completedEvents}</strong>
          </div>
          <div className="stat-icon"><FaTrophy /></div>
        </div>

      </div>

      {/* MY EVENTS */}

      <section className="my-events">

        {/* SECTION HEADER */}

        <div className="section-header">
          <div>
            <span className="section-label">
              EVENT MANAGEMENT
            </span>

            <h2>My Events</h2>

            <p>
              Manage your events, check approval status,
              enter results and issue certificates.
            </p>
          </div>

          <button
            className="section-create-btn"
            onClick={() => navigate("/events/create")}
          >
            <span>+</span>
            Create Event
          </button>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="loading-events">
            <div className="loading-spinner"></div>
            <p>Loading your events...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="error-events">
            <div className="error-icon">!</div>

            <div>
              <h3>Unable to load events</h3>
              <p>{error}</p>
            </div>

            <button onClick={fetchEvents}>
              Try Again
            </button>
          </div>
        )}

        {/* NO EVENTS */}

        {!loading && !error && events.length === 0 && (
          <div className="empty-events">
            <div className="empty-events-icon"><FaCalendarDays /></div>

            <h3>No events yet</h3>

            <p>
              You have not created any events yet.
              Start by creating your first event.
            </p>

            <button
              onClick={() => navigate("/events/create")}
            >
              Create Your First Event
            </button>
          </div>
        )}

        {/* EVENTS */}

        {!loading && !error && events.length > 0 && (
          <div className="events-by-date">

            {Object.entries(groupedEvents).map(
              ([date, dateEvents]) => (
                <div
                  className="event-date-group"
                  key={date}
                >

                  {/* DATE HEADER */}

                  <div className="event-date-title">
                    <div className="date-heading">
                      <span className="date-label">
                        EVENT DATE
                      </span>

                      <h3>{date}</h3>
                    </div>

                    <span className="event-count">
                      {dateEvents.length}{" "}
                      {dateEvents.length === 1
                        ? "Event"
                        : "Events"}
                    </span>
                  </div>

                  {/* EVENT CARDS */}

                  <div className="events-grid">

                    {dateEvents.map((event) => {
                      const eventId = event._id || event.id;
                      const status = event.status || "pending";
                      const isCompleted = event.isCompleted === true;

                      return (
                        <article
                          className="teacher-event-card"
                          key={eventId}
                        >

                          {/* EVENT BANNER */}

                          <div className="event-card-banner">
                            <img
                              src={getBannerUrl(event.banner)}
                              alt={event.title || "Event banner"}
                              onError={(e) => {
                                e.currentTarget.src =
                                  "/default-event-banner.jpg";
                              }}
                            />

                            <span
                              className={`banner-status status-${status}`}
                            >
                              <span className="status-dot"></span>

                              {status.charAt(0).toUpperCase() +
                                status.slice(1)}
                            </span>

                            {isCompleted && (
                              <span className="event-completed-badge">
                                <FaCheck /> Completed
                              </span>
                            )}
                          </div>

                          {/* EVENT INFORMATION */}

                          <div className="event-card-top">
                            <div className="event-title-area">
                              <span className="event-label">
                                EVENT
                              </span>

                              <h3>
                                {event.title || "Untitled Event"}
                              </h3>

                              <p>
                                {event.description
                                  ? event.description.length > 90
                                    ? event.description.substring(0, 90) + "..."
                                    : event.description
                                  : "No description"}
                              </p>
                            </div>
                          </div>

                          {/* EVENT DETAILS */}

                          <div className="event-details">

                            <div className="event-detail">
                              <span>Category</span>
                              <strong>
                                <span className="category-badge">
                                  {event.category || "General"}
                                </span>
                              </strong>
                            </div>

                            <div className="event-detail">
                              <span>Date</span>
                              <strong>{formatDate(event.date)}</strong>
                            </div>

                            <div className="event-detail">
                              <span>Time</span>
                              <strong>
                                {event.time || "Not specified"}
                              </strong>
                            </div>

                            <div className="event-detail">
                              <span>Location</span>
                              <strong>
                                {event.location || "Not specified"}
                              </strong>
                            </div>

                            <div className="event-detail">
                              <span>Capacity</span>
                              <strong>{event.capacity || 0}</strong>
                            </div>

                          </div>

                          {/* EXISTING EVENT ACTIONS */}

                          <div className="event-actions">

                            <button
                              type="button"
                              className="view-btn"
                              onClick={() =>
                                navigate(`/user/events/${eventId}`)
                              }
                            >
                              View
                            </button>

                            <button
                              type="button"
                              className="update-btn"
                              onClick={() =>
                                navigate(`/events/update/${eventId}`)
                              }
                            >
                              Update
                            </button>

                            <button
                              type="button"
                              className="delete-btn"
                              disabled={deletingEventId === eventId}
                              onClick={() => handleDelete(eventId)}
                            >
                              {deletingEventId === eventId
                                ? "Deleting..."
                                : "Delete"}
                            </button>

                            <button
                              type="button"
                              className="participants-btn"
                              onClick={() =>
                                navigate(`/viewparticipants/${eventId}`)
                              }
                            >
                              View Participants
                            </button>

                            {/* COMPLETE EVENT */}

                            {status === "approved" &&
                              !isCompleted &&
                              isEventDatePassed(event.date) && (
                                <button
                                  type="button"
                                  className="complete-event-btn"
                                  disabled={
                                    completingEventId === eventId
                                  }
                                  onClick={() =>
                                    handleCompleteEvent(eventId)
                                  }
                                >
                                  {completingEventId === eventId
                                    ? "Completing..."
                                    : <><FaCheck /> Complete Event</>}
                                </button>
                              )}

                          </div>

                          {/* RESULTS AND CERTIFICATES */}

                          {isCompleted && (
                            <div className="results-management-section">

                              <div className="results-management-info">
                                <span className="results-trophy-icon">
                                  <FaTrophy />
                                </span>

                                <div>
                                  <h4>Results & Certificates</h4>

                                  <p>
                                    Assign winners and manage student
                                    certificates.
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="results-management-btn"
                                onClick={() =>
                                  navigate(
                                    `/teacher/event-results/${eventId}`
                                  )
                                }
                              >
                                Manage Results
                                <span>→</span>
                              </button>

                            </div>
                          )}

                        </article>
                      );
                    })}

                  </div>
                </div>
              )
            )}

          </div>
        )}

      </section>
    </div>
  );
};

export default TeacherDashboard;
