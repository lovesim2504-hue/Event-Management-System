
import toast from "react-hot-toast";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaCheck } from "react-icons/fa6";

const SUPERADMIN_API =
  "http://localhost:8000/api/v1/superadmin";

const EVENT_API =
  "http://localhost:8000/api/v1/events/create";

const SuperCollegeEvent = () => {
  const navigate = useNavigate();

  // =====================================================
  // FORM DATA
  // =====================================================

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    date: "",
    time: "",
    location: "",
    capacity: "",
    banner: null,
  });

  // =====================================================
  // HODS
  // =====================================================

  const [hods, setHods] = useState([]);
  const [selectedHODs, setSelectedHODs] = useState([]);

  const [loadingHODs, setLoadingHODs] = useState(true);
  const [loading, setLoading] = useState(false);

  const [bannerPreview, setBannerPreview] = useState("");
  const [message, setMessage] = useState("");

  // =====================================================
  // GET TOKEN
  // =====================================================

  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("authToken")
    );
  };

  // =====================================================
  // CHECK SUPER ADMIN
  // =====================================================

  useEffect(() => {
    const user = JSON.parse(
      localStorage.getItem("user") || "null"
    );

    if (!user) {
      toast.error("Please sign in first.");
      navigate("/signin");
      return;
    }

    if (user.role !== "superadmin") {
      toast.error(
        "Only Super Admin can create college-level events."
      );

      navigate("/");
      return;
    }

    fetchHODs();
  }, [navigate]);

  // =====================================================
  // FETCH ALL HODS
  // =====================================================

  const fetchHODs = async () => {
    try {
      setLoadingHODs(true);

      const token = getToken();

      if (!token) {
        toast.error("Authentication required.");
        navigate("/signin");
        return;
      }

      const response = await fetch(
        `${SUPERADMIN_API}/hods`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const responseText = await response.text();

      let responseData;

      try {
        responseData = JSON.parse(responseText);
      } catch {
        throw new Error(
          "Server returned an invalid response."
        );
      }

      if (!response.ok) {
        throw new Error(
          responseData.message ||
            "Failed to fetch HODs."
        );
      }

      const fetchedHODs =
        responseData.hods ||
        responseData.data ||
        [];

      setHods(
        Array.isArray(fetchedHODs)
          ? fetchedHODs
          : []
      );
    } catch (error) {
      console.error(
        "FETCH HODS ERROR:",
        error
      );

      toast.error(
        error.message ||
          "Unable to load HODs."
      );

      setHods([]);
    } finally {
      setLoadingHODs(false);
    }
  };

  // =====================================================
  // HANDLE INPUT
  // =====================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =====================================================
  // HANDLE BANNER
  // =====================================================

  const handleBannerChange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error(
        "Please select JPG, PNG or WEBP image."
      );

      e.target.value = "";
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      toast.error(
        "Banner image must be smaller than 5 MB."
      );

      e.target.value = "";
      return;
    }

    setFormData((prev) => ({
      ...prev,
      banner: file,
    }));

    const previewUrl = URL.createObjectURL(file);

    setBannerPreview(previewUrl);
  };

  // =====================================================
  // SELECT / UNSELECT HOD
  // NO LIMIT
  // =====================================================

  const toggleHOD = (hodId) => {
    setSelectedHODs((prev) => {
      if (prev.includes(hodId)) {
        return prev.filter(
          (id) => id !== hodId
        );
      }

      return [...prev, hodId];
    });
  };

  // =====================================================
  // REMOVE SELECTED HOD
  // =====================================================

  const removeHOD = (hodId) => {
    setSelectedHODs((prev) =>
      prev.filter((id) => id !== hodId)
    );
  };

  // =====================================================
  // GET HOD NAME
  // =====================================================

  const getHODById = (hodId) => {
    return hods.find(
      (hod) =>
        String(hod._id || hod.id) ===
        String(hodId)
    );
  };

  // =====================================================
  // CREATE COLLEGE EVENT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");

    // =====================================================
    // CHECK HOD COUNT
    // No minimum / maximum limit
    // =====================================================

    if (selectedHODs.length === 0) {
      toast.error(
        "Please select at least one HOD as event in-charge."
      );

      return;
    }

    // =====================================================
    // CHECK BANNER
    // =====================================================

    if (!formData.banner) {
      toast.error(
        "Please choose an event banner."
      );

      return;
    }

    // =====================================================
    // CHECK CAPACITY
    // =====================================================

    if (
      !formData.capacity ||
      Number(formData.capacity) <= 0
    ) {
      toast.error(
        "Capacity must be greater than 0."
      );

      return;
    }

    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        toast.error(
          "Authentication required. Please sign in first."
        );

        navigate("/signin");
        return;
      }

      // =====================================================
      // FORM DATA
      // =====================================================

      const data = new FormData();

      data.append(
        "title",
        formData.title
      );

      data.append(
        "description",
        formData.description
      );

      data.append(
        "category",
        formData.category
      );

      data.append(
        "date",
        formData.date
      );

      data.append(
        "time",
        formData.time
      );

      data.append(
        "location",
        formData.location
      );

      data.append(
        "capacity",
        formData.capacity
      );

      // =====================================================
      // IMPORTANT
      // COLLEGE LEVEL IS FIXED
      // =====================================================

      data.append(
        "eventLevel",
        "college"
      );

      // =====================================================
      // SEND SELECTED HODS
      // =====================================================

      data.append(
        "inChargeHODs",
        JSON.stringify(selectedHODs)
      );

      // =====================================================
      // BANNER
      // =====================================================

      data.append(
        "banner",
        formData.banner
      );

      // =====================================================
      // DEBUG
      // =====================================================

      console.log(
        "================================="
      );

      console.log(
        "CREATE COLLEGE EVENT REQUEST"
      );

      console.log(
        "================================="
      );

      console.log(
        "Event Level:",
        "college"
      );

      console.log(
        "Selected HODs:",
        selectedHODs
      );

      console.log(
        "HOD Count:",
        selectedHODs.length
      );

      console.log(
        "Banner:",
        formData.banner?.name
      );

      // =====================================================
      // SEND REQUEST
      // =====================================================

      const response = await fetch(
        EVENT_API,
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`,
          },

          // DO NOT SET CONTENT-TYPE
          // Browser handles multipart boundary.

          body: data,
        }
      );

      const responseText =
        await response.text();

      console.log(
        "SERVER RESPONSE:",
        responseText
      );

      let responseData;

      try {
        responseData =
          JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an invalid response. Status: ${response.status}`
        );
      }

      // =====================================================
      // BACKEND ERROR
      // =====================================================

      if (!response.ok) {
        throw new Error(
          responseData.message ||
            `Failed to create event (${response.status})`
        );
      }

      // =====================================================
      // SUCCESS
      // =====================================================

      const createdEvent =
        responseData.event ||
        responseData.data ||
        responseData;

      console.log(
        "College Event Created:",
        createdEvent
      );

      toast.success(
        "College-level event created successfully!"
      );

      setMessage(
        "College-level event created successfully. The selected HODs have been assigned as in-charge."
      );

      // =====================================================
      // RESET FORM
      // =====================================================

      setFormData({
        title: "",
        description: "",
        category: "",
        date: "",
        time: "",
        location: "",
        capacity: "",
        banner: null,
      });

      setSelectedHODs([]);

      setBannerPreview("");

      // =====================================================
      // REDIRECT
      // =====================================================

      setTimeout(() => {
        navigate("/superadmin/dashboard");
      }, 1200);

    } catch (error) {
      console.error(
        "CREATE COLLEGE EVENT ERROR:",
        error
      );

      const errorMessage =
        error.message ||
        "Something went wrong while creating the college event.";

      setMessage(errorMessage);

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="super-college-event-page">

      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <div className="super-college-event-header">

        <div>

          <span className="super-event-badge">
            SUPER ADMIN
          </span>

          <h1>
            Create College Event
          </h1>

          <p>
            Create a college-wide event and assign
            HODs as event in-charge.
          </p>

        </div>

        <button
          type="button"
          className="back-btn"
          onClick={() =>
            navigate("/superadmin/dashboard")
          }
        >
          ← Dashboard
        </button>

      </div>

      {/* =====================================================
          MAIN CONTAINER
      ===================================================== */}

      <div className="super-college-event-container">

        {/* =====================================================
            EVENT INFORMATION CARD
        ===================================================== */}

        <div className="college-event-info-card">

          <div>

            <h3>
              College-Level Event
            </h3>

            <p>
              This event will be available for
              students across the entire college.
            </p>

          </div>

        </div>

        {/* =====================================================
            FORM
        ===================================================== */}

        <div className="college-event-form-card">

          <div className="form-card-header">

            <div>

              <h2>
                Event Details
              </h2>

              <p>
                Enter the information for the
                college-wide event.
              </p>

            </div>

            <div className="level-display">

              <span>
                Event Level
              </span>

              <strong>
                College
              </strong>

            </div>

          </div>

          <form onSubmit={handleSubmit}>

            {/* =================================================
                TITLE
            ================================================= */}

            <div className="form-group">

              <label>
                Event Title
              </label>

              <input
                type="text"
                name="title"
                placeholder="e.g. KMV Annual Tech Fest 2026"
                value={formData.title}
                onChange={handleChange}
                required
              />

            </div>

            {/* =================================================
                DESCRIPTION
            ================================================= */}

            <div className="form-group">

              <label>
                Event Description
              </label>

              <textarea
                name="description"
                placeholder="Describe the college-wide event..."
                rows="5"
                value={formData.description}
                onChange={handleChange}
                required
              />

            </div>

            {/* =================================================
                CATEGORY + DATE
            ================================================= */}

            <div className="form-row">

              <div className="form-group">

                <label>
                  Category
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select category
                  </option>

                  <option value="Technical">
                    Technical
                  </option>

                  <option value="Cultural">
                    Cultural
                  </option>

                  <option value="Sports">
                    Sports
                  </option>

                  <option value="Workshop">
                    Workshop
                  </option>

                  <option value="Competition">
                    Competition
                  </option>

                  <option value="Seminar">
                    Seminar
                  </option>

                  <option value="Fest">
                    College Fest
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </div>

              <div className="form-group">

                <label>
                  Event Date
                </label>

                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

            {/* =================================================
                TIME + LOCATION
            ================================================= */}

            <div className="form-row">

              <div className="form-group">

                <label>
                  Event Time
                </label>

                <input
                  type="text"
                  name="time"
                  placeholder="e.g. 10:00 AM"
                  value={formData.time}
                  onChange={handleChange}
                  required
                />

              </div>

              <div className="form-group">

                <label>
                  Location
                </label>

                <input
                  type="text"
                  name="location"
                  placeholder="e.g. KMV Auditorium"
                  value={formData.location}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

            {/* =================================================
                CAPACITY
            ================================================= */}

            <div className="form-group">

              <label>
                Maximum Student Capacity
              </label>

              <input
                type="number"
                name="capacity"
                min="1"
                placeholder="e.g. 1000"
                value={formData.capacity}
                onChange={handleChange}
                required
              />

            </div>

            {/* =================================================
                HOD ASSIGNMENT
            ================================================= */}

            <div className="hod-assignment-section">

              <div className="hod-section-header">

                <div>

                  <h3>
                    Assign HODs as In-Charge
                  </h3>

                  <p>
                    Select one or more HODs as
                    event in-charge.
                  </p>

                </div>

                {/* ACTUAL HOD COUNT */}

                <div className="hod-count">

                  <strong>
                    {selectedHODs.length}
                  </strong>

                  <span>
                    HOD
                    {selectedHODs.length !== 1
                      ? "s"
                      : ""}
                  </span>

                </div>

              </div>

              {/* =================================================
                  SELECTED HODS
              ================================================= */}

              {selectedHODs.length > 0 && (

                <div className="selected-hods">

                  <h4>
                    Selected HODs
                  </h4>

                  <div className="selected-hod-list">

                    {selectedHODs.map(
                      (hodId) => {

                        const hod =
                          getHODById(
                            hodId
                          );

                        if (!hod) {
                          return null;
                        }

                        return (

                          <div
                            key={hodId}
                            className="selected-hod-chip"
                          >

                            <div>

                              <strong>
                                {hod.name}
                              </strong>

                              <small>
                                {hod.department ||
                                  "Department not assigned"}
                              </small>

                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                removeHOD(
                                  hodId
                                )
                              }
                              aria-label="Remove HOD"
                            >
                              ×
                            </button>

                          </div>

                        );
                      }
                    )}

                  </div>

                </div>

              )}

              {/* =================================================
                  HOD LIST
              ================================================= */}

              <div className="hod-list">

                {loadingHODs ? (

                  <div className="hod-loading">
                    Loading HODs...
                  </div>

                ) : hods.length === 0 ? (

                  <div className="hod-empty">

                    <h4>
                      No HODs Found
                    </h4>

                    <p>
                      Please create HOD accounts
                      from the Super Admin dashboard
                      before creating a college event.
                    </p>

                    <button
                      type="button"
                      onClick={fetchHODs}
                    >
                      Refresh HODs
                    </button>

                  </div>

                ) : (

                  hods.map((hod) => {

                    const hodId =
                      hod._id ||
                      hod.id;

                    const isSelected =
                      selectedHODs.includes(
                        String(hodId)
                      ) ||
                      selectedHODs.includes(
                        hodId
                      );

                    return (

                      <button
                        type="button"
                        key={hodId}
                        className={`hod-option ${
                          isSelected
                            ? "selected"
                            : ""
                        }`}
                        onClick={() =>
                          toggleHOD(
                            hodId
                          )
                        }
                      >

                        <div className="hod-avatar">

                          {hod.name
                            ?.charAt(0)
                            ?.toUpperCase() ||
                            "H"}

                        </div>

                        <div className="hod-details">

                          <strong>
                            {hod.name}
                          </strong>

                          <span>
                            {hod.department ||
                              "Department not assigned"}
                          </span>

                          <small>
                            {hod.email}
                          </small>

                        </div>

                        <div className="hod-check">

                          {isSelected
                            ? <FaCheck />
                            : "+"}

                        </div>

                      </button>

                    );
                  })

                )}

              </div>

              {/* =================================================
                  HOD COUNT MESSAGE
              ================================================= */}

              <div className="hod-requirement">

                <p>

                  <strong>
                    HODs Selected:
                  </strong>{" "}

                  {selectedHODs.length}

                  {" "}

                  HOD
                  {selectedHODs.length !== 1
                    ? "s"
                    : ""}

                </p>

              </div>

            </div>

            {/* =================================================
                BANNER
            ================================================= */}

            <div className="form-group">

              <label>
                College Event Banner
              </label>

              <input
                type="file"
                name="banner"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleBannerChange}
                required
              />

              <small className="input-help">
                JPG, PNG or WEBP • Maximum 5 MB
              </small>

            </div>

            {/* =================================================
                BANNER PREVIEW
            ================================================= */}

            {bannerPreview && (

              <div className="college-banner-preview">

                <img
                  src={bannerPreview}
                  alt="College event banner preview"
                />

              </div>

            )}

            {/* =================================================
                MESSAGE
            ================================================= */}

            {message && (

              <div
                className={
                  message.includes(
                    "successfully"
                  )
                    ? "success-message"
                    : "error-message"
                }
              >

                {message}

              </div>

            )}

            {/* =================================================
                SUBMIT
            ================================================= */}

            <button
              type="submit"
              className="create-college-event-btn"
              disabled={
                loading ||
                loadingHODs
              }
            >

              {loading
                ? "Uploading & Creating Event..."
                : `Create College Event (${selectedHODs.length} HOD${
                    selectedHODs.length !== 1
                      ? "s"
                      : ""
                  }) →`}

            </button>

          </form>

        </div>

      </div>

    </div>
  );
};

export default SuperCollegeEvent;
