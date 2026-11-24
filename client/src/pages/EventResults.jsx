
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaCalendarDays, FaLocationDot, FaScroll, FaTag, FaTrophy, FaUsers } from "react-icons/fa6";


const API_URL = "http://localhost:8000/api/v1";
const SERVER_URL = "http://localhost:8000";

const EventResults = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [removingId, setRemovingId] = useState("");

  // =====================================================
  // AUTHENTICATION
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
    } catch {
      return "";
    }
  };

  const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  });

  // =====================================================
  // API RESPONSE HANDLER
  // =====================================================

  const readResponse = async (response) => {
    const text = await response.text();

    let data = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error("Server returned an invalid response.");
    }

    if (!response.ok) {
      throw new Error(
        data.message || "Something went wrong."
      );
    }

    return data;
  };

  // =====================================================
  // FETCH EVENT AND ELIGIBLE STUDENTS
  // =====================================================

  const fetchResults = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const storedUser = localStorage.getItem("user");

      if (!storedUser) {
        navigate("/signin");
        return;
      }

      const user = JSON.parse(storedUser);

      if (user.role !== "teacher") {
        navigate("/");
        return;
      }

      if (!getToken()) {
        navigate("/signin");
        return;
      }

      // Fetch event information
      const eventResponse = await fetch(
        `${API_URL}/events/${eventId}`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const eventData = await readResponse(eventResponse);

      setEvent(
        eventData.event ||
        eventData.data ||
        eventData
      );

      // Fetch eligible students
      const studentsResponse = await fetch(
        `${API_URL}/results/${eventId}/students`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const studentsData = await readResponse(
        studentsResponse
      );

      const studentList =
        studentsData.students ||
        studentsData.data ||
        [];

      setStudents(
        Array.isArray(studentList)
          ? studentList
          : []
      );
    } catch (err) {
      console.error("Fetch results error:", err);

      setError(
        err.message || "Unable to load event results."
      );

      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [eventId, navigate]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // =====================================================
  // STUDENT INFORMATION HELPERS
  // =====================================================

  const getStudent = (row) => {
    return (
      row.student ||
      row.studentId ||
      row.user ||
      row
    );
  };

  const getStudentId = (row) => {
    const student = getStudent(row);

    return (
      student?._id ||
      student?.id ||
      (typeof row.studentId === "string"
        ? row.studentId
        : null) ||
      row.userId ||
      ""
    );
  };

  const getStudentName = (row) => {
    const student = getStudent(row);

    return student?.name || "Student";
  };

  const getStudentEmail = (row) => {
    const student = getStudent(row);

    return student?.email || "Not available";
  };

  const getStudentNumber = (row) => {
    const student = getStudent(row);

    return (
      student?.studentId ||
      student?.rollNumber ||
      "Not available"
    );
  };

  const getExistingResult = (row) => {
    return (
      row.result ||
      row.eventResult ||
      row
    );
  };

  const getPosition = (row) => {
    return (
      getExistingResult(row)?.position || ""
    );
  };

  const getScore = (row) => {
    return (
      getExistingResult(row)?.score ?? ""
    );
  };

  const getRemarks = (row) => {
    return (
      getExistingResult(row)?.remarks || ""
    );
  };

  // =====================================================
  // ASSIGN RESULT
  // =====================================================

  const handleAssignResult = async (row) => {
    const studentId = getStudentId(row);

    if (!studentId) {
      toast.error("Student ID is missing.");
      return;
    }

    const position = getPosition(row);

    if (!position) {
      toast.error("Please select a position.");
      return;
    }

    const scoreValue = getScore(row);

    if (
      scoreValue !== "" &&
      (
        !Number.isFinite(Number(scoreValue)) ||
        Number(scoreValue) < 0
      )
    ) {
      toast.error("Please enter a valid score.");
      return;
    }

    const remarks = getRemarks(row);

    try {
      setSavingId(studentId);

      const body = {
        studentId,
        position,
        remarks,
      };

      if (scoreValue !== "") {
        body.score = Number(scoreValue);
      }

      const response = await fetch(
        `${API_URL}/results/${eventId}/assign`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          credentials: "include",
          body: JSON.stringify(body),
        }
      );

      const data = await readResponse(response);

      toast.success(
        data.message || "Student result saved successfully!"
      );

      await fetchResults();
    } catch (err) {
      console.error("Assign result error:", err);

      toast.error(
        err.message || "Unable to save student result."
      );
    } finally {
      setSavingId("");
    }
  };

  // =====================================================
  // REMOVE RESULT
  // =====================================================

  const handleRemoveResult = async (row) => {
    const studentId = getStudentId(row);

    if (!studentId) {
      toast.error("Student ID is missing.");
      return;
    }

    const confirmRemove = window.confirm(
      "Are you sure you want to remove this student's result?"
    );

    if (!confirmRemove) return;

    try {
      setRemovingId(studentId);

      const response = await fetch(
        `${API_URL}/results/${eventId}/${studentId}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const data = await readResponse(response);

      toast.success(
        data.message || "Result removed successfully."
      );

      await fetchResults();
    } catch (err) {
      console.error("Remove result error:", err);

      toast.error(
        err.message || "Unable to remove result."
      );
    } finally {
      setRemovingId("");
    }
  };

  // =====================================================
  // UPDATE ROW FIELD
  // =====================================================

  const updateStudentField = (
    studentId,
    field,
    value
  ) => {
    setStudents((previous) =>
      previous.map((row) => {
        if (getStudentId(row) !== studentId) {
          return row;
        }

        const currentResult = getExistingResult(row);

        return {
          ...row,
          result: {
            ...currentResult,
            [field]: value,
          },
        };
      })
    );
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (date) => {
    if (!date) return "Date not available";

    const value = new Date(date);

    if (isNaN(value.getTime())) {
      return "Invalid date";
    }

    return value.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // =====================================================
  // EVENT BANNER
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

    return banner.startsWith("/")
      ? `${SERVER_URL}${banner}`
      : `${SERVER_URL}/${banner}`;
  };

  // =====================================================
  // STATISTICS
  // =====================================================

  const firstPosition = students.filter(
    (row) => getPosition(row) === "first"
  ).length;

  const secondPosition = students.filter(
    (row) => getPosition(row) === "second"
  ).length;

  const thirdPosition = students.filter(
    (row) => getPosition(row) === "third"
  ).length;

  const participationCount = students.filter(
    (row) => !getPosition(row)
  ).length;

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="results-loading">
        <div className="results-spinner"></div>
        <p>Loading event results...</p>
      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (error && !event) {
    return (
      <div className="results-error-page">
        <h2>Unable to load results</h2>
        <p>{error}</p>

        <button onClick={fetchResults}>
          Try Again
        </button>

        <button onClick={() => navigate("/teacher/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  // =====================================================
  // MAIN PAGE
  // =====================================================

  return (
    <div className="event-results-page">

      {/* PAGE HEADER */}

      <div className="results-page-header">
        <div>
          <span className="results-eyebrow">
            KMV EVENTHUB · EVENT MANAGEMENT
          </span>

          <h1>Event Results</h1>

          <p>
            Manage student positions and certificate eligibility.
          </p>
        </div>

        <button
          className="results-back-btn"
          onClick={() => navigate("/teacher/dashboard")}
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* EVENT INFORMATION */}

      {event && (
        <section className="results-event-card">

          <div className="results-event-image">
            <img
              src={getBannerUrl(event.banner)}
              alt={event.title || "Event"}
              onError={(e) => {
                e.currentTarget.src =
                  "/default-event-banner.jpg";
              }}
            />
          </div>

          <div className="results-event-info">
            <span className="results-event-label">
              SELECTED EVENT
            </span>

            <h2>{event.title || "Event"}</h2>

            <p>
              {event.description || "No description available."}
            </p>

            <div className="results-event-meta">
              <span><FaCalendarDays /> {formatDate(event.date)}</span>
              <span><FaLocationDot /> {event.location || "Not specified"}</span>
              <span><FaTag /> {event.category || "General"}</span>
            </div>

            <div className="results-event-status">
              <span className={event.isCompleted ? "completed" : "not-completed"}>
                {event.isCompleted
                  ? "Event Completed"
                  : "Event Not Completed"}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* STATISTICS */}

      <section className="results-statistics">

        <div className="results-stat-card">
          <span>Eligible Students</span>
          <strong>{students.length}</strong>
          <small>Attendance verified</small>
        </div>

        <div className="results-stat-card first-stat">
          <span>First Position</span>
          <strong>{firstPosition}</strong>
          <small>1st place</small>
        </div>

        <div className="results-stat-card second-stat">
          <span>Second Position</span>
          <strong>{secondPosition}</strong>
          <small>2nd place</small>
        </div>

        <div className="results-stat-card third-stat">
          <span>Third Position</span>
          <strong>{thirdPosition}</strong>
          <small>3rd place</small>
        </div>

        <div className="results-stat-card participation-stat">
          <span>Participation</span>
          <strong>{participationCount}</strong>
          <small>No winning position assigned</small>
        </div>

      </section>

      {/* INFORMATION */}

      <div className="results-information">
        <span>ℹ️</span>

        <p>
          Students with verified attendance are eligible for
          participation certificates. Students assigned 1st,
          2nd or 3rd position will receive achievement
          certificates.
        </p>
      </div>

      {/* STUDENT RESULTS */}

      <section className="eligible-students-section">

        <div className="eligible-section-header">
          <div>
            <span className="results-eyebrow">
              CERTIFICATE MANAGEMENT
            </span>

            <h2>Eligible Students</h2>

            <p>
              Assign positions to students who attended this event.
            </p>
          </div>

          <button
            className="results-refresh-btn"
            onClick={fetchResults}
          >
            ↻ Refresh
          </button>
        </div>

        {students.length === 0 ? (
          <div className="results-empty-state">
            <div><FaUsers /></div>
            <h3>No Eligible Students Found</h3>
            <p>
              Students will appear here after their attendance
              has been marked for this event.
            </p>
          </div>
        ) : (
          <div className="eligible-students-list">

            {students.map((row, index) => {
              const studentId = getStudentId(row);
              const position = getPosition(row);

              const isSaving = savingId === studentId;
              const isRemoving = removingId === studentId;

              return (
                <article
                  className="eligible-student-card"
                  key={studentId || index}
                >

                  {/* STUDENT DETAILS */}

                  <div className="eligible-student-profile">

                    <div className="student-avatar">
                      {getStudentName(row)
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="student-basic-info">
                      <h3>{getStudentName(row)}</h3>

                      <p>{getStudentEmail(row)}</p>

                      <span>
                        Student ID: {getStudentNumber(row)}
                      </span>
                    </div>

                  </div>

                  {/* RESULT FORM */}

                  <div className="student-result-form">

                    <div className="result-form-field">
                      <label>Position</label>

                      <select
                        value={position}
                        onChange={(e) =>
                          updateStudentField(
                            studentId,
                            "position",
                            e.target.value
                          )
                        }
                      >
                        <option value="">
                          Participation
                        </option>

                        <option value="first">
                          1st Position
                        </option>

                        <option value="second">
                          2nd Position
                        </option>

                        <option value="third">
                          3rd Position
                        </option>
                      </select>
                    </div>

                    <div className="result-form-field">
                      <label>Score (Optional)</label>

                      <input
                        type="number"
                        min="0"
                        placeholder="Enter score"
                        value={getScore(row)}
                        onChange={(e) =>
                          updateStudentField(
                            studentId,
                            "score",
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="result-form-field remarks-field">
                      <label>Remarks (Optional)</label>

                      <input
                        type="text"
                        placeholder="Enter remarks"
                        value={getRemarks(row)}
                        onChange={(e) =>
                          updateStudentField(
                            studentId,
                            "remarks",
                            e.target.value
                          )
                        }
                      />
                    </div>

                  </div>

                  {/* CERTIFICATE TYPE */}

                  <div className="student-certificate-status">

                    {position ? (
                      <span className="achievement-certificate">
                        <FaTrophy /> Achievement Certificate
                      </span>
                    ) : (
                      <span className="participation-certificate">
                        <FaScroll /> Participation Certificate
                      </span>
                    )}

                  </div>

                  {/* ACTIONS */}

                  <div className="student-result-actions">

                    <button
                      type="button"
                      className="save-result-btn"
                      disabled={isSaving || isRemoving}
                      onClick={() => handleAssignResult(row)}
                    >
                      {isSaving
                        ? "Saving..."
                        : "Save Result"}
                    </button>

                    {position && (
                      <button
                        type="button"
                        className="remove-result-btn"
                        disabled={isSaving || isRemoving}
                        onClick={() => handleRemoveResult(row)}
                      >
                        {isRemoving
                          ? "Removing..."
                          : "Remove Result"}
                      </button>
                    )}

                  </div>

                </article>
              );
            })}

          </div>
        )}

      </section>

    </div>
  );
};

export default EventResults;
