
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import emailjs from "@emailjs/browser";

import {
  FaBuildingColumns,
  FaCalendarDays,
  FaChalkboardUser,
  FaChampagneGlasses,
  FaCheck,
  FaClipboardList,
  FaClock,
  FaEnvelope,
  FaFilePen,
  FaGraduationCap,
  FaLocationDot,
  FaTag,
  FaTicket,
  FaTriangleExclamation,
  FaUsers,
  FaLock,
  FaCircleCheck,
  FaStar,
  FaRegStar,
} from "react-icons/fa6";

// =====================================================
// API URLS
// =====================================================

const API_URL = "https://event-management-system-backend-hxr2.onrender.com/api/v1/events";
const REGISTRATION_API = "https://event-management-system-backend-hxr2.onrender.com/api/v1/registrations";
const FEEDBACK_API = "https://event-management-system-backend-hxr2.onrender.com/api/v1/feedback";

// =====================================================
// EMAILJS CONFIGURATION
// =====================================================

const EMAILJS_SERVICE_ID = "service_8dwefsq";
const EMAILJS_TEMPLATE_ID = "template_pb71vzp";
const EMAILJS_PUBLIC_KEY = "SWyst4JfNKNBfPmYx";

// =====================================================
// USER EVENT DETAILS
// =====================================================

const UserEventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // ===================================================
  // EVENT AND REGISTRATION STATES
  // ===================================================

  const [event, setEvent] = useState(null);
  const [registration, setRegistration] = useState(null);

  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  const [error, setError] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState("");

  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // ===================================================
  // FEEDBACK STATES
  // ===================================================

  const [feedbackRating, setFeedbackRating] = useState(0);
  const [organizationRating, setOrganizationRating] = useState("");
  const [likedMost, setLikedMost] = useState("");
  const [suggestions, setSuggestions] = useState("");

  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackError, setFeedbackError] = useState("");

  // ===================================================
  // FORMAT DATE
  // ===================================================

  const formatDate = (date) => {
    if (!date) return "Date not available";

    const eventDate = new Date(date);

    if (isNaN(eventDate.getTime())) {
      return "Invalid date";
    }

    return eventDate.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // ===================================================
  // FORMAT TIME
  // ===================================================

  const formatTime = (time) => {
    if (!time) return "Time not available";

    if (typeof time === "string" && /AM|PM/i.test(time)) {
      return time;
    }

    if (
      typeof time === "string" &&
      /^\d{1,2}:\d{2}(:\d{2})?$/.test(time)
    ) {
      const [hours, minutes] = time.split(":").map(Number);
      const date = new Date();

      date.setHours(hours, minutes, 0, 0);

      return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }

    return time;
  };

  // ===================================================
  // CHECK REGISTRATION AVAILABILITY
  // ===================================================

  const getRegistrationStatus = (eventData) => {
    if (!eventData) {
      return {
        open: false,
        label: "UNAVAILABLE",
        message: "Event information is not available.",
        type: "closed",
      };
    }

    const status = String(eventData.status || "").trim().toLowerCase();

    const registrationStatus = String(
      eventData.registrationStatus || ""
    ).trim().toLowerCase();

    if (
      eventData.isCompleted === true ||
      status === "completed"
    ) {
      return {
        open: false,
        label: "EVENT COMPLETED",
        message:
          "This event has already been completed. Registrations are no longer available.",
        type: "completed",
      };
    }

    if (
      status === "closed" ||
      registrationStatus === "closed" ||
      eventData.registrationOpen === false
    ) {
      return {
        open: false,
        label: "REGISTRATIONS CLOSED",
        message:
          "Registration for this event has been closed by the event administrator.",
        type: "closed",
      };
    }

    if (status !== "approved") {
      return {
        open: false,
        label: "REGISTRATION UNAVAILABLE",
        message:
          status === "pending"
            ? "This event is waiting for approval."
            : status === "rejected"
            ? "This event has not been approved for registration."
            : "This event is currently unavailable for registration.",
        type: "closed",
      };
    }

    if (eventData.date) {
      const datePart = String(eventData.date).split("T")[0];
      const [year, month, day] = datePart.split("-").map(Number);

      const eventDate = new Date(year, month - 1, day);
      const today = new Date();

      today.setHours(0, 0, 0, 0);
      eventDate.setHours(0, 0, 0, 0);

      if (eventDate < today) {
        return {
          open: false,
          label: "EVENT ENDED",
          message:
            "The event date has passed. Registration is now closed.",
          type: "completed",
        };
      }
    }

    return {
      open: true,
      label: "REGISTRATION OPEN",
      message:
        "Registration is currently open. Secure your spot now.",
      type: "open",
    };
  };

  const registrationStatus = getRegistrationStatus(event);

  // ===================================================
  // NAVIGATION
  // ===================================================

  const goToUserEvents = () => {
    navigate("/userevents");
  };

  const goToMyRegistrations = () => {
    navigate("/my-registrations");
  };

  // ===================================================
  // CHECK EXISTING FEEDBACK
  // ===================================================

  const checkExistingFeedback = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) return;

      setFeedbackLoading(true);

      const response = await fetch(`${FEEDBACK_API}/my`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to check feedback.");
      }

      const existingFeedback = (data.feedback || []).find((item) => {
        const feedbackEventId =
          item.eventId?._id || item.eventId;

        return String(feedbackEventId) === String(id);
      });

      if (existingFeedback) {
        setFeedbackSubmitted(true);
      } else {
        setFeedbackSubmitted(false);
      }
    } catch (err) {
      console.error("Check existing feedback error:", err);
    } finally {
      setFeedbackLoading(false);
    }
  };

  // ===================================================
  // FETCH SINGLE EVENT
  // ===================================================

  const fetchEvent = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login to view event details.");
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      console.log("Single Event API Response:", data);

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch event details");
      }

      let eventData = null;

      if (data.event) {
        eventData = data.event;
      } else if (data.data) {
        eventData = data.data;
      } else {
        eventData = data;
      }

      if (!eventData || !eventData._id) {
        throw new Error("Invalid event information received.");
      }

      setEvent(eventData);

      // Check feedback only for completed events
      if (eventData.isCompleted === true) {
        await checkExistingFeedback();
      }
    } catch (err) {
      console.error("Fetch event details error:", err);

      setError(err.message || "Unable to load event details");
    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // SEND REGISTRATION EMAIL
  // ===================================================

  const sendRegistrationEmail = async (registrationData) => {
    try {
      const student = registrationData?.student;
      const registeredEvent = registrationData?.event;

      if (
        !EMAILJS_SERVICE_ID ||
        !EMAILJS_TEMPLATE_ID ||
        !EMAILJS_PUBLIC_KEY
      ) {
        return {
          success: false,
          reason: "NOT_CONFIGURED",
        };
      }

      const templateParams = {
        to_name: student?.name || "",
        to_email: student?.email || "",
        student_id: student?.studentId || "",

        event_name:
          registeredEvent?.title || event?.title || "",

        event_description:
          registeredEvent?.description ||
          event?.description ||
          "",

        event_category:
          registeredEvent?.category ||
          event?.category ||
          "General",

        event_date: formatDate(
          registeredEvent?.date || event?.date
        ),

        event_time: formatTime(
          registeredEvent?.time || event?.time
        ),

        event_location:
          registeredEvent?.location ||
          event?.location ||
          "Not specified",

        event_capacity:
          registeredEvent?.capacity ||
          event?.capacity ||
          "Not specified",

        registration_status:
          registrationData?.status || "registered",

        qr_code: registrationData?.qrCode || "",
      };

      const response = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        {
          publicKey: EMAILJS_PUBLIC_KEY,
        }
      );

      console.log("Registration Email Sent:", response);

      return { success: true };
    } catch (err) {
      console.error("Registration EmailJS error:", err);

      return {
        success: false,
        error: err,
      };
    }
  };

  // ===================================================
  // REGISTER FOR EVENT
  // ===================================================

  const registerForEvent = async () => {
    try {
      if (registering) return;

      setRegistrationError("");
      setRegistrationSuccess("");
      setEmailSent(false);

      const currentStatus = getRegistrationStatus(event);

      if (!currentStatus.open) {
        setRegistrationError(currentStatus.message);
        return;
      }

      setRegistering(true);

      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");

      if (!token || !user) {
        navigate("/signin");
        return;
      }

      const response = await fetch(REGISTRATION_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: id,
        }),
      });

      const data = await response.json();

      console.log("Registration API Response:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to register for this event"
        );
      }

      if (!data.success || !data.registration) {
        throw new Error(data.message || "Registration failed.");
      }

      const registrationData = data.registration;

      setRegistration(registrationData);

      setRegistrationSuccess(
        data.message || "Successfully registered for the event."
      );

      setEmailSending(true);

      const emailResult = await sendRegistrationEmail(
        registrationData
      );

      if (emailResult.success) {
        setEmailSent(true);
      } else {
        console.warn(
          "Registration successful, but confirmation email could not be sent."
        );
      }
    } catch (err) {
      console.error("Registration error:", err);

      setRegistrationError(
        err.message || "Unable to register for this event."
      );
    } finally {
      setRegistering(false);
      setEmailSending(false);
    }
  };

  // ===================================================
  // DOWNLOAD QR CODE
  // ===================================================

  const downloadQRCode = () => {
    if (!registration?.qrCode) return;

    const link = document.createElement("a");

    link.href = registration.qrCode;
    link.download = `${event?.title || "event"}-registration-qr.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ===================================================
  // SUBMIT FEEDBACK
  // ===================================================

  const submitEventFeedback = async (e) => {
    e.preventDefault();

    setFeedbackError("");
    setFeedbackMessage("");

    if (feedbackRating < 1 || feedbackRating > 5) {
      setFeedbackError("Please select an overall star rating.");
      return;
    }

    if (!organizationRating) {
      setFeedbackError("Please select an organization rating.");
      return;
    }

    try {
      setFeedbackSubmitting(true);

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/signin");
        return;
      }

      const response = await fetch(`${FEEDBACK_API}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: id,
          rating: feedbackRating,
          organization: organizationRating,
          likedMost,
          suggestions,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Feedback submission failed."
        );
      }

      setFeedbackSubmitted(true);

      setFeedbackMessage(
        data.message ||
          "Thank you! Your feedback has been submitted successfully."
      );

      setFeedbackRating(0);
      setOrganizationRating("");
      setLikedMost("");
      setSuggestions("");
    } catch (err) {
      console.error("Submit feedback error:", err);
      setFeedbackError(err.message);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  // ===================================================
  // FETCH EVENT ON PAGE LOAD
  // ===================================================

  useEffect(() => {
    if (id) {
      setEvent(null);
      setRegistration(null);

      setRegistrationError("");
      setRegistrationSuccess("");

      setFeedbackSubmitted(false);
      setFeedbackMessage("");
      setFeedbackError("");

      setFeedbackRating(0);
      setOrganizationRating("");
      setLikedMost("");
      setSuggestions("");

      fetchEvent();
    }
  }, [id]);

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <div className="user-event-details-page">
        <div className="user-event-details-loading">
          <div className="user-event-details-spinner"></div>
          <h3>Loading Event Details...</h3>
          <p>Please wait while we fetch the event information.</p>
        </div>
      </div>
    );
  }

  // ===================================================
  // ERROR
  // ===================================================

  if (error) {
    return (
      <div className="user-event-details-page">
        <div className="user-event-details-error">
          <div className="user-event-details-error-icon">
            <FaTriangleExclamation />
          </div>

          <h2>Unable to Load Event</h2>
          <p>{error}</p>

          <button
            type="button"
            className="user-event-back-btn"
            onClick={goToUserEvents}
          >
            ← Back to Events
          </button>
        </div>
      </div>
    );
  }

  // ===================================================
  // EVENT NOT FOUND
  // ===================================================

  if (!event) {
    return (
      <div className="user-event-details-page">
        <div className="user-event-details-error">
          <div className="user-event-details-error-icon">
            <FaCalendarDays />
          </div>

          <h2>Event Not Found</h2>

          <p>
            The event you are looking for does not exist
            or has been removed.
          </p>

          <button
            type="button"
            className="user-event-back-btn"
            onClick={goToUserEvents}
          >
            ← Back to Events
          </button>
        </div>
      </div>
    );
  }

  // ===================================================
  // MAIN PAGE
  // ===================================================

  return (
    <div className="user-event-details-page">
      <div className="user-event-details-container">

        {/* BACK TO EVENTS */}

        <button
          type="button"
          className="user-event-details-back"
          onClick={goToUserEvents}
        >
          <span>←</span>
          Back to Events
        </button>

        {/* EVENT BANNER */}

        <div className="user-event-details-banner">
          {event.banner ? (
            <img
              src={event.banner}
              alt={event.title || "Event Banner"}
              className="user-event-details-banner-image"
            />
          ) : (
            <div className="user-event-details-banner-placeholder">
              <span>
                <FaChampagneGlasses />
              </span>
              <p>EVENTHUB</p>
            </div>
          )}

          <span
            className={`user-event-details-status status-${registrationStatus.type}`}
          >
            {registrationStatus.open ? <FaCircleCheck /> : <FaLock />}
            {registrationStatus.label}
          </span>
        </div>

        {/* MAIN EVENT CARD */}

        <div className="user-event-details-card">

          {/* TOP INFORMATION */}

          <div className="user-event-details-top">
            <div className="user-event-details-category">
              CATEGORY: {event.category || "GENERAL"}
            </div>

            <div className="user-event-details-date">
              <FaCalendarDays />
              {formatDate(event.date)}
            </div>
          </div>

          {/* TITLE */}

          <div className="user-event-details-title-section">
            <h1>{event.title || "Untitled Event"}</h1>

            <p>
              Discover everything you need to know about this event.
            </p>
          </div>

          {/* DESCRIPTION */}

          <div className="user-event-details-section">
            <div className="user-event-details-section-heading">
              <span>
                <FaFilePen />
              </span>
              <h2>About This Event</h2>
            </div>

            <p className="user-event-full-description">
              {event.description ||
                "No description has been provided for this event."}
            </p>
          </div>

          {/* EVENT INFORMATION */}

          <div className="user-event-details-section">
            <div className="user-event-details-section-heading">
              <span>
                <FaClipboardList />
              </span>
              <h2>Event Information</h2>
            </div>

            <div className="user-event-details-info-grid">

              <div className="user-event-detail-box">
                <div className="user-event-detail-icon">
                  <FaCalendarDays />
                </div>
                <div>
                  <small>Date</small>
                  <strong>{formatDate(event.date)}</strong>
                </div>
              </div>

              <div className="user-event-detail-box">
                <div className="user-event-detail-icon">
                  <FaClock />
                </div>
                <div>
                  <small>Time</small>
                  <strong>{formatTime(event.time)}</strong>
                </div>
              </div>

              <div className="user-event-detail-box">
                <div className="user-event-detail-icon">
                  <FaLocationDot />
                </div>
                <div>
                  <small>Location</small>
                  <strong>{event.location || "Not specified"}</strong>
                </div>
              </div>

              <div className="user-event-detail-box">
                <div className="user-event-detail-icon">
                  <FaUsers />
                </div>
                <div>
                  <small>Capacity</small>
                  <strong>{event.capacity || 0} Participants</strong>
                </div>
              </div>

              <div className="user-event-detail-box">
                <div className="user-event-detail-icon">
                  <FaTag />
                </div>
                <div>
                  <small>Category</small>
                  <strong>{event.category || "General"}</strong>
                </div>
              </div>

              <div className="user-event-detail-box">
                <div className="user-event-detail-icon">
                  <FaBuildingColumns />
                </div>
                <div>
                  <small>Event Level</small>
                  <strong>
                    {event.eventLevel === "college"
                      ? "College Level"
                      : "Department Level"}
                  </strong>
                </div>
              </div>

              {event.eventLevel === "department" && event.department && (
                <div className="user-event-detail-box">
                  <div className="user-event-detail-icon">
                    <FaGraduationCap />
                  </div>
                  <div>
                    <small>Department</small>
                    <strong>{event.department}</strong>
                  </div>
                </div>
              )}

              {event.eventLevel === "college" &&
                Array.isArray(event.inChargeHODs) &&
                event.inChargeHODs.length > 0 && (
                  <div className="user-event-detail-box">
                    <div className="user-event-detail-icon">
                      <FaChalkboardUser />
                    </div>
                    <div>
                      <small>Event In-Charge</small>
                      <strong>
                        {event.inChargeHODs
                          .map((hod) => hod?.name || "HOD")
                          .join(", ")}
                      </strong>
                    </div>
                  </div>
                )}
            </div>
          </div>

          {/* ==========================================
              REGISTRATION SECTION
          ========================================== */}

          <div className="user-event-registration-section">
            {registration ? (
              <div className="user-event-registration-success">
                <div className="user-event-success-icon">
                  <FaCheck />
                </div>

                <h2>Registration Successful!</h2>

                <p>
                  You have successfully registered for this event.
                </p>

                <div className="user-event-qr-container">
                  {registration.qrCode ? (
                    <img
                      src={registration.qrCode}
                      alt="Event Registration QR Code"
                      className="user-event-qr"
                    />
                  ) : (
                    <p>QR code is not available.</p>
                  )}
                </div>

                {emailSent && (
                  <div className="user-event-email-success">
                    <FaEnvelope />
                    Confirmation email sent successfully.
                  </div>
                )}

                {emailSending && (
                  <div className="user-event-email-sending">
                    <FaEnvelope />
                    Sending confirmation email...
                  </div>
                )}

                {!emailSent && !emailSending && (
                  <p className="user-event-email-note">
                    Your registration is successful. Email confirmation
                    may not be available.
                  </p>
                )}

                <div className="user-event-registration-status">
                  <span>Registration Status</span>
                  <strong>{registration.status || "registered"}</strong>
                </div>

                <div className="user-event-registration-actions">
                  {registration.qrCode && (
                    <button
                      type="button"
                      className="user-event-download-qr-btn"
                      onClick={downloadQRCode}
                    >
                      ⬇ Download QR
                    </button>
                  )}

                  <button
                    type="button"
                    className="user-event-my-registrations-btn"
                    onClick={goToMyRegistrations}
                  >
                    View My Registrations
                  </button>
                </div>
              </div>
            ) : registrationStatus.open ? (
              <div className="user-event-registration-content">

                <div className="user-event-registration-left">
                  <div className="user-event-registration-badge">
                    <FaTicket />
                    <span>EVENT REGISTRATION</span>
                  </div>

                  <h2>Secure your spot</h2>

                  <p>
                    Ready to join this event? Reserve your seat and get
                    your digital event pass.
                  </p>

                  {registrationError && (
                    <div className="user-event-registration-error">
                      <FaTriangleExclamation />
                      {registrationError}
                    </div>
                  )}

                  {registrationSuccess && (
                    <div className="user-event-registration-success-message">
                      <FaCheck />
                      {registrationSuccess}
                    </div>
                  )}

                  <button
                    type="button"
                    className="user-event-register-btn"
                    onClick={registerForEvent}
                    disabled={registering}
                  >
                    {registering ? (
                      <>
                        <span className="register-spinner"></span>
                        {emailSending
                          ? "Sending Confirmation..."
                          : "Registering..."}
                      </>
                    ) : (
                      <>
                        Register Now
                        <span className="register-arrow">→</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="user-event-registration-right">
                  <h3>Registration includes</h3>

                  <div className="user-event-registration-benefit">
                    <div className="user-event-benefit-icon">
                      <FaCheck />
                    </div>
                    <div>
                      <strong>Event Participation</strong>
                      <span>Secure your place at the event</span>
                    </div>
                  </div>

                  <div className="user-event-registration-benefit">
                    <div className="user-event-benefit-icon">
                      <FaCheck />
                    </div>
                    <div>
                      <strong>Unique QR Verification</strong>
                      <span>Get a unique QR code after registration</span>
                    </div>
                  </div>

                  <div className="user-event-registration-benefit">
                    <div className="user-event-benefit-icon">
                      <FaCheck />
                    </div>
                    <div>
                      <strong>Email Confirmation</strong>
                      <span>Receive your event details by email</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="user-event-registration-closed">
                <div className="registration-closed-icon">
                  <FaLock />
                </div>

                <span className="registration-closed-label">
                  {registrationStatus.label}
                </span>

                <h2>
                  {registrationStatus.type === "completed"
                    ? "Event No Longer Available"
                    : "Registration Unavailable"}
                </h2>

                <p>{registrationStatus.message}</p>

                <button
                  type="button"
                  className="user-event-back-btn"
                  onClick={goToUserEvents}
                >
                  Explore Other Events →
                </button>
              </div>
            )}
          </div>

          {/* ==========================================
              EVENT FEEDBACK SECTION
          ========================================== */}

          {event.isCompleted === true && (
            <section className="user-event-feedback-section">

              <div className="user-event-feedback-header">
                <div className="user-event-feedback-icon">
                  <FaFilePen />
                </div>

                <div>
                  <span className="user-event-feedback-eyebrow">
                    YOUR EXPERIENCE MATTERS
                  </span>

                  <h2>Share Your Event Feedback</h2>

                  <p>
                    Your thoughts help us make future KMV events even better.
                  </p>
                </div>
              </div>

              {feedbackLoading ? (
                <div className="feedback-loading">
                  <div className="feedback-mini-spinner"></div>
                  Checking your feedback...
                </div>
              ) : feedbackSubmitted ? (
                <div className="feedback-submitted-message">
                  <div className="feedback-submitted-icon">
                    <FaCircleCheck />
                  </div>

                  <h3>Thank You for Your Feedback!</h3>

                  <p>
                    Your feedback has already been submitted for this event.
                    We appreciate your time and participation.
                  </p>

                  {feedbackMessage && (
                    <small>{feedbackMessage}</small>
                  )}
                </div>
              ) : (
                <form
                  className="user-event-feedback-form"
                  onSubmit={submitEventFeedback}
                >

                  {/* OVERALL RATING */}

                  <div className="feedback-form-group">
                    <label>
                      1. How would you rate this event?
                      <span className="feedback-required">*</span>
                    </label>

                    <div className="feedback-star-rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={
                            star <= feedbackRating
                              ? "feedback-star active"
                              : "feedback-star"
                          }
                          onClick={() => setFeedbackRating(star)}
                          aria-label={`Rate ${star} out of 5`}
                          aria-pressed={feedbackRating === star}
                        >
                          {star <= feedbackRating ? (
                            <FaStar />
                          ) : (
                            <FaRegStar />
                          )}
                        </button>
                      ))}
                    </div>

                    <small className="feedback-rating-label">
                      {feedbackRating === 0
                        ? "Select your rating"
                        : [
                            "",
                            "Poor",
                            "Fair",
                            "Good",
                            "Very Good",
                            "Excellent",
                          ][feedbackRating]}
                    </small>
                  </div>

                  {/* ORGANIZATION RATING */}

                  <div className="feedback-form-group">
                    <label htmlFor="feedback-organization">
                      2. How was the event organization?
                      <span className="feedback-required">*</span>
                    </label>

                    <select
                      id="feedback-organization"
                      value={organizationRating}
                      onChange={(e) =>
                        setOrganizationRating(e.target.value)
                      }
                      required
                    >
                      <option value="">Select your experience</option>
                      <option value="Excellent">Excellent</option>
                      <option value="Good">Good</option>
                      <option value="Average">Average</option>
                      <option value="Poor">Poor</option>
                    </select>
                  </div>

                  {/* WHAT DID YOU LIKE */}

                  <div className="feedback-form-group">
                    <label htmlFor="feedback-liked">
                      3. What did you like most about this event?
                    </label>

                    <textarea
                      id="feedback-liked"
                      rows="4"
                      maxLength="1000"
                      placeholder="Share your favourite moments..."
                      value={likedMost}
                      onChange={(e) => setLikedMost(e.target.value)}
                    />

                    <small>{likedMost.length}/1000 characters</small>
                  </div>

                  {/* SUGGESTIONS */}

                  <div className="feedback-form-group">
                    <label htmlFor="feedback-suggestions">
                      4. Any suggestions for improvement?
                    </label>

                    <textarea
                      id="feedback-suggestions"
                      rows="4"
                      maxLength="1000"
                      placeholder="Share your ideas and suggestions..."
                      value={suggestions}
                      onChange={(e) => setSuggestions(e.target.value)}
                    />

                    <small>{suggestions.length}/1000 characters</small>
                  </div>

                  {/* ERROR MESSAGE */}

                  {feedbackError && (
                    <div className="feedback-error-message">
                      <FaTriangleExclamation />
                      <span>{feedbackError}</span>
                    </div>
                  )}

                  {/* SUCCESS MESSAGE */}

                  {feedbackMessage && (
                    <div className="feedback-success-message">
                      <FaCircleCheck />
                      <span>{feedbackMessage}</span>
                    </div>
                  )}

                  {/* SUBMIT BUTTON */}

                  <button
                    type="submit"
                    className="feedback-submit-btn"
                    disabled={feedbackSubmitting}
                  >
                    {feedbackSubmitting
                      ? "Submitting Feedback..."
                      : "Submit Feedback"}

                    {!feedbackSubmitting && <FaCheck />}
                  </button>

                  <p className="feedback-privacy-note">
                    You can submit feedback only once for this event.
                  </p>
                </form>
              )}
            </section>
          )}
        </div>

        {/* BOTTOM BACK BUTTON */}

        <div className="user-event-details-bottom-action">
          <button
            type="button"
            className="user-event-back-btn"
            onClick={goToUserEvents}
          >
            ← View All Events
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserEventDetails;
