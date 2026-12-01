
import { useEffect, useMemo, useRef, useState } from "react";

import { FaBuildingColumns, FaCalendarDays, FaChevronLeft, FaChevronRight, FaGraduationCap, FaHeart, FaLocationDot, FaRegHeart, FaTriangleExclamation, FaUsers, FaWandMagicSparkles } from "react-icons/fa6";

const API_BASE_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8000/api/v1"
    : "https://event-management-system-backend-hxr2.onrender.com/api/v1";

const API_URL = `${API_BASE_URL}/events`;

const slides = [
  {
    title: "Discover Amazing Events",
    text: "Explore exciting college events, competitions, workshops and cultural activities.",
    button: "Explore Events",
    image: "/c1.png",
  },
  {
    title: "Learn. Participate. Grow.",
    text: "Join workshops and technical events that help you learn new skills and connect with others.",
    button: "View Events",
    image: "/c2.png",
  },
  {
    title: "Create Memories Together",
    text: "Experience vibrant events, cultural celebrations, competitions and unforgettable moments at KMV.",
    button: "Join Now",
    image: "/c3.png",
  },
];

const memories = [
  {
    number: "01",
    category: "DISCOVER",
    title: "Find your kind of experience",
    text: "Explore activities that spark your curiosity.",
    image: "/p11.png",
  },
  {
    number: "02",
    category: "LEARN",
    title: "Turn ideas into action",
    text: "Take part and keep growing.",
    image: "/p12.png",
  },
  {
    number: "03",
    category: "CONNECT",
    title: "Make it memorable",
    text: "Celebrate experiences together.",
    image: "/p13.jpg",
  },
  {
    number: "04",
    category: "CELEBRATE",
    title: "Celebrate every achievement",
    text: "Enjoy special moments and shared successes.",
    image: "/p14.png",
  },
  {
    number: "05",
    category: "CREATE",
    title: "Show your creativity",
    text: "Discover your talents and bring ideas to life.",
    image: "/kmv.png",
  },
  {
    number: "06",
    category: "EXPLORE",
    title: "Experience campus life",
    text: "Make the most of every college opportunity.",
    image: "/P15.png",
  },
  {
    number: "07",
    category: "INSPIRE",
    title: "Get inspired",
    text: "Learn, grow and achieve together.",
    image: "/P16.png",
  },
  {
    number: "08",
    category: "TOGETHER",
    title: "Create beautiful memories",
    text: "Make every moment count with your friends.",
    image: "/P17.png",
  },
];

const categories = [
  "All Events",
  "Cultural & Fest",
  "Technical",
  "Workshops",
  "Competitions",
  "Literary",
  "Department Events",
];

const Home = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [memoryIndex, setMemoryIndex] = useState(0);

  const [events, setEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Events");

  const [savedEvents, setSavedEvents] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("kmvSavedEvents") || "[]");
    } catch {
      return [];
    }
  });

  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState("date");

  const [expandedDepartments, setExpandedDepartments] = useState({});

  const archiveSliderRef = useRef(null);

  const slide = slides[currentSlide];

  // LOGIN AND NAVIGATION

  const isUserLoggedIn = () =>
    Boolean(localStorage.getItem("token") && localStorage.getItem("user"));

  const handleEventAccess = (path) => {
    window.location.href = isUserLoggedIn() ? path : "/signin";
  };

  const handleViewEvent = (eventId) => {
    if (!eventId) return;
    handleEventAccess(`/user/events/${eventId}`);
  };

  // HERO CAROUSEL

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const previousSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  useEffect(() => {
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, []);

  // MEMORIES CAROUSEL

  useEffect(() => {
    const timer = setInterval(() => {
      setMemoryIndex((prev) => (prev + 1) % memories.length);
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const previousMemory = () => {
    setMemoryIndex((prev) => (prev - 1 + memories.length) % memories.length);
  };

  const nextMemory = () => {
    setMemoryIndex((prev) => (prev + 1) % memories.length);
  };

  // FETCH APPROVED EVENTS

  const fetchEvents = async (silent = false) => {
    try {
      if (!silent) {
        setEventsLoading(true);
        setEventsError("");
      }

      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Unable to load events.");
      }

      let fetchedEvents = [];

      if (Array.isArray(data)) {
        fetchedEvents = data;
      } else if (Array.isArray(data?.events)) {
        fetchedEvents = data.events;
      } else if (Array.isArray(data?.data)) {
        fetchedEvents = data.data;
      } else if (Array.isArray(data?.results)) {
        fetchedEvents = data.results;
      }

      const approvedEvents = fetchedEvents.filter(
        (event) =>
          String(event.status || "approved").trim().toLowerCase() ===
          "approved"
      );

      const getTime = (event) => {
        if (!event.date) return Number.MAX_SAFE_INTEGER;

        const time = new Date(event.date).getTime();

        return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
      };

      const sortedAllEvents = [...approvedEvents].sort(
        (a, b) => getTime(a) - getTime(b)
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const upcomingEvents = sortedAllEvents.filter((event) => {
        if (!event.date) return false;

        const date = new Date(event.date);

        if (Number.isNaN(date.getTime())) return false;

        date.setHours(0, 0, 0, 0);

        return date >= today;
      });

      setAllEvents(sortedAllEvents);
      setEvents(upcomingEvents);
    } catch (error) {
      console.error("Homepage Events Fetch Error:", error);

      if (!silent) {
        setEventsError(
          error?.message || "Unable to connect to the events server."
        );

        setEvents([]);
        setAllEvents([]);
      }
    } finally {
      if (!silent) setEventsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();

    const refreshTimer = setInterval(() => {
      fetchEvents(true);
    }, 30000);

    return () => clearInterval(refreshTimer);
  }, []);

  // ARCHIVE AUTO SLIDER

  const scrollArchive = (direction) => {
    const slider = archiveSliderRef.current;

    if (!slider) return;

    const firstCard = slider.querySelector(".homepage-all-event-card");

    if (!firstCard) return;

    const cardWidth = firstCard.getBoundingClientRect().width;
    const gap = 24;

    slider.scrollBy({
      left: direction * (cardWidth + gap),
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const slider = archiveSliderRef.current;

      if (!slider) return;

      const maxScroll = slider.scrollWidth - slider.clientWidth;

      if (maxScroll <= 5) return;

      if (slider.scrollLeft >= maxScroll - 10) {
        slider.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollArchive(1);
      }
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  // FORMAT HELPERS

  const formatDate = (date) => {
    if (!date) return "Date TBA";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Date TBA";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getEventStatus = (event) => {
    if (!event?.date) return "Date TBA";

    const eventDate = new Date(event.date);

    if (Number.isNaN(eventDate.getTime())) return "Date TBA";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    eventDate.setHours(0, 0, 0, 0);

    if (eventDate < today) return "Expired";
    if (eventDate.getTime() === today.getTime()) return "Today";

    return "Upcoming";
  };

  const getDaysLeft = (date) => {
    if (!date) return "";

    const eventDate = new Date(date);

    if (Number.isNaN(eventDate.getTime())) return "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    eventDate.setHours(0, 0, 0, 0);

    const days = Math.ceil(
      (eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (days < 0) return "";
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";

    return `${days} days left`;
  };

  const getEventLevel = (event) => {
    const level =
      event?.level ??
      event?.eventLevel ??
      event?.event_level ??
      event?.levelType ??
      event?.eventLevelType ??
      "";

    const normalized = String(level).trim().toLowerCase();

    if (normalized.includes("college")) return "COLLEGE LEVEL";
    if (normalized.includes("department")) return "DEPARTMENT LEVEL";

    return normalized ? String(level).toUpperCase() : "";
  };

  const getEventId = (event) => String(event._id || event.id || "");

  const getEventCategory = (event) =>
    String(event?.category || "General").trim();

  // GET ORGANIZING DEPARTMENT

  const getEventDepartment = (event) => {
    const department =
      event?.department ||
      event?.departmentName ||
      event?.organizerDepartment ||
      event?.createdBy?.department ||
      event?.organizer?.department;

    if (typeof department === "object" && department !== null) {
      return (
        department.name ||
        department.departmentName ||
        department.title ||
        "Department not specified"
      );
    }

    if (department && String(department).trim()) {
      return String(department).trim();
    }

    const level = getEventLevel(event);

    if (level.includes("COLLEGE")) {
      return "KMV College";
    }

    return "Department not specified";
  };

  // EXPAND / COLLAPSE DEPARTMENT DETAILS

  const toggleDepartment = (eventId) => {
    setExpandedDepartments((previous) => ({
      ...previous,
      [eventId]: !previous[eventId],
    }));
  };

  // SEARCH, FILTERS AND SORTING

  const filteredEvents = useMemo(() => {
    let result = [...events];

    const query = searchTerm.trim().toLowerCase();

    if (query) {
      result = result.filter((event) => {
        const searchableText = [
          event.title,
          event.description,
          event.category,
          event.location,
          event.organizer?.name,
          getEventDepartment(event),
          getEventLevel(event),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(query);
      });
    }

    if (activeCategory !== "All Events") {
      result = result.filter((event) => {
        const category = getEventCategory(event).toLowerCase();

        if (activeCategory === "Department Events") {
          return getEventLevel(event).includes("DEPARTMENT");
        }

        if (activeCategory === "Cultural & Fest") {
          return ["cultural", "fest", "dance", "music"].some((word) =>
            category.includes(word)
          );
        }

        if (activeCategory === "Technical") {
          return ["technical", "technology", "coding", "tech"].some((word) =>
            category.includes(word)
          );
        }

        if (activeCategory === "Workshops") {
          return category.includes("workshop");
        }

        if (activeCategory === "Competitions") {
          return ["competition", "contest"].some((word) =>
            category.includes(word)
          );
        }

        if (activeCategory === "Literary") {
          return ["literary", "literature", "writing", "debate"].some(
            (word) => category.includes(word)
          );
        }

        return category.includes(activeCategory.toLowerCase());
      });
    }

    if (showSavedOnly) {
      result = result.filter((event) =>
        savedEvents.includes(getEventId(event))
      );
    }

    result.sort((a, b) => {
      if (sortOrder === "title") {
        return String(a.title || "").localeCompare(String(b.title || ""));
      }

      const dateA = a.date ? new Date(a.date).getTime() : Infinity;
      const dateB = b.date ? new Date(b.date).getTime() : Infinity;

      return dateA - dateB;
    });

    return result;
  }, [
    events,
    searchTerm,
    activeCategory,
    showSavedOnly,
    savedEvents,
    sortOrder,
  ]);

  // SAVE / UNSAVE EVENTS

  const toggleSavedEvent = (eventId) => {
    if (!eventId) return;

    setSavedEvents((previous) => {
      const updated = previous.includes(eventId)
        ? previous.filter((id) => id !== eventId)
        : [...previous, eventId];

      localStorage.setItem("kmvSavedEvents", JSON.stringify(updated));

      return updated;
    });
  };

  // DEPARTMENT DETAILS COMPONENT

  const DepartmentDetails = ({ event, eventId, variant = "upcoming" }) => {
    const expanded = Boolean(expandedDepartments[eventId]);
    const department = getEventDepartment(event);

    return (
      <div
        className={`event-department-dropdown ${
          expanded ? "expanded" : ""
        } ${variant}`}
      >
        <button
          type="button"
          className="event-department-toggle"
          onClick={() => toggleDepartment(eventId)}
          aria-expanded={expanded}
        >
          <span className="event-department-toggle-left">
            <span className="event-department-icon"><FaBuildingColumns /></span>

            <span className="event-department-toggle-text">
              {expanded
                ? "Hide department details"
                : "View organizing department"}
            </span>
          </span>

          <span className="event-department-chevron">
            {expanded ? "−" : "+"}
          </span>
        </button>

        {expanded && (
          <div className="event-department-expanded">
            <span className="event-department-label">ORGANIZED BY</span>

            <strong>{department}</strong>

            <span className="event-department-description">
              Organizing department · KMV
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="kmv-home">

      {/* HERO CAROUSEL */}

      <section
        className="hero-carousel"
        style={{ backgroundImage: `url(${slide.image})` }}
      >
        <div className="hero-overlay" />

        <button
          type="button"
          className="carousel-arrow carousel-left"
          onClick={previousSlide}
          aria-label="Previous slide"
        >
          <FaChevronLeft />
        </button>

        <div className="hero-content">
          <p className="hero-tag">COLLEGE EVENT MANAGEMENT</p>

          <h1>{slide.title}</h1>

          <p className="hero-description">{slide.text}</p>

          <div className="hero-buttons">
            <button
              type="button"
              className="hero-primary-btn"
              onClick={() => handleEventAccess("/userevents")}
            >
              {slide.button}
            </button>

            <a href="/signup" className="hero-secondary-btn">
              Create Account
            </a>
          </div>
        </div>

        <button
          type="button"
          className="carousel-arrow carousel-right"
          onClick={nextSlide}
          aria-label="Next slide"
        >
          <FaChevronRight />
        </button>

        <div className="carousel-dots">
          {slides.map((item, index) => (
            <button
              type="button"
              key={item.image}
              className={
                index === currentSlide ? "carousel-dot active" : "carousel-dot"
              }
              onClick={() => setCurrentSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </section>

      {/* UPCOMING EVENTS */}

      <section className="homepage-events-section">
        <div className="homepage-events-container">
          <div className="homepage-events-header">
            <div className="homepage-events-heading">
              <span className="homepage-events-badge">
                <FaWandMagicSparkles /> EVENTHUB HIGHLIGHTS
              </span>

              <h2>
                Upcoming <span>Events</span>
              </h2>

              <p>
                Find your next opportunity to learn, compete, create and connect
                at KMV.
              </p>
            </div>

            <button
              type="button"
              className="homepage-view-all"
              onClick={() => handleEventAccess("/userevents")}
            >
              View all events <span>↗</span>
            </button>
          </div>

          {/* SEARCH AND SAVED EVENTS */}

          <div className="homepage-event-tools">
            <label className="homepage-search-box">
              <span className="homepage-search-icon">⌕</span>

              <input
                type="search"
                placeholder="Search by event, category, location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search events"
              />
            </label>

            <button
              type="button"
              className={`homepage-saved-button ${
                showSavedOnly ? "active" : ""
              }`}
              onClick={() => setShowSavedOnly((prev) => !prev)}
              aria-pressed={showSavedOnly}
            >
              <span>{showSavedOnly ? <FaHeart /> : <FaRegHeart />}</span>
              Saved events
              <span className="homepage-saved-count">
                {savedEvents.length}
              </span>
            </button>
          </div>

          {/* CATEGORY FILTERS */}

          <div
            className="homepage-event-categories"
            aria-label="Filter events by category"
          >
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={`homepage-category-chip ${
                  activeCategory === category ? "active" : ""
                }`}
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
              >
                {category}
              </button>
            ))}
          </div>

          {/* RESULTS AND SORTING */}

          {!eventsLoading && !eventsError && (
            <div className="homepage-results-row">
              <span>
                Showing {filteredEvents.length}{" "}
                {filteredEvents.length === 1 ? "event" : "events"}
                {showSavedOnly ? " · Saved" : ""}
              </span>

              <label>
                Sorted by{" "}
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  aria-label="Sort events"
                >
                  <option value="date">Date</option>
                  <option value="title">Event name</option>
                </select>
              </label>
            </div>
          )}

          {/* LOADING */}

          {eventsLoading && (
            <div className="homepage-events-loading">
              <div className="homepage-event-spinner" />
              <p>Finding upcoming events...</p>
            </div>
          )}

          {/* ERROR */}

          {!eventsLoading && eventsError && (
            <div className="homepage-events-error">
              <div style={{ fontSize: 30 }}><FaTriangleExclamation /></div>

              <h3>Unable to load events</h3>

              <p>{eventsError}</p>

              <button
                type="button"
                className="homepage-retry-button"
                onClick={() => fetchEvents()}
              >
                Try again
              </button>
            </div>
          )}

          {/* EMPTY STATE */}

          {!eventsLoading && !eventsError && filteredEvents.length === 0 && (
            <div className="homepage-no-events">
              <div className="homepage-no-events-icon">
                {showSavedOnly ? <FaRegHeart /> : <FaCalendarDays />}
              </div>

              <h3>
                {showSavedOnly
                  ? "No Saved Events Yet"
                  : searchTerm || activeCategory !== "All Events"
                    ? "No Matching Events"
                    : "No Upcoming Events"}
              </h3>

              <p>
                {showSavedOnly
                  ? "Tap the heart on an event card to save it here."
                  : "Try another search or explore all events to discover more."}
              </p>

              {(searchTerm ||
                activeCategory !== "All Events" ||
                showSavedOnly) && (
                <button
                  type="button"
                  className="homepage-retry-button"
                  onClick={() => {
                    setSearchTerm("");
                    setActiveCategory("All Events");
                    setShowSavedOnly(false);
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* UPCOMING EVENT CARDS */}

          {!eventsLoading && !eventsError && filteredEvents.length > 0 && (
            <div className="homepage-events-grid redesigned-events-grid">
              {filteredEvents.slice(0, 6).map((event, index) => {
                const eventId = getEventId(event);
                const level = getEventLevel(event);
                const isSaved = savedEvents.includes(eventId);

                return (
                  <article
                    className="homepage-event-card redesigned-event-card"
                    key={eventId || `${event.title}-${index}`}
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <div className="redesigned-event-top">
                      <span className="redesigned-event-category">
                        CATEGORY: {getEventCategory(event)}
                      </span>

                      <button
                        type="button"
                        className={`redesigned-event-save ${
                          isSaved ? "saved" : ""
                        }`}
                        onClick={() => toggleSavedEvent(eventId)}
                        aria-label={
                          isSaved ? "Remove saved event" : "Save event"
                        }
                        aria-pressed={isSaved}
                      >
                        {isSaved ? <FaHeart /> : <FaRegHeart />}
                      </button>
                    </div>

                    <h3 className="redesigned-event-title">
                      {event.title || "Untitled Event"}
                    </h3>

                    <p className="redesigned-event-description">
                      {event.description ||
                        "Discover this exciting opportunity at KMV."}
                    </p>

                    <div className="redesigned-event-meta">
                      <div className="redesigned-event-meta-item">
                        <span className="redesigned-event-meta-icon"><FaCalendarDays /></span>

                        <span className="redesigned-event-meta-value">
                          {formatDate(event.date)}
                        </span>

                        <span className="redesigned-event-meta-label">
                          {getDaysLeft(event.date) || "Event date"}
                        </span>
                      </div>

                      <div className="redesigned-event-meta-item">
                        <span className="redesigned-event-meta-icon"><FaLocationDot /></span>

                        <span className="redesigned-event-meta-value">
                          {event.location || "KMV Campus"}
                        </span>

                        <span className="redesigned-event-meta-label">
                          Location
                        </span>
                      </div>
                    </div>

                    <div className="redesigned-event-badges">
                      {level && (
                        <span className="redesigned-event-level">
                          <FaGraduationCap /> {level}
                        </span>
                      )}

                      <span className="redesigned-event-capacity">
                        <FaUsers /> {event.capacity || 0} Capacity
                      </span>
                    </div>

                    <DepartmentDetails
                      event={event}
                      eventId={`upcoming-${eventId}`}
                    />

                    <div className="redesigned-event-footer">
                      <span className="redesigned-event-footer-info">
                        <FaWandMagicSparkles /> KMV EVENTHUB
                      </span>

                      <button
                        type="button"
                        className="redesigned-event-details"
                        onClick={() => handleViewEvent(eventId)}
                      >
                        View Event <span>↗</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* EXPLORE ALL */}

          {!eventsLoading && !eventsError && (
            <div className="homepage-events-bottom">
              <button
                type="button"
                className="homepage-explore-button"
                onClick={() => handleEventAccess("/userevents")}
              >
                Explore all events <span>⟶</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ALL EVENTS ARCHIVE */}

      <section className="homepage-all-events-section">
        <div className="homepage-all-events-container">
          <div className="homepage-all-events-header">
            <div>
              <span className="homepage-all-events-eyebrow">
                <FaWandMagicSparkles /> EVENT ARCHIVE
              </span>

              <h2>
                All <span>Events</span>
              </h2>

              <p>
                Browse every approved event, with its status updated from the
                event date.
              </p>
            </div>

            <div className="homepage-all-events-count">
              {allEvents.length}{" "}
              {allEvents.length === 1 ? "event" : "events"}
            </div>
          </div>

          {eventsLoading ? (
            <div className="homepage-all-events-empty">
              Loading all events...
            </div>
          ) : eventsError ? (
            <div className="homepage-all-events-empty">
              All events could not be loaded. Please use the retry option in
              the Upcoming Events section.
            </div>
          ) : allEvents.length === 0 ? (
            <div className="homepage-all-events-empty">
              No events have been added yet.
            </div>
          ) : (
            <>
              <div className="homepage-all-events-slider-controls">
                <div className="homepage-all-events-slider-arrows">
                  <button
                    type="button"
                    className="homepage-all-events-slider-arrow"
                    onClick={() => scrollArchive(-1)}
                    aria-label="Previous events"
                  >
                    ←
                  </button>

                  <button
                    type="button"
                    className="homepage-all-events-slider-arrow"
                    onClick={() => scrollArchive(1)}
                    aria-label="Next events"
                  >
                    →
                  </button>
                </div>
              </div>

              <div
                className="homepage-all-events-grid"
                ref={archiveSliderRef}
              >
                {allEvents.map((event, index) => {
                  const status = getEventStatus(event);

                  const statusClass =
                    status === "Expired"
                      ? "expired"
                      : status === "Today"
                        ? "today"
                        : status === "Upcoming"
                          ? "upcoming"
                          : "tba";

                  const eventId = getEventId(event);

                  const isExpired = status === "Expired";

                  const isDateAvailable =
                    status === "Upcoming" || status === "Today";

                  return (
                    <article
                      className="homepage-all-event-card redesigned-event-card"
                      key={eventId || `${event.title}-${index}`}
                    >
                      <div className="redesigned-event-top">
                        <span className="redesigned-event-category">
                        CATEGORY: {getEventCategory(event)}
                      </span>

                        <span
                          className={`redesigned-archive-status ${statusClass}`}
                        >
                          ● {status === "Expired" ? "Closed" : status}
                        </span>
                      </div>

                      <h3 className="redesigned-event-title">
                        {event.title || "Untitled Event"}
                      </h3>

                      <p className="redesigned-event-description">
                        {event.description || "Discover this event at KMV."}
                      </p>

                      <div className="redesigned-event-meta">
                        <div className="redesigned-event-meta-item">
                          <span className="redesigned-event-meta-icon"><FaCalendarDays /></span>

                          <span className="redesigned-event-meta-value">
                            {formatDate(event.date)}
                          </span>

                          <span className="redesigned-event-meta-label">
                            Event date
                          </span>
                        </div>

                        <div className="redesigned-event-meta-item">
                          <span className="redesigned-event-meta-icon"><FaLocationDot /></span>

                          <span className="redesigned-event-meta-value">
                            {event.location || "KMV Campus"}
                          </span>

                          <span className="redesigned-event-meta-label">
                            Location
                          </span>
                        </div>
                      </div>

                      <div className="redesigned-event-badges">
                        {getEventLevel(event) && (
                          <span className="redesigned-event-level">
                            <FaGraduationCap /> {getEventLevel(event)}
                          </span>
                        )}

                        <span className="redesigned-event-capacity">
                          <FaUsers /> {event.capacity || 0} Capacity
                        </span>
                      </div>

                      <DepartmentDetails
                        event={event}
                        eventId={`archive-${eventId}`}
                        variant="archive"
                      />

                      <div className="redesigned-archive-actions">
                        <button
                          type="button"
                          className="redesigned-archive-button secondary"
                          onClick={() => handleViewEvent(eventId)}
                        >
                          View Details ↗
                        </button>

                        {isExpired ? (
                          <button
                            type="button"
                            className="redesigned-archive-button"
                            disabled
                          >
                            Event Ended
                          </button>
                        ) : isDateAvailable ? (
                          <button
                            type="button"
                            className="redesigned-archive-button"
                            onClick={() => handleEventAccess("/userevents")}
                          >
                            Register Now →
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="redesigned-archive-button"
                            disabled
                          >
                            Date TBA
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {/* KMV MEMORIES */}

      <section className="homepage-memories-section">
        <div className="homepage-memories-container">
          <div className="homepage-memories-header">
            <div>
              <span className="homepage-memories-eyebrow">
                THE KMV SPIRIT
              </span>

              <h2>
                Moments that make <span>memories</span>
              </h2>

              <p>
                From creative showcases to new skills and shared celebrations.
              </p>
            </div>

            <button
              type="button"
              className="homepage-memories-link"
              onClick={() => handleEventAccess("/userevents")}
            >
              Be part of it <span>↗</span>
            </button>
          </div>

          <div className="homepage-memories-carousel">
            <div className="homepage-memories-track">
              {Array.from({ length: Math.min(3, memories.length) }, (_, index) => {
                const item = memories[(memoryIndex + index) % memories.length];

                return (
                  <article
                    className="homepage-memory-card"
                    key={item.number}
                  >
                    <img
                      className="homepage-memory-image"
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                    />

                    <div className="homepage-memory-overlay" />

                    <div className="homepage-memory-content">
                      <span className="homepage-memory-number">
                        {item.number} / {item.category}
                      </span>

                      <h3>{item.title}</h3>

                      <p>{item.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <button
              type="button"
              className="homepage-memory-arrow left"
              onClick={previousMemory}
              aria-label="Previous memories"
            >
              <FaChevronLeft />
            </button>

            <button
              type="button"
              className="homepage-memory-arrow right"
              onClick={nextMemory}
              aria-label="Next memories"
            >
              <FaChevronRight />
            </button>
          </div>

          <div className="homepage-memory-dots">
            {memories.map((memory, index) => (
              <button
                type="button"
                key={memory.number}
                className={`homepage-memory-dot ${
                  index === memoryIndex ? "active" : ""
                }`}
                onClick={() => setMemoryIndex(index)}
                aria-label={`Show memory slide ${index + 1}`}
                aria-pressed={index === memoryIndex}
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};

export default Home;
