
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaBuilding, FaCalendarDays, FaCheck, FaClock, FaEnvelope, FaLocationDot, FaTag, FaThumbtack, FaUser, FaUsers } from "react-icons/fa6";

const API_URL = "http://localhost:8000/api/v1/hod";
const SERVER_URL = "http://localhost:8000";

const HodEvents = () => {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // =====================================================
  // TOKEN
  // =====================================================

  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("authToken")
    );
  };

  // =====================================================
  // CONFIRMATION TOAST
  // =====================================================

  const confirmAction = (message) => {
    return new Promise((resolve) => {
      toast.custom(
        (t) => (
          <div
            style={{
              background: "#ffffff",
              padding: "18px",
              borderRadius: "14px",
              boxShadow: "0 8px 35px rgba(0,0,0,0.16)",
              border: "1px solid #e8e8e8",
              width: "340px",
              maxWidth: "90vw",
            }}
          >
            <div
              style={{
                fontWeight: "700",
                fontSize: "15px",
                color: "#49372E",
                marginBottom: "8px",
              }}
            >
              Confirm Action
            </div>

            <p
              style={{
                fontSize: "13px",
                color: "#666",
                marginBottom: "16px",
              }}
            >
              {message}
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
              }}
            >
              <button
                onClick={() => {
                  toast.dismiss(t.id);
                  resolve(false);
                }}
                style={{
                  padding: "8px 16px",
                  border: "1px solid #ddd",
                  borderRadius: "7px",
                  background: "#fff",
                  color: "#555",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                onClick={() => {
                  toast.dismiss(t.id);
                  resolve(true);
                }}
                style={{
                  padding: "8px 16px",
                  border: "none",
                  borderRadius: "7px",
                  background: "#315bb5",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        ),
        {
          duration: Infinity,
          position: "top-center",
        }
      );
    });
  };

  // =====================================================
  // CHECK HOD LOGIN
  // =====================================================

  useEffect(() => {
    const token = getToken();
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
      navigate("/signin");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);

      if (parsedUser.role?.toLowerCase() !== "hod") {
        navigate("/");
        return;
      }

      fetchEvents();
    } catch (err) {
      console.error("User data error:", err);

      localStorage.removeItem("user");
      localStorage.removeItem("token");

      navigate("/signin");
    }
  }, [navigate]);

  // =====================================================
  // FETCH EVENTS
  // =====================================================

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/events`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      console.log("HOD Events Response:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch events"
        );
      }

      let eventList = [];

      if (Array.isArray(data)) {
        eventList = data;
      } else if (Array.isArray(data.events)) {
        eventList = data.events;
      } else if (Array.isArray(data.data)) {
        eventList = data.data;
      } else if (Array.isArray(data.data?.events)) {
        eventList = data.data.events;
      }

      setEvents(eventList);
    } catch (err) {
      console.error("Fetch events error:", err);

      setError(err.message || "Unable to load events.");

      toast.error(
        err.message || "Unable to load events."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // VIEW EVENT DETAILS
  // =====================================================

  const handleView = (event) => {
    if (!event || !(event._id || event.id)) {
      toast.error("Event details not available.");
      return;
    }

    setSelectedEvent(event);
  };

  // =====================================================
  // CLOSE VIEW POPUP
  // =====================================================

  const closeView = () => {
    setSelectedEvent(null);
  };

  // =====================================================
  // APPROVE EVENT
  // =====================================================

  const handleApprove = async (eventId) => {
    if (!eventId || actionLoading) return;

    const confirmed = await confirmAction(
      "Are you sure you want to approve this event?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(eventId);

      const response = await fetch(
        `${API_URL}/events/${eventId}/approve`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to approve event"
        );
      }

      const updatedEvent = data.event || {};

      setEvents((prev) =>
        prev.map((event) =>
          (event._id || event.id) === eventId
            ? {
                ...event,
                ...updatedEvent,
                status: "approved",
              }
            : event
        )
      );

      setSelectedEvent((prev) =>
        prev && (prev._id || prev.id) === eventId
          ? {
              ...prev,
              ...updatedEvent,
              status: "approved",
            }
          : prev
      );

      toast.success(
        data.message || "Event approved successfully!"
      );
    } catch (err) {
      console.error("Approve event error:", err);

      toast.error(
        err.message || "Unable to approve event."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // =====================================================
  // REJECT EVENT
  // =====================================================

  const handleReject = async (eventId) => {
    if (!eventId || actionLoading) return;

    const confirmed = await confirmAction(
      "Are you sure you want to reject this event?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(eventId);

      const response = await fetch(
        `${API_URL}/events/${eventId}/reject`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to reject event"
        );
      }

      const updatedEvent = data.event || {};

      setEvents((prev) =>
        prev.map((event) =>
          (event._id || event.id) === eventId
            ? {
                ...event,
                ...updatedEvent,
                status: "rejected",
              }
            : event
        )
      );

      setSelectedEvent((prev) =>
        prev && (prev._id || prev.id) === eventId
          ? {
              ...prev,
              ...updatedEvent,
              status: "rejected",
            }
          : prev
      );

      toast.success(
        data.message || "Event rejected successfully!"
      );
    } catch (err) {
      console.error("Reject event error:", err);

      toast.error(
        err.message || "Unable to reject event."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      return "Not specified";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // =====================================================
  // EVENT STATUS
  // =====================================================

  const getStatus = (event) => {
    return (event?.status || "pending").toLowerCase();
  };

  // =====================================================
  // GET ORGANIZER / TEACHER NAME
  // =====================================================

  const getOrganizer = (event) => {
    return (
      event?.teacherName ||
      (typeof event?.organizer === "object"
        ? event.organizer?.name
        : "") ||
      event?.createdBy?.name ||
      event?.teacher?.name ||
      "Teacher name unavailable"
    );
  };

  // =====================================================
  // GET TEACHER EMAIL
  // =====================================================

  const getTeacherEmail = (event) => {
    return (
      event?.teacherEmail ||
      (typeof event?.organizer === "object"
        ? event.organizer?.email
        : "") ||
      event?.createdBy?.email ||
      event?.teacher?.email ||
      "Not available"
    );
  };

  // =====================================================
  // EVENT COUNTS
  // =====================================================

  const totalEvents = events.length;

  const pendingEvents = events.filter(
    (event) => getStatus(event) === "pending"
  ).length;

  const approvedEvents = events.filter(
    (event) => getStatus(event) === "approved"
  ).length;

  const rejectedEvents = events.filter(
    (event) => getStatus(event) === "rejected"
  ).length;

  // =====================================================
  // FILTER EVENTS
  // =====================================================

  const filteredEvents = events.filter((event) => {
    if (filter === "all") return true;

    return getStatus(event) === filter;
  });

  // =====================================================
  // JSX
  // =====================================================

  return (
    <div className="hod-events-page">

      {/* PAGE HEADER */}

      <div className="hod-events-header">
        <div>
          <span className="events-small-title">
            Event Management
          </span>

          <h1>Manage Events</h1>

          <p>
            Review and manage events created by teachers.
          </p>
        </div>

        <button
          className="refresh-events-btn"
          onClick={fetchEvents}
          disabled={loading}
        >
          ↻ {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* STATISTICS */}

      <div className="hod-event-stats">

        <button
          className={`hod-event-stat-card ${
            filter === "all" ? "active" : ""
          }`}
          onClick={() => setFilter("all")}
        >
          <div className="event-stat-icon total-icon">
            <FaCalendarDays />
          </div>

          <div>
            <span>Total Events</span>
            <h2>{totalEvents}</h2>
          </div>
        </button>

        <button
          className={`hod-event-stat-card ${
            filter === "pending" ? "active" : ""
          }`}
          onClick={() => setFilter("pending")}
        >
          <div className="event-stat-icon pending-icon">
            ⏱
          </div>

          <div>
            <span>Pending</span>
            <h2>{pendingEvents}</h2>
          </div>
        </button>

        <button
          className={`hod-event-stat-card ${
            filter === "approved" ? "active" : ""
          }`}
          onClick={() => setFilter("approved")}
        >
          <div className="event-stat-icon approved-icon">
            <FaCheck />
          </div>

          <div>
            <span>Approved</span>
            <h2>{approvedEvents}</h2>
          </div>
        </button>

        <button
          className={`hod-event-stat-card ${
            filter === "rejected" ? "active" : ""
          }`}
          onClick={() => setFilter("rejected")}
        >
          <div className="event-stat-icon rejected-icon">
            ×
          </div>

          <div>
            <span>Rejected</span>
            <h2>{rejectedEvents}</h2>
          </div>
        </button>

      </div>

      {/* EVENTS SECTION */}

      <section className="hod-events-section">

        <div className="events-section-header">
          <div>
            <h2>
              {filter === "all"
                ? "All Events"
                : `${
                    filter.charAt(0).toUpperCase() +
                    filter.slice(1)
                  } Events`}
            </h2>

            <p>
              {filteredEvents.length}{" "}
              {filteredEvents.length === 1
                ? "event"
                : "events"}{" "}
              found
            </p>
          </div>

          <select
            className="event-status-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Events</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* ERROR */}

        {error && (
          <div className="events-error-box">
            <div>
              <strong>Unable to load events</strong>
              <p>{error}</p>
            </div>

            <button onClick={fetchEvents}>
              Try Again
            </button>
          </div>
        )}

        {/* LOADING */}

        {loading && !error && (
          <div className="hod-no-events">
            <h3>Loading Events...</h3>
            <p>
              Please wait while we fetch event details.
            </p>
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading &&
          !error &&
          filteredEvents.length === 0 && (
            <div className="hod-no-events">
              <div className="no-event-icon">
                <FaCalendarDays />
              </div>

              <h3>No Events Found</h3>

              <p>
                There are currently no{" "}
                {filter === "all" ? "" : filter + " "}
                events available.
              </p>
            </div>
          )}

        {/* EVENT CARDS */}

        {!loading &&
          !error &&
          filteredEvents.length > 0 && (
            <div className="hod-events-grid">

              {filteredEvents.map((event) => {
                const eventId = event._id || event.id;
                const status = getStatus(event);

                return (
                  <div
                    className="hod-event-card"
                    key={eventId}
                  >

                    {/* CARD TOP */}

                    <div className="hod-event-card-top">
                      <span className="event-category">
                        {event.category || "General"}
                      </span>

                      <span
                        className={`hod-event-status status-${status}`}
                      >
                        <span className="status-dot"></span>
                        {status}
                      </span>
                    </div>

                    {/* TITLE */}

                    <h3 className="hod-event-title">
                      {event.title || "Untitled Event"}
                    </h3>

                    {/* DESCRIPTION */}

                    <p className="hod-event-description">
                      {event.description ||
                        "No description provided for this event."}
                    </p>

                    {/* EVENT INFORMATION */}

                    <div className="hod-event-info">

                      <div className="event-info-row">
                        <div className="event-info-icon">
                          <FaCalendarDays />
                        </div>

                        <div>
                          <span>Date</span>
                          <strong>
                            {formatDate(event.date)}
                          </strong>
                        </div>
                      </div>

                      <div className="event-info-row">
                        <div className="event-info-icon">
                          <FaClock />
                        </div>

                        <div>
                          <span>Time</span>
                          <strong>
                            {event.time || "Not specified"}
                          </strong>
                        </div>
                      </div>

                      <div className="event-info-row">
                        <div className="event-info-icon">
                          <FaLocationDot />
                        </div>

                        <div>
                          <span>Location</span>
                          <strong>
                            {event.location || "Not specified"}
                          </strong>
                        </div>
                      </div>

                      <div className="event-info-row">
                        <div className="event-info-icon">
                          <FaUsers />
                        </div>

                        <div>
                          <span>Capacity</span>
                          <strong>
                            {event.capacity || "Not specified"}
                          </strong>
                        </div>
                      </div>

                      {/* ACTUAL TEACHER NAME */}

                      <div className="event-info-row">
                        <div className="event-info-icon">
                          <FaUser />
                        </div>

                        <div>
                          <span>Created By</span>
                          <strong>
                            {getOrganizer(event)}
                          </strong>
                        </div>
                      </div>

                    </div>

                    {/* ACTION BUTTONS */}

                    <div className="hod-event-actions">

                      <button
                        className="view-event-btn"
                        onClick={() => handleView(event)}
                      >
                        View
                      </button>

                      <button
                        className="approve-event-btn"
                        disabled={
                          actionLoading === eventId ||
                          actionLoading !== null
                        }
                        onClick={() =>
                          handleApprove(eventId)
                        }
                      >
                        {actionLoading === eventId
                          ? "Processing..."
                          : "Approve"}
                      </button>

                      <button
                        className="reject-event-btn"
                        disabled={
                          actionLoading === eventId ||
                          actionLoading !== null
                        }
                        onClick={() =>
                          handleReject(eventId)
                        }
                      >
                        {actionLoading === eventId
                          ? "Processing..."
                          : "Reject"}
                      </button>

                    </div>

                  </div>
                );
              })}

            </div>
          )}

      </section>

      {/* =====================================================
          EVENT DETAILS POPUP
      ===================================================== */}

      {selectedEvent && (
        <div
          className="hod-event-modal-overlay"
          onClick={closeView}
        >
          <div
            className="hod-event-modal"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="hod-event-modal-header">
              <div>
                <span className="events-small-title">
                  EVENT INFORMATION
                </span>

                <h2>
                  {selectedEvent.title || "Event Details"}
                </h2>
              </div>

              <button
                className="hod-event-modal-close"
                onClick={closeView}
                aria-label="Close event details"
              >
                ×
              </button>
            </div>

            {/* CATEGORY AND STATUS */}

            <div className="hod-event-modal-badges">
              <span className="event-category">
                {selectedEvent.category || "General"}
              </span>

              <span
                className={`hod-event-status status-${getStatus(
                  selectedEvent
                )}`}
              >
                <span className="status-dot"></span>
                {getStatus(selectedEvent)}
              </span>
            </div>

            {/* EVENT BANNER */}

            {selectedEvent.banner && (
              <div className="hod-event-modal-banner">
                <img
                  src={
                    selectedEvent.banner.startsWith("http")
                      ? selectedEvent.banner
                      : `${SERVER_URL}${selectedEvent.banner}`
                  }
                  alt={
                    selectedEvent.title || "Event banner"
                  }
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            {/* DESCRIPTION */}

            <div className="hod-event-modal-description">
              <h3>About This Event</h3>

              <p>
                {selectedEvent.description ||
                  "No description provided."}
              </p>
            </div>

            {/* EVENT DETAILS GRID */}

            <div className="hod-event-modal-grid">

              <div className="hod-modal-detail">
                <span><FaCalendarDays /> Event Date</span>
                <strong>
                  {formatDate(selectedEvent.date)}
                </strong>
              </div>

              <div className="hod-modal-detail">
                <span><FaClock /> Event Time</span>
                <strong>
                  {selectedEvent.time || "Not specified"}
                </strong>
              </div>

              <div className="hod-modal-detail">
                <span><FaLocationDot /> Location</span>
                <strong>
                  {selectedEvent.location || "Not specified"}
                </strong>
              </div>

              <div className="hod-modal-detail">
                <span><FaUsers /> Capacity</span>
                <strong>
                  {selectedEvent.capacity || "Not specified"}
                </strong>
              </div>

              {/* TEACHER NAME */}

              <div className="hod-modal-detail">
                <span><FaUser /> Created By</span>
                <strong>
                  {getOrganizer(selectedEvent)}
                </strong>
              </div>

              {/* TEACHER EMAIL */}

              <div className="hod-modal-detail">
                <span><FaEnvelope /> Teacher Email</span>
                <strong>
                  {getTeacherEmail(selectedEvent)}
                </strong>
              </div>

              <div className="hod-modal-detail">
                <span><FaTag /> Event Level</span>
                <strong>
                  {selectedEvent.eventLevel || "Not specified"}
                </strong>
              </div>

              <div className="hod-modal-detail">
                <span><FaBuilding /> Department</span>
                <strong>
                  {selectedEvent.department?.name ||
                    selectedEvent.department ||
                    "Not specified"}
                </strong>
              </div>

              <div className="hod-modal-detail">
                <span><FaThumbtack /> Event Status</span>
                <strong>
                  {getStatus(selectedEvent)}
                </strong>
              </div>

            </div>

            {/* MODAL FOOTER */}

            <div className="hod-event-modal-footer">

              <button
                className="hod-modal-close-btn"
                onClick={closeView}
              >
                Close
              </button>

              {getStatus(selectedEvent) === "pending" && (
                <>
                  <button
                    className="approve-event-btn"
                    disabled={actionLoading !== null}
                    onClick={() =>
                      handleApprove(
                        selectedEvent._id || selectedEvent.id
                      )
                    }
                  >
                    {actionLoading ===
                    (selectedEvent._id || selectedEvent.id)
                      ? "Processing..."
                      : "Approve Event"}
                  </button>

                  <button
                    className="reject-event-btn"
                    disabled={actionLoading !== null}
                    onClick={() =>
                      handleReject(
                        selectedEvent._id || selectedEvent.id
                      )
                    }
                  >
                    {actionLoading ===
                    (selectedEvent._id || selectedEvent.id)
                      ? "Processing..."
                      : "Reject Event"}
                  </button>
                </>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default HodEvents;
