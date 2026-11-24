
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import toast from "react-hot-toast";
import { FaCalendarDays, FaCamera, FaCheck, FaUsers } from "react-icons/fa6";


const API_URL = "http://localhost:8000/api/v1/attendance";

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("accessToken") ||
  localStorage.getItem("authToken");

const MarkAttendance = () => {
  const navigate = useNavigate();

  const scannerRef = useRef(null);
  const processingRef = useRef(false);
  const processingTimerRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scannerRunning, setScannerRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const selectedEventData = events.find(
    (event) => String(event._id) === String(selectedEvent)
  );

  // =====================================================
  // API REQUEST HELPER
  // =====================================================

  const apiRequest = useCallback(
    async (url, options = {}) => {
      const token = getToken();

      if (!token) {
        navigate("/signin");
        throw new Error("Please sign in to continue.");
      }

      const response = await fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        navigate("/signin");
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to complete the request."
        );
      }

      return data;
    },
    [navigate]
  );

  // =====================================================
  // LOAD TEACHER'S EVENTS
  // =====================================================

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);

      const data = await apiRequest(
        `${API_URL}/teacher/events`
      );

      const eventList = data.events || [];

      setEvents(eventList);

      setSelectedEvent((current) => {
        if (
          current &&
          eventList.some(
            (event) => String(event._id) === String(current)
          )
        ) {
          return current;
        }

        return eventList[0]?._id || "";
      });
    } catch (error) {
      console.error("Load attendance events:", error);
      toast.error(error.message || "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  // =====================================================
  // LOAD REGISTERED STUDENTS
  // =====================================================

  const loadParticipants = useCallback(async () => {
    if (!selectedEvent) {
      setParticipants([]);
      return;
    }

    try {
      const data = await apiRequest(
        `${API_URL}/events/${selectedEvent}`
      );

      setParticipants(data.participants || []);

      setEvents((previous) =>
        previous.map((event) =>
          String(event._id) === String(selectedEvent)
            ? {
                ...event,
                registeredCount: data.count ?? 0,
                presentCount: data.presentCount ?? 0,
              }
            : event
        )
      );
    } catch (error) {
      console.error("Load participants:", error);
      toast.error(error.message || "Failed to load students.");
    }
  }, [apiRequest, selectedEvent]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  // =====================================================
  // STOP CAMERA
  // =====================================================

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;

    if (!scanner) {
      setScannerRunning(false);
      return;
    }

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }

      scanner.clear();
    } catch (error) {
      console.warn("Unable to stop scanner:", error);
    } finally {
      scannerRef.current = null;
      setScannerRunning(false);
      processingRef.current = false;
    }
  }, []);

  // Stop camera when leaving the page.
  useEffect(() => {
    return () => {
      if (processingTimerRef.current) {
        window.clearTimeout(processingTimerRef.current);
      }

      const scanner = scannerRef.current;

      if (scanner?.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, []);

  // =====================================================
  // PROCESS SCANNED QR
  // =====================================================

  const handleScan = useCallback(
    async (decodedText) => {
      if (processingRef.current || !selectedEvent) {
        return;
      }

      processingRef.current = true;
      setSaving(true);
      setLastResult(null);

      try {
        const data = await apiRequest(`${API_URL}/scan`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId: selectedEvent,
            qrData: decodedText,
          }),
        });

        setLastResult({
          success: true,
          message: data.message || "Attendance marked successfully.",
          student: data.student || null,
        });

        toast.success(
          data.message || "Attendance marked successfully."
        );

        await loadParticipants();
        await loadEvents();
      } catch (error) {
        console.error("QR attendance error:", error);

        setLastResult({
          success: false,
          message: error.message || "QR verification failed.",
          student: null,
        });

        toast.error(error.message || "QR verification failed.");
      } finally {
        setSaving(false);

        // Prevent the same visible QR from being processed repeatedly.
        processingTimerRef.current = window.setTimeout(() => {
          processingRef.current = false;
        }, 1500);
      }
    },
    [selectedEvent, apiRequest, loadParticipants, loadEvents]
  );

  // =====================================================
  // START CAMERA
  // =====================================================

  const startScanner = async () => {
    if (!selectedEvent) {
      toast.error("Please select an event first.");
      return;
    }

    if (!window.isSecureContext) {
      toast.error("Camera access requires HTTPS or localhost.");
      return;
    }

    try {
      await stopScanner();

      const scanner = new Html5Qrcode("mark-attendance-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          handleScan(decodedText);
        },
        () => {
          // Ignore frames that do not contain a readable QR code.
        }
      );

      setScannerRunning(true);
      toast.success("Camera started. Scan a student's QR code.");
    } catch (error) {
      console.error("Camera permission error:", error);

      try {
        const scanner = scannerRef.current;

        if (scanner?.isScanning) {
          await scanner.stop();
        }

        scanner?.clear();
      } catch {
        // Ignore scanner cleanup errors.
      }

      scannerRef.current = null;
      setScannerRunning(false);

      toast.error(
        "Camera unavailable. Allow camera permission in your browser settings."
      );
    }
  };

  // =====================================================
  // CHANGE EVENT
  // =====================================================

  const handleEventChange = async (e) => {
    await stopScanner();

    setLastResult(null);
    setSelectedEvent(e.target.value);
  };

  // =====================================================
  // STATISTICS
  // =====================================================

  const presentCount = participants.filter(
    (participant) =>
      participant.attendanceStatus === "present"
  ).length;

  const registeredCount =
    selectedEventData?.registeredCount ?? participants.length;

  const notMarkedCount = Math.max(
    0,
    registeredCount - presentCount
  );

  const attendancePercentage =
    registeredCount > 0
      ? Math.round((presentCount / registeredCount) * 100)
      : 0;

  // =====================================================
  // LOADING STATE
  // =====================================================

  if (loading) {
    return (
      <main className="mark-attendance-page">
        <div className="mark-attendance-loading">
          <div className="attendance-spinner" />
          <p>Loading your events...</p>
        </div>
      </main>
    );
  }

  // =====================================================
  // PAGE UI
  // =====================================================

  return (
    <main className="mark-attendance-page">
      <div className="mark-attendance-container">

        {/* HEADER */}

        <header className="mark-attendance-header">
          <div>
            <p className="mark-attendance-eyebrow">
              EVENTHUB • KMV
            </p>

            <h1>Mark Attendance</h1>

            <p className="mark-attendance-subtitle">
              Scan student registration QR codes to record attendance
              for your events.
            </p>
          </div>

          <button
            type="button"
            className="mark-attendance-secondary-btn"
            onClick={() => navigate("/teacher-dashboard")}
          >
            ← Teacher Dashboard
          </button>
        </header>

        {/* EVENT SELECTION */}

        <section className="mark-attendance-card">
          <div className="mark-attendance-card-heading">
            <div className="attendance-heading-icon">
              <span>01</span>
            </div>

            <div>
              <h2>Select Event</h2>
              <p>Choose an event created by your teacher account.</p>
            </div>
          </div>

          <label
            className="mark-attendance-label"
            htmlFor="attendance-event"
          >
            Your Department-Level Events
          </label>

          <select
            id="attendance-event"
            className="mark-attendance-select"
            value={selectedEvent}
            onChange={handleEventChange}
          >
            <option value="">Select an event</option>

            {events.map((event) => (
              <option key={event._id} value={event._id}>
                {event.title}
              </option>
            ))}
          </select>

          {!events.length && (
            <div className="attendance-empty-state">
              <span className="attendance-empty-icon"><FaCalendarDays /></span>
              <h3>No eligible events found</h3>
              <p>
                Events must belong to your teacher account and match
                the department-level event configuration.
              </p>

              <button
                type="button"
                className="mark-attendance-secondary-btn"
                onClick={loadEvents}
              >
                Refresh Events
              </button>
            </div>
          )}

          {selectedEventData && (
            <div className="attendance-selected-event">
              <div>
                <span>Selected event</span>
                <strong>{selectedEventData.title}</strong>
              </div>

              {selectedEventData.date && (
                <div>
                  <span>Event date</span>
                  <strong>
                    {new Date(
                      selectedEventData.date
                    ).toLocaleDateString()}
                  </strong>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ATTENDANCE STATISTICS */}

        {selectedEvent && (
          <section className="mark-attendance-stats">
            <div className="mark-attendance-stat-card">
              <div className="attendance-stat-icon blue"><FaUsers /></div>
              <span>Registered Students</span>
              <strong>{registeredCount}</strong>
            </div>

            <div className="mark-attendance-stat-card">
              <div className="attendance-stat-icon green"><FaCheck /></div>
              <span>Present</span>
              <strong>{presentCount}</strong>
            </div>

            <div className="mark-attendance-stat-card">
              <div className="attendance-stat-icon amber">◷</div>
              <span>Not Yet Marked</span>
              <strong>{notMarkedCount}</strong>
            </div>

            <div className="mark-attendance-stat-card">
              <div className="attendance-stat-icon navy">%</div>
              <span>Attendance Rate</span>
              <strong>{attendancePercentage}%</strong>
            </div>
          </section>
        )}

        {/* QR SCANNER */}

        <section className="mark-attendance-card">
          <div className="mark-attendance-card-heading">
            <div className="attendance-heading-icon">
              <span>02</span>
            </div>

            <div>
              <h2>Scan Student QR Code</h2>
              <p>
                Allow camera access to scan the student's existing
                event registration pass.
              </p>
            </div>
          </div>

          <div className="attendance-camera-notice">
            <span className="attendance-camera-notice-icon"><FaCamera /></span>

            <div>
              <strong>Camera permission required</strong>
              <p>
                Your browser will ask you to allow camera access when
                you start scanning.
              </p>
            </div>
          </div>

          <div className="attendance-camera-status">
            <span
              className={
                scannerRunning
                  ? "attendance-status-dot active"
                  : "attendance-status-dot"
              }
            />

            {scannerRunning ? "Camera is active" : "Camera is turned off"}
          </div>

          <div
            id="mark-attendance-reader"
            className="mark-attendance-reader"
          />

          <div className="mark-attendance-camera-actions">
            {!scannerRunning ? (
              <button
                type="button"
                className="mark-attendance-primary-btn"
                onClick={startScanner}
                disabled={!selectedEvent || saving}
              >
                <span><FaCamera /></span> Allow Camera & Start
              </button>
            ) : (
              <button
                type="button"
                className="mark-attendance-stop-btn"
                onClick={stopScanner}
              >
                Stop Camera
              </button>
            )}

            <button
              type="button"
              className="mark-attendance-secondary-btn"
              onClick={loadParticipants}
              disabled={!selectedEvent || saving}
            >
              ↻ Refresh Attendance
            </button>
          </div>

          {saving && (
            <p className="attendance-verifying">
              Verifying QR code and saving attendance...
            </p>
          )}

          {lastResult && (
            <div
              role="status"
              className={
                lastResult.success
                  ? "mark-attendance-result success"
                  : "mark-attendance-result error"
              }
            >
              <span className="attendance-result-symbol">
                {lastResult.success ? <FaCheck /> : "!"}
              </span>

              <div>
                <strong>{lastResult.message}</strong>

                {lastResult.student && (
                  <p>
                    {lastResult.student.name}

                    {lastResult.student.studentId
                      ? ` • ${lastResult.student.studentId}`
                      : ""}
                  </p>
                )}
              </div>
            </div>
          )}

          <p className="attendance-camera-help">
            Keep the QR code inside the camera frame. A valid,
            active registration is required for attendance.
          </p>
        </section>

        {/* STUDENT ATTENDANCE TABLE */}

        <section className="mark-attendance-card">
          <div className="mark-attendance-card-heading attendance-table-heading">
            <div className="attendance-heading-icon">
              <span>03</span>
            </div>

            <div>
              <h2>Student Attendance</h2>
              <p>
                Students with active registrations for the selected
                event.
              </p>
            </div>

            <span className="attendance-table-count">
              {presentCount} / {participants.length} present
            </span>
          </div>

          {!selectedEvent ? (
            <div className="attendance-empty-state">
              Select an event to view student attendance.
            </div>
          ) : participants.length === 0 ? (
            <div className="attendance-empty-state">
              <span className="attendance-empty-icon"><FaUsers /></span>
              <h3>No registered students</h3>
              <p>
                Students with active registrations will appear here.
              </p>
            </div>
          ) : (
            <div className="mark-attendance-table-wrapper">
              <table className="mark-attendance-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Student Name</th>
                    <th>Student ID</th>
                    <th>Email</th>
                    <th>Attendance</th>
                    <th>Marked At</th>
                  </tr>
                </thead>

                <tbody>
                  {participants.map((participant, index) => {
                    const isPresent =
                      participant.attendanceStatus === "present";

                    return (
                      <tr key={participant.registrationId}>
                        <td>{index + 1}</td>

                        <td className="attendance-student-name">
                          {participant.student.name}
                        </td>

                        <td>
                          {participant.student.studentId || "—"}
                        </td>

                        <td>{participant.student.email}</td>

                        <td>
                          <span
                            className={
                              isPresent
                                ? "attendance-status-pill present"
                                : "attendance-status-pill absent"
                            }
                          >
                            <span />
                            {isPresent ? "Present" : "Not Marked"}
                          </span>
                        </td>

                        <td>
                          {participant.markedAt
                            ? new Date(
                                participant.markedAt
                              ).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default MarkAttendance;
