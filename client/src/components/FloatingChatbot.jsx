
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { FaBuildingColumns, FaCalendarDays, FaClock, FaGraduationCap, FaLocationDot, FaPaperPlane, FaWandMagicSparkles } from "react-icons/fa6";

const API_BASE_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8000/api/v1"
    : "https://event-management-system-backend-hxr2.onrender.com/api/v1";

const API_URL = `${API_BASE_URL}/chatbot`;

// SUGGESTED QUESTIONS

const suggestions = [
  "Show all upcoming events",
  "Show technical events",
  "Show cultural events",
  "Show upcoming workshops",
  "How can I register for an event?",
  "When will my certificate become available?",
];
// WELCOME MESSAGE

const welcomeMessage = {
  role: "assistant",
  content:
    "Hello! Welcome to KMV EVENTHUB! I'm your AI Assistant, powered by Gemini. I can help you discover upcoming events, explore workshops, understand registration and certificates, or answer questions about programming, mathematics, education, and more. How can I help you today?",
};
// FORMAT EVENT DATE
const formatEventDate = (date) => {
  if (!date) return "Date to be announced";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date to be announced";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// FLOATING CHATBOT COMPONENT
const FloatingChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // AUTO SCROLL TO LATEST MESSAGE

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  // FOCUS INPUT WHEN CHATBOT OPENS
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 150);

    return () => clearTimeout(timer);
  }, [isOpen]);

  // PREPARE CONVERSATION HISTORY
  const prepareHistory = (currentMessages, userMessage) => {
    const history = currentMessages
      .filter(
        (item) =>
          (item.role === "user" || item.role === "assistant") &&
          !item.isError &&
          typeof item.content === "string" &&
          item.content.trim()
      )
      // Exclude welcome message.
      .slice(1)
      .map((item) => ({
        role: item.role,
        content: item.content.trim(),
      }));

    // Prevent retrying the same failed question twice in history.
    if (
      history.length > 0 &&
      history[history.length - 1].role === "user" &&
      history[history.length - 1].content === userMessage
    ) {
      history.pop();
    }

    return history.slice(-20);
  };

  // =====================================================
  // SEND MESSAGE TO BACKEND
  // =====================================================

  const sendMessage = async (text = message) => {
    const userMessage = text.trim();

    if (!userMessage || loading) return;

    // CHECK AUTHENTICATION

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("authToken");

    if (!token) {
      toast.error("Please log in to use the AI assistant.");
      return;
    }

    // PREPARE HISTORY BEFORE ADDING CURRENT MESSAGE

    const history = prepareHistory(messages, userMessage);

    // DISPLAY USER MESSAGE

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      // SEND REQUEST

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: userMessage,
          history,
        }),
      });

      // HANDLE RESPONSE

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            (response.status === 429
              ? "Gemini usage limit reached. Please try again later."
              : "Unable to get a response. Please try again.")
        );
      }

      // DISPLAY RESPONSE AND EVENT CARDS

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            data.reply || "Sorry, I could not understand that.",
          events: Array.isArray(data.events) ? data.events : [],
        },
      ]);
    } catch (error) {
      console.error("EVENTHUB chatbot error:", error);

      const errorMessage = error.message?.includes("Failed to fetch")
        ? "Unable to connect to EVENTHUB. Please check whether the backend server is running."
        : error.message || "Something went wrong. Please try again.";

      // DISPLAY ERROR

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: errorMessage,
          isError: true,
          retryText: userMessage,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // FORM SUBMISSION
  // =====================================================

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  // =====================================================
  // ENTER TO SEND / SHIFT + ENTER FOR NEW LINE
  // =====================================================

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  // =====================================================
  // CLEAR CONVERSATION
  // =====================================================

  const clearChat = () => {
    if (loading) return;

    setMessages([welcomeMessage]);
    setMessage("");
  };

  // =====================================================
  // EVENT CARD COMPONENT
  // =====================================================

  const EventCard = ({ event }) => {
    return (
      <article className="chatbot-event-card">

        {/* EVENT CATEGORY AND STATUS */}

        <div className="chatbot-event-card-top">
          <span className="chatbot-event-category">
            {event.category || "College Event"}
          </span>

          <span className="chatbot-event-status">
            Upcoming
          </span>
        </div>

        {/* EVENT TITLE */}

        <h4>{event.title || "Untitled Event"}</h4>

        {/* EVENT DESCRIPTION */}

        {event.description && (
          <p className="chatbot-event-description">
            {event.description.length > 130
              ? `${event.description.slice(0, 130)}...`
              : event.description}
          </p>
        )}

        {/* EVENT DETAILS */}

        <div className="chatbot-event-details">

          <p>
            <span><FaCalendarDays /></span>
            {formatEventDate(event.date)}
          </p>

          <p>
            <span><FaClock /></span>
            {event.time || "Time to be announced"}
          </p>

          <p>
            <span><FaLocationDot /></span>
            {event.location || "Location to be announced"}
          </p>

          {event.department && (
            <p>
              <span><FaBuildingColumns /></span>
              {event.department}
            </p>
          )}

          {event.eventLevel && (
            <p>
              <span><FaGraduationCap /></span>
              {event.eventLevel === "college"
                ? "College Level"
                : "Department Level"}
            </p>
          )}

        </div>

        {/* VIEW EVENT BUTTON */}

        {event._id ? (
          <Link
            to={`/user/events/${event._id}`}
            className="chatbot-event-link"
            onClick={() => setIsOpen(false)}
          >
            View Event
            <span>→</span>
          </Link>
        ) : (
          <span className="chatbot-event-link">
            Event details unavailable
          </span>
        )}

      </article>
    );
  };

  // =====================================================
  // JSX
  // =====================================================

  return (
    <div className="eventhub-chatbot">

      {/* CHATBOT WINDOW */}

      {isOpen && (
        <section className="chatbot-window">

          {/* HEADER */}

          <div className="chatbot-header">

            <div className="chatbot-header-info">

              <div className="chatbot-avatar">
                <span>AI</span>
              </div>

              <div className="chatbot-heading">
                <h3>EVENTHUB Assistant</h3>

                <span>
                  <span className="online-dot"></span>
                  AI-powered assistant
                </span>
              </div>

            </div>

            <div className="chatbot-header-actions">

              {/* CLEAR CHAT */}

              <button
                type="button"
                title="Clear conversation"
                aria-label="Clear conversation"
                onClick={clearChat}
                disabled={loading}
              >
                ↻
              </button>

              {/* CLOSE CHAT */}

              <button
                type="button"
                title="Close chat"
                aria-label="Close chat"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>

            </div>

          </div>

          {/* CHAT BODY */}

          <div className="chatbot-messages">

            <div className="chatbot-date-label">
              <span></span>
              GEMINI AI ASSISTANT
              <span></span>
            </div>

            {/* CONVERSATION MESSAGES */}

            {messages.map((item, index) => (

              <div
                key={index}
                className={`chatbot-message-row ${
                  item.role === "user" ? "user-row" : "bot-row"
                }`}
              >

                {/* AI AVATAR */}

                {item.role === "assistant" && (
                  <div className="message-avatar">
                    AI
                  </div>
                )}

                <div className="message-content-wrapper">

                  {/* MESSAGE TEXT */}

                  <div
                    className={`chatbot-message ${
                      item.role === "user"
                        ? "user-message"
                        : "bot-message"
                    } ${item.isError ? "bot-error-message" : ""}`}
                  >
                    {item.content}
                  </div>

                  {/* EVENT CARDS */}

                  {item.events?.length > 0 && (
                    <div className="chatbot-event-list">

                      {item.events.map((event, eventIndex) => (
                        <EventCard
                          key={event._id || eventIndex}
                          event={event}
                        />
                      ))}

                    </div>
                  )}

                  {/* NO MATCHING EVENTS */}

                  {Array.isArray(item.events) &&
                    item.events.length === 0 &&
                    item.showEmptyEvents && (
                      <p className="chatbot-no-events">
                        No matching events are available right now.
                      </p>
                    )}

                  {/* RETRY BUTTON */}

                  {item.isError && item.retryText && (
                    <button
                      type="button"
                      className="chatbot-retry"
                      disabled={loading}
                      onClick={() => sendMessage(item.retryText)}
                    >
                      ↻ Try again
                    </button>
                  )}

                </div>

              </div>

            ))}

            {/* SUGGESTED QUESTIONS */}

            {messages.length === 1 && (
              <div className="chatbot-suggestions">

                <p>Explore EVENTHUB or ask me anything</p>

                {suggestions.map((question, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => sendMessage(question)}
                    disabled={loading}
                  >
                    <span>{question}</span>
                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}

              </div>
            )}

            {/* TYPING INDICATOR */}

            {loading && (
              <div className="chatbot-message-row bot-row">

                <div className="message-avatar">
                  AI
                </div>

                <div className="chatbot-typing">
                  <span></span>
                  <span></span>
                  <span></span>
                  <small>Gemini is thinking...</small>
                </div>

              </div>
            )}

            <div ref={messagesEndRef} />

          </div>

          {/* INPUT AREA */}

          <form
            className="chatbot-input-area"
            onSubmit={handleSubmit}
          >

            <textarea
              ref={inputRef}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about events, registration, certificates..."
              disabled={loading}
              rows={3}
              maxLength={1000}
            />

            <button
              type="submit"
              disabled={!message.trim() || loading}
              aria-label="Send message"
              title="Send message"
            >
              <FaPaperPlane />
            </button>

          </form>

          {/* FOOTER */}

          <div className="chatbot-footer">
            <span><FaWandMagicSparkles /></span>
            Powered by Gemini · KMV EVENTHUB
          </div>

        </section>
      )}

      {/* FLOATING CHATBOT BUTTON */}

      <button
        type="button"
        className={`chatbot-toggle ${
          isOpen ? "chatbot-toggle-open" : ""
        }`}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={isOpen ? "Close chatbot" : "Open chatbot"}
      >

        {isOpen ? (
          <span className="chatbot-close-icon">
            ×
          </span>
        ) : (
          <>
            <svg
              className="chatbot-toggle-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
              <path d="M9 12h.01M12 12h.01M15 12h.01" />
            </svg>

            <span className="chatbot-toggle-label">
              Ask AI
            </span>

            <span className="chatbot-toggle-arrow">
              ›
            </span>
          </>
        )}

      </button>

    </div>
  );
};

export default FloatingChatbot;
