import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBuildingColumns, FaCalendarDays, FaClock, FaLocationDot, FaUsers } from "react-icons/fa6";

const EVENT_API =
  "http://localhost:8000/api/v1/events";

const REGISTRATION_API =
  "http://localhost:8000/api/v1/registrations";

// =====================================================
// VIEW PARTICIPANTS
// =====================================================

const ViewParticipants = () => {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [participants, setParticipants] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================================
  // GET TOKEN
  // =====================================================

  const getToken = () => {
    try {
      const storedUser =
        localStorage.getItem("user");

      let parsedUser = null;

      if (storedUser) {
        parsedUser = JSON.parse(storedUser);
      }

      return (
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("authToken") ||
        parsedUser?.token ||
        parsedUser?.accessToken ||
        ""
      );
    } catch (error) {
      console.error(
        "Token error:",
        error
      );

      return "";
    }
  };

  // =====================================================
  // FETCH TEACHER EVENTS
  // =====================================================

  const fetchTeacherEvents = async () => {
    const token = getToken();

    if (!token) {
      throw new Error(
        "Authentication token is missing. Please sign in again."
      );
    }

    const response = await fetch(
      `${EVENT_API}/teacher`,
      {
        method: "GET",

        headers: {
          "Content-Type":
            "application/json",

          Authorization:
            `Bearer ${token}`,
        },

        credentials: "include",
      }
    );

    const responseText =
      await response.text();

    let data = {};

    try {
      data = responseText
        ? JSON.parse(responseText)
        : {};
    } catch (error) {
      throw new Error(
        "Server returned an invalid events response."
      );
    }

    console.log(
      "Teacher Events Response:",
      data
    );

    if (!response.ok) {
      throw new Error(
        data.message ||
          "Unable to fetch teacher events."
      );
    }

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data.events)) {
      return data.events;
    }

    if (Array.isArray(data.data)) {
      return data.data;
    }

    if (
      Array.isArray(
        data.data?.events
      )
    ) {
      return data.data.events;
    }

    return [];
  };

  // =====================================================
  // FETCH PARTICIPANTS FOR ONE EVENT
  // =====================================================

  const fetchEventParticipants = async (
    event,
    token
  ) => {
    try {
      const eventId =
        event?._id;

      if (!eventId) {
        return [];
      }

      const requestUrl =
        `${REGISTRATION_API}/event/${eventId}/participants`;

      console.log(
        "Fetching participants:",
        requestUrl
      );

      const response = await fetch(
        requestUrl,
        {
          method: "GET",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`,
          },

          credentials: "include",
        }
      );

      const responseText =
        await response.text();

      let data = {};

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch (error) {
        console.error(
          "Participant JSON parse error:",
          error
        );

        return [];
      }

      console.log(
        `Participants for ${event.title}:`,
        data
      );

      if (!response.ok) {
        console.error(
          `Unable to fetch participants for ${event.title}:`,
          data.message
        );

        return [];
      }

      const participantList =
        Array.isArray(
          data.participants
        )
          ? data.participants
          : [];

      return participantList.map(
        (participant) => ({
          ...participant,

          eventId:
            event._id,

          eventTitle:
            event.title ||
            "Untitled Event",

          eventDate:
            event.date,

          eventTime:
            event.time,

          eventLocation:
            event.location,

          eventBanner:
            event.banner,
        })
      );
    } catch (error) {
      console.error(
        `Participant fetch error for event ${event?._id}:`,
        error
      );

      return [];
    }
  };

  // =====================================================
  // FETCH ALL EVENTS + PARTICIPANTS
  // =====================================================

  const fetchAllParticipants = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error(
          "Authentication token is missing. Please sign in again."
        );
      }

      // -------------------------------------------------
      // STEP 1: GET TEACHER EVENTS
      // -------------------------------------------------

      const teacherEvents =
        await fetchTeacherEvents();

      console.log(
        "Teacher Events:",
        teacherEvents
      );

      setEvents(
        teacherEvents
      );

      // -------------------------------------------------
      // STEP 2: GET PARTICIPANTS
      // -------------------------------------------------

      const participantResults =
        await Promise.all(
          teacherEvents.map(
            (event) =>
              fetchEventParticipants(
                event,
                token
              )
          )
        );

      // -------------------------------------------------
      // STEP 3: COMBINE PARTICIPANTS
      // -------------------------------------------------

      const allParticipants =
        participantResults.flat();

      console.log(
        "ALL PARTICIPANTS:",
        allParticipants
      );

      setParticipants(
        allParticipants
      );
    } catch (error) {
      console.error(
        "VIEW ALL PARTICIPANTS ERROR:",
        error
      );

      setError(
        error.message ||
          "Unable to load participants."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // LOAD DATA
  // =====================================================

  useEffect(() => {
    fetchAllParticipants();
  }, []);

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (date) => {
    if (!date) {
      return "N/A";
    }

    const formattedDate =
      new Date(date);

    if (
      Number.isNaN(
        formattedDate.getTime()
      )
    ) {
      return "N/A";
    }

    return formattedDate.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // =====================================================
  // GET STUDENT
  // =====================================================

  const getStudent = (
    participant
  ) => {
    if (
      participant?.studentId &&
      typeof participant.studentId ===
        "object"
    ) {
      return participant.studentId;
    }

    if (
      participant?.student &&
      typeof participant.student ===
        "object"
    ) {
      return participant.student;
    }

    if (
      participant?.user &&
      typeof participant.user ===
        "object"
    ) {
      return participant.user;
    }

    return participant || {};
  };

  // =====================================================
  // GET PARTICIPANTS FOR SPECIFIC EVENT
  // =====================================================

  const getEventParticipants = (
    eventId
  ) => {
    return participants.filter(
      (participant) =>
        String(
          participant.eventId
        ) ===
        String(eventId)
    );
  };

  // =====================================================
  // TOTAL PARTICIPANTS
  // =====================================================

  const totalParticipants =
    participants.length;

  // =====================================================
  // LOADING SCREEN
  // =====================================================

  if (loading) {
    return (
      <div className="participants-page">

        <div className="participants-loading">

          <div className="loading-spinner">
          </div>

          <h3>
            Loading Participants
          </h3>

          <p>
            Please wait while we load
            participants from all your events.
          </p>

        </div>

      </div>
    );
  }

  // =====================================================
  // ERROR SCREEN
  // =====================================================

  if (error) {
    return (
      <div className="participants-page">

        <div className="participants-error">

          <div className="error-icon">
            !
          </div>

          <h2>
            Unable to Load Participants
          </h2>

          <p>
            {error}
          </p>

          <div className="error-actions">

            <button
              type="button"
              className="retry-btn"
              onClick={
                fetchAllParticipants
              }
            >
              Try Again
            </button>

            <button
              type="button"
              className="secondary-btn"
              onClick={() =>
                navigate(-1)
              }
            >
              Go Back
            </button>

          </div>

        </div>

      </div>
    );
  }

  // =====================================================
  // MAIN PAGE
  // =====================================================

  return (
    <div className="participants-page">

      {/* =================================================
          TOP PAGE HEADER
      ================================================= */}

      <div className="participants-top-section">

        <div className="participants-top-left">

          {/* BACK BUTTON */}

          <button
            type="button"
            className="participants-back-btn"
            onClick={() =>
              navigate(-1)
            }
          >
            <span>
              ←
            </span>

            Back to Dashboard
          </button>

          {/* PAGE LABEL */}

          <div className="participants-kicker">
            EVENT MANAGEMENT
          </div>

          {/* PAGE TITLE */}

          <h1>
            Event Participants
          </h1>

          <p>
            Manage and view students registered
            for the events created by you.
          </p>

        </div>

        {/* =================================================
            TOTAL PARTICIPANTS
        ================================================= */}

        <div className="participants-stat-card">

          <div className="participants-stat-icon">
            <FaUsers />
          </div>

          <div className="participants-stat-content">

            <span>
              TOTAL PARTICIPANTS
            </span>

            <strong>
              {totalParticipants}
            </strong>

            <small>
              Across all events
            </small>

          </div>

        </div>

      </div>

      {/* =================================================
          EVENTS HEADER
      ================================================= */}

      <div className="participants-events-header">

        <div>

          <span className="participants-section-label">
            YOUR EVENTS
          </span>

          <h2>
            Registration Overview
          </h2>

          <p>
            View all students registered
            for each of your events.
          </p>

        </div>

        {/* EVENTS COUNT */}

        <div className="events-count-badge">

          <strong>
            {events.length}
          </strong>

          <span>
            {events.length === 1
              ? "Event"
              : "Events"}
          </span>

        </div>

      </div>

      {/* =================================================
          EVENTS GRID
      ================================================= */}

      <div className="participants-events-grid">

        {events.length === 0 ? (

          /* =================================================
             NO EVENTS
          ================================================= */

          <div className="no-participants">

            <div className="empty-icon">
              <FaCalendarDays />
            </div>

            <h3>
              No Events Found
            </h3>

            <p>
              You have not created any events yet.
            </p>

            <button
              type="button"
              className="empty-back-btn"
              onClick={() =>
                navigate(
                  "/teacher/dashboard"
                )
              }
            >
              Back to Dashboard
            </button>

          </div>

        ) : (

          /* =================================================
             EVENT CARDS
          ================================================= */

          events.map(
            (
              event,
              eventIndex
            ) => {

              const eventParticipants =
                getEventParticipants(
                  event._id
                );

              return (
                <div
                  className="participant-event-card"
                  key={event._id}
                >

                  {/* =========================================
                      EVENT BANNER
                  ========================================= */}

                  <div className="participant-event-banner">

                    {event.banner ? (

                      <img
                        src={event.banner}
                        alt={
                          event.title ||
                          "Event Banner"
                        }
                      />

                    ) : (

                      <div className="participant-event-no-banner">

                        <span>
                          <FaCalendarDays />
                        </span>

                        <p>
                          Event Banner
                        </p>

                      </div>

                    )}

                    {/* EVENT NUMBER */}

                    <div className="participant-event-number">

                      {String(
                        eventIndex + 1
                      ).padStart(
                        2,
                        "0"
                      )}

                    </div>

                    {/* PARTICIPANT COUNT */}

                    <div className="participant-event-count">

                      <strong>
                        {
                          eventParticipants.length
                        }
                      </strong>

                      <span>
                        {
                          eventParticipants.length ===
                          1
                            ? "Participant"
                            : "Participants"
                        }
                      </span>

                    </div>

                  </div>

                  {/* =========================================
                      EVENT INFORMATION
                  ========================================= */}

                  <div className="participant-event-info">

                    <span className="participant-event-label">
                      EVENT{" "}
                      {eventIndex + 1}
                    </span>

                    <h2>
                      {
                        event.title ||
                        "Untitled Event"
                      }
                    </h2>

                    {/* EVENT DETAILS */}

                    <div className="participant-event-details">

                      {/* DATE */}

                      <div className="participant-detail-item">

                        <span className="detail-icon">
                          <FaCalendarDays />
                        </span>

                        <div>

                          <small>
                            Date
                          </small>

                          <strong>
                            {
                              formatDate(
                                event.date
                              )
                            }
                          </strong>

                        </div>

                      </div>

                      {/* TIME */}

                      {event.time && (

                        <div className="participant-detail-item">

                          <span className="detail-icon">
                            <FaClock />
                          </span>

                          <div>

                            <small>
                              Time
                            </small>

                            <strong>
                              {event.time}
                            </strong>

                          </div>

                        </div>

                      )}

                      {/* LOCATION */}

                      {event.location && (

                        <div className="participant-detail-item">

                          <span className="detail-icon">
                            <FaLocationDot />
                          </span>

                          <div>

                            <small>
                              Location
                            </small>

                            <strong>
                              {event.location}
                            </strong>

                          </div>

                        </div>

                      )}

                      {/* EVENT LEVEL */}

                      <div className="participant-detail-item">

                        <span className="detail-icon">
                          <FaBuildingColumns />
                        </span>

                        <div>

                          <small>
                            Event Level
                          </small>

                          <strong>
                            {event.eventLevel ===
                            "college"
                              ? "College Level"
                              : "Department Level"}
                          </strong>

                        </div>

                      </div>

                    </div>

                  </div>

                  {/* =========================================
                      PARTICIPANT LIST
                  ========================================= */}

                  <div className="participant-list-section">

                    {/* PARTICIPANT HEADER */}

                    <div className="participant-list-header">

                      <div>

                        <span>
                          REGISTERED STUDENTS
                        </span>

                        <h3>
                          Participants
                        </h3>

                      </div>

                      <div className="participant-list-total">

                        <strong>
                          {
                            eventParticipants.length
                          }
                        </strong>

                        <span>
                          Registered
                        </span>

                      </div>

                    </div>

                    {/* =========================================
                        NO PARTICIPANTS
                    ========================================= */}

                    {eventParticipants.length === 0 ? (

                      <div className="event-no-participants">

                        <div className="event-empty-icon">
                          <FaUsers />
                        </div>

                        <div>

                          <h3>
                            No Participants Yet
                          </h3>

                          <p>
                            No students have registered
                            for this event yet.
                          </p>

                        </div>

                      </div>

                    ) : (

                      /* =========================================
                         PARTICIPANTS TABLE
                      ========================================= */

                      <div className="participants-table-wrapper">

                        <table className="participants-table">

                          <thead>

                            <tr>

                              <th>
                                #
                              </th>

                              <th>
                                Student
                              </th>

                              <th>
                                Student ID
                              </th>

                              <th>
                                Email
                              </th>

                              <th>
                                Department
                              </th>

                              <th>
                                Status
                              </th>

                            </tr>

                          </thead>

                          <tbody>

                            {eventParticipants.map(
                              (
                                participant,
                                participantIndex
                              ) => {

                                const student =
                                  getStudent(
                                    participant
                                  );

                                const studentName =
                                  student?.name ||
                                  participant?.name ||
                                  "N/A";

                                const studentId =
                                  student?.studentId ||
                                  (
                                    typeof participant?.studentId ===
                                    "string"
                                      ? participant.studentId
                                      : "N/A"
                                  );

                                const studentEmail =
                                  student?.email ||
                                  participant?.email ||
                                  "N/A";

                                const department =
                                  student?.department ||
                                  participant?.department ||
                                  "N/A";

                                const status =
                                  participant?.status ||
                                  "registered";

                                return (
                                  <tr
                                    key={
                                      participant?._id ||
                                      `${event._id}-${participantIndex}`
                                    }
                                  >

                                    {/* NUMBER */}

                                    <td>

                                      <span className="serial-number">

                                        {
                                          participantIndex +
                                          1
                                        }

                                      </span>

                                    </td>

                                    {/* STUDENT */}

                                    <td>

                                      <div className="student-info">

                                        <div className="student-avatar">

                                          {
                                            studentName
                                              .charAt(
                                                0
                                              )
                                              .toUpperCase()
                                          }

                                        </div>

                                        <div>

                                          <strong>
                                            {
                                              studentName
                                            }
                                          </strong>

                                          <small>
                                            Student
                                          </small>

                                        </div>

                                      </div>

                                    </td>

                                    {/* STUDENT ID */}

                                    <td>

                                      <span className="student-id">

                                        {
                                          studentId
                                        }

                                      </span>

                                    </td>

                                    {/* EMAIL */}

                                    <td>

                                      <span className="student-email">

                                        {
                                          studentEmail
                                        }

                                      </span>

                                    </td>

                                    {/* DEPARTMENT */}

                                    <td>

                                      <span className="student-department">

                                        {
                                          department
                                        }

                                      </span>

                                    </td>

                                    {/* STATUS */}

                                    <td>

                                      <span
                                        className={`status-badge ${
                                          status ===
                                          "cancelled"
                                            ? "cancelled"
                                            : "registered"
                                        }`}
                                      >

                                        {
                                          status ===
                                          "cancelled"
                                            ? "Cancelled"
                                            : "Registered"
                                        }

                                      </span>

                                    </td>

                                  </tr>
                                );
                              }
                            )}

                          </tbody>

                        </table>

                      </div>

                    )}

                  </div>

                </div>
              );
            }
          )
        )}

      </div>

    </div>
  );
};

export default ViewParticipants;