
import toast from "react-hot-toast";
import { useEffect, useState } from "react";
import { FaCalendarDays, FaGraduationCap, FaImage, FaUsers } from "react-icons/fa6";

const API_URL = "http://localhost:8000/api/v1/events";

const getLoggedInUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const getTeacherDepartment = (user) => {
  return (
    user?.department ||
    user?.departmentName ||
    user?.profile?.department ||
    ""
  ).trim();
};

const CreateEvent = () => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    customCategory: "",
    date: "",
    time: "",
    location: "",
    capacity: "",
    banner: null,
    eventLevel: "department",
  });

  const [bannerPreview, setBannerPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const user = getLoggedInUser();
  const teacherDepartment = getTeacherDepartment(user);

  useEffect(() => {
    return () => {
      if (bannerPreview) {
        URL.revokeObjectURL(bannerPreview);
      }
    };
  }, [bannerPreview]);

  // =====================================
  // HANDLE INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "category" && value !== "Other"
        ? { customCategory: "" }
        : {}),
    }));
  };

  // =====================================
  // HANDLE BANNER CHANGE
  // =====================================

  const handleBannerChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Banner image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setFormData((prev) => ({
      ...prev,
      banner: file,
    }));

    setBannerPreview(URL.createObjectURL(file));
  };

  // =====================================
  // CREATE EVENT
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      // AUTHENTICATION

      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("authToken");

      if (!token) {
        throw new Error("Please sign in before creating an event.");
      }

      // DEPARTMENT VALIDATION

      if (!teacherDepartment) {
        throw new Error(
          "Your department is missing from your teacher account. Please contact your administrator."
        );
      }

      // CATEGORY VALIDATION

      const finalCategory =
        formData.category === "Other"
          ? formData.customCategory.trim()
          : formData.category.trim();

      if (!finalCategory) {
        throw new Error(
          formData.category === "Other"
            ? "Please enter your custom event category."
            : "Please select an event category."
        );
      }

      if (!formData.banner) {
        throw new Error("Please choose an event banner.");
      }

      // FORM DATA

      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("description", formData.description.trim());

      // CATEGORY AND DEPARTMENT ARE SEPARATE

      data.append("category", finalCategory);
      data.append("department", teacherDepartment);

      data.append("date", formData.date);
      data.append("time", formData.time);
      data.append("location", formData.location.trim());
      data.append("capacity", formData.capacity);

      data.append("eventLevel", "department");
      data.append("banner", formData.banner);

      console.log("CREATE DEPARTMENT EVENT REQUEST");
      console.log("Category:", finalCategory);
      console.log("Department:", teacherDepartment);

      // API REQUEST

      const response = await fetch(`${API_URL}/create`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: data,
      });

      const responseText = await response.text();

      let responseData;

      try {
        responseData = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Invalid server response. Status: ${response.status}`
        );
      }

      if (!response.ok) {
        throw new Error(
          responseData.message ||
            `Failed to create event (${response.status}).`
        );
      }

      const createdEvent =
        responseData.event ||
        responseData.data ||
        responseData;

      const newEvent = {
        _id:
          createdEvent._id ||
          createdEvent.id ||
          Date.now().toString(),

        title: createdEvent.title || formData.title,
        description:
          createdEvent.description || formData.description,

        category: createdEvent.category || finalCategory,
        department:
          createdEvent.department || teacherDepartment,

        date: createdEvent.date || formData.date,
        time: createdEvent.time || formData.time,
        location: createdEvent.location || formData.location,

        capacity:
          createdEvent.capacity || Number(formData.capacity),

        eventLevel: createdEvent.eventLevel || "department",
        banner: createdEvent.banner || "",
      };

      console.log("NEW EVENT:", newEvent);

      // SAVE LOCAL TEACHER EVENTS

      let existingEvents = [];

      try {
        existingEvents = JSON.parse(
          localStorage.getItem("teacherEvents") || "[]"
        );
      } catch {
        existingEvents = [];
      }

      localStorage.setItem(
        "teacherEvents",
        JSON.stringify([...existingEvents, newEvent])
      );

      // SUCCESS

      const successMessage =
        "Department event created successfully! Your event has been sent to your HOD for approval.";

      setMessage(successMessage);
      toast.success("Department event created successfully!");

      // RESET FORM

      setFormData({
        title: "",
        description: "",
        category: "",
        customCategory: "",
        date: "",
        time: "",
        location: "",
        capacity: "",
        banner: null,
        eventLevel: "department",
      });

      setBannerPreview("");

      const bannerInput = document.querySelector(
        'input[name="banner"]'
      );

      if (bannerInput) {
        bannerInput.value = "";
      }
    } catch (error) {
      console.error("CREATE EVENT ERROR:", error);

      const errorMessage =
        error.message ||
        "Something went wrong while creating the event.";

      setMessage(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // UI
  // =====================================

  return (
    <div className="create-event-page">
      <div className="event-container">

        {/* LEFT SIDE */}

        <div className="event-info">
          <div className="info-badge">
            <FaGraduationCap /> Department Event Management
          </div>

          <h1>
            Create Your
            <span> Next Event</span>
          </h1>

          <p>
            Organize technical events, workshops,
            competitions and exciting department
            activities in one place.
          </p>

          <div className="event-features">
            <div className="feature">
              <div className="feature-icon"><FaCalendarDays /></div>
              <div>
                <h3>Plan Events</h3>
                <p>Schedule events with date and time.</p>
              </div>
            </div>

            <div className="feature">
              <div className="feature-icon"><FaUsers /></div>
              <div>
                <h3>Manage Students</h3>
                <p>Set participant capacity.</p>
              </div>
            </div>

            <div className="feature">
              <div className="feature-icon"><FaImage /></div>
              <div>
                <h3>Add Event Banner</h3>
                <p>Upload an attractive event banner.</p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}

        <div className="event-form-card">
          <div className="form-header">
            <div>
              <h2>Create Department Event</h2>
              <p>Fill in the details below</p>
            </div>
          </div>

          {/* EVENT LEVEL AND DEPARTMENT */}

          <div
            style={{
              background: "#eaf1ff",
              border: "1px solid #c9d8f5",
              borderRadius: "10px",
              padding: "14px",
              marginBottom: "20px",
              color: "#24478f",
              fontSize: "14px",
            }}
          >
            <strong>Event Level:</strong> Department Level

            <br />

            <strong>Department:</strong>{" "}
            {teacherDepartment || "Department not assigned"}

            <br />

            <span style={{ fontSize: "13px", color: "#555" }}>
              Your department is taken from your teacher account.
              This event will be sent to your HOD for approval.
            </span>
          </div>

          <form onSubmit={handleSubmit}>

            {/* TITLE */}

            <div className="form-group">
              <label htmlFor="title">Event Title</label>
              <input
                id="title"
                type="text"
                name="title"
                placeholder="e.g. Hindi Poetry Competition"
                value={formData.title}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>

            {/* DESCRIPTION */}

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                placeholder="Describe your event..."
                rows="4"
                value={formData.description}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>

            {/* CATEGORY AND DATE */}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category">Event Category</label>

                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  disabled={loading}
                >
                  <option value="">Select category</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Technical">Technical</option>
                  <option value="Sports">Sports</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Competition">Competition</option>
                  <option value="Literary">Literary</option>
                  <option value="Seminar">Seminar</option>
                  <option value="Fest">Fest</option>
                  <option value="Department Activity">
                    Department Activity
                  </option>
                  <option value="Other">Other</option>
                </select>

                {formData.category === "Other" && (
                  <div
                    className="form-group custom-category-group"
                    style={{ marginTop: "12px", width: "100%" }}
                  >
                    <label htmlFor="customCategory">
                      Enter Your Category
                    </label>

                    <input
                      id="customCategory"
                      type="text"
                      name="customCategory"
                      placeholder="e.g. Photography"
                      value={formData.customCategory}
                      onChange={handleChange}
                      required
                      maxLength={60}
                      disabled={loading}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="date">Event Date</label>
                <input
                  id="date"
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* TIME AND LOCATION */}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="time">Event Time</label>
                <input
                  id="time"
                  type="text"
                  name="time"
                  placeholder="e.g. 10:30 AM"
                  value={formData.time}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="location">Location</label>
                <input
                  id="location"
                  type="text"
                  name="location"
                  placeholder="e.g. College Auditorium"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* CAPACITY */}

            <div className="form-group">
              <label htmlFor="capacity">Capacity</label>
              <input
                id="capacity"
                type="number"
                name="capacity"
                placeholder="100"
                min="1"
                value={formData.capacity}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>

            {/* BANNER */}

            <div className="form-group">
              <label htmlFor="banner">Event Banner</label>

              <input
                id="banner"
                type="file"
                name="banner"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleBannerChange}
                required
                disabled={loading}
              />

              <small className="input-help">
                JPG, PNG or WEBP • Maximum 5 MB
              </small>
            </div>

            {/* PREVIEW */}

            {bannerPreview && (
              <div className="banner-preview">
                <img
                  src={bannerPreview}
                  alt="Event banner preview"
                />
              </div>
            )}

            {/* MESSAGE */}

            {message && (
              <div
                className={
                  message.includes("successfully")
                    ? "success-message"
                    : "error-message"
                }
                role="status"
              >
                {message}
              </div>
            )}

            {/* SUBMIT */}

            <button
              type="submit"
              className="create-event-btn"
              disabled={loading}
            >
              {loading
                ? "Uploading & Creating Event..."
                : "Create Department Event →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateEvent;
