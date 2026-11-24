
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaCircleCheck, FaCircleXmark } from "react-icons/fa6";

const API_URL = "http://localhost:8000/api/v1/events";

const UpdateEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // =====================================
  // FORM DATA
  // =====================================

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    date: "",
    time: "",
    location: "",
    capacity: "",
  });

  // =====================================
  // BANNER STATES
  // =====================================

  const [bannerFile, setBannerFile] = useState(null);
  const [currentBanner, setCurrentBanner] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");

  // =====================================
  // OTHER STATES
  // =====================================

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =====================================
  // GET AUTH TOKEN
  // =====================================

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
    } catch (err) {
      console.error("Token error:", err);
      return "";
    }
  };

  // =====================================
  // CLEAN UP PREVIEW URL
  // =====================================

  useEffect(() => {
    return () => {
      if (bannerPreview) {
        URL.revokeObjectURL(bannerPreview);
      }
    };
  }, [bannerPreview]);

  // =====================================
  // FETCH EVENT
  // =====================================

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        setError("");

        const token = getToken();

        if (!token) {
          throw new Error(
            "Authentication required. Please login again."
          );
        }

        const response = await fetch(`${API_URL}/${id}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch event"
          );
        }

        const event = data.event;

        if (!event) {
          throw new Error("Event not found");
        }

        setFormData({
          title: event.title || "",
          description: event.description || "",
          category: event.category || "",
          date: event.date
            ? new Date(event.date).toISOString().split("T")[0]
            : "",
          time: event.time || "",
          location: event.location || "",
          capacity: event.capacity ?? "",
        });

        setCurrentBanner(event.banner || "");
      } catch (err) {
        console.error("Fetch event error:", err);

        setError(err.message || "Unable to load event");
        toast.error(err.message || "Unable to load event");
      } finally {
        setLoading(false);
      }
    };

    if (!id) {
      setError("Event ID is missing");
      toast.error("Event ID is missing");
      setLoading(false);
      return;
    }

    fetchEvent();
  }, [id]);

  // =====================================
  // HANDLE TEXT INPUTS
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =====================================
  // HANDLE BANNER SELECTION
  // =====================================

  const handleBannerChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      toast.error("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Banner image must be less than 5 MB.");
      toast.error("Banner image must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));

    toast.success("New banner selected.");
  };

  // =====================================
  // UPDATE EVENT
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // VALIDATION

    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.category ||
      !formData.date ||
      !formData.time.trim() ||
      !formData.location.trim() ||
      !formData.capacity
    ) {
      setError("Please fill all fields.");
      toast.error("Please fill all fields.");
      return;
    }

    if (Number(formData.capacity) <= 0) {
      setError("Capacity must be greater than 0.");
      toast.error("Capacity must be greater than 0.");
      return;
    }

    try {
      setUpdating(true);

      const token = getToken();

      if (!token) {
        throw new Error(
          "Authentication required. Please login again."
        );
      }

      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("description", formData.description.trim());
      data.append("category", formData.category);
      data.append("date", formData.date);
      data.append("time", formData.time.trim());
      data.append("location", formData.location.trim());
      data.append("capacity", Number(formData.capacity));

      // Send a banner only if the user selected a new one.
      if (bannerFile) {
        data.append("banner", bannerFile);
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: data,
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          responseData.message || "Failed to update event"
        );
      }

      setSuccess(
        "Event updated successfully and sent for HOD approval!"
      );

      toast.success(
        "Event updated successfully and sent for HOD approval!"
      );

      setTimeout(() => {
        navigate("/teacher/dashboard");
      }, 1500);
    } catch (err) {
      console.error("Update event error:", err);

      setError(err.message || "Something went wrong");
      toast.error(err.message || "Something went wrong");
    } finally {
      setUpdating(false);
    }
  };

  // =====================================
  // LOADING STATE
  // =====================================

  if (loading) {
    return (
      <div className="update-loading">
        <div className="loader"></div>
        <p>Loading event...</p>
      </div>
    );
  }

  // =====================================
  // PAGE
  // =====================================

  return (
    <div className="update-event-page">
      {/* HEADER */}

      <div className="update-event-header">
        <div>
          <h1>Update Event</h1>
          <p>Edit the details of your existing event</p>
        </div>

        <button
          type="button"
          className="back-btn"
          onClick={() => navigate("/teacher/dashboard")}
        >
          ← Back to Events
        </button>
      </div>

      {/* FORM CARD */}

      <div className="update-event-card">
        {error && (
          <div className="alert error-alert" role="alert">
            <FaCircleXmark /> {error}
          </div>
        )}

        {success && (
          <div className="alert success-alert" role="status">
            <FaCircleCheck /> {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* EVENT TITLE */}

          <div className="form-group">
            <label htmlFor="title">Event Title</label>
            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter event title"
            />
          </div>

          {/* DESCRIPTION */}

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter event description"
              rows={5}
            />
          </div>

          {/* CATEGORY */}

          <div className="form-group">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
            >
              <option value="">Select Category</option>
              <option value="Technical">Technical</option>
              <option value="Cultural">Cultural</option>
              <option value="Competition">Competition</option>
              <option value="Workshop">Workshop</option>
              <option value="Seminar">Seminar</option>
              <option value="Sports">Sports</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* EVENT DATE */}

          <div className="form-group">
            <label htmlFor="date">Event Date</label>
            <input
              id="date"
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
            />
          </div>

          {/* EVENT TIME */}

          <div className="form-group">
            <label htmlFor="time">Event Time</label>
            <input
              id="time"
              type="text"
              name="time"
              value={formData.time}
              onChange={handleChange}
              placeholder="e.g. 1:00 PM"
            />
          </div>

          {/* EVENT BANNER */}

          <div className="form-group">
            <label htmlFor="banner">Event Banner</label>

            {(bannerPreview || currentBanner) && (
              <div className="current-banner">
                <img
                  src={bannerPreview || currentBanner}
                  alt="Event banner preview"
                  className="current-banner-image"
                />
              </div>
            )}

            <input
              id="banner"
              type="file"
              name="banner"
              accept="image/*"
              onChange={handleBannerChange}
            />

            <small>
              Leave empty to keep the current banner.
              Maximum size: 5 MB.
            </small>

            {bannerFile && (
              <div className="selected-banner">
                <span>New banner selected:</span>
                <strong>{bannerFile.name}</strong>
              </div>
            )}
          </div>

          {/* LOCATION */}

          <div className="form-group">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="Enter event location"
            />
          </div>

          {/* CAPACITY */}

          <div className="form-group">
            <label htmlFor="capacity">Capacity</label>
            <input
              id="capacity"
              type="number"
              name="capacity"
              value={formData.capacity}
              onChange={handleChange}
              min="1"
              placeholder="Enter capacity"
            />
          </div>

          {/* BUTTONS */}

          <div className="form-buttons">
            <button
              type="button"
              className="cancel-btn"
              onClick={() => navigate("/teacher/dashboard")}
              disabled={updating}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="update-submit-btn"
              disabled={updating}
            >
              {updating ? "Updating..." : "Update Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateEvent;
