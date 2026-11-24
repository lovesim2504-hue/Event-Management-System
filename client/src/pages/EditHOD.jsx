import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaPen } from "react-icons/fa6";

const API_URL =
  "http://localhost:8000/api/v1/superadmin";

const EditHOD = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
  });

  // =====================================================
  // HOD ID
  // =====================================================

  const [hodId, setHodId] = useState("");

  const [loading, setLoading] = useState(false);

  // =====================================================
  // CHECK USER LOGIN
  // =====================================================

  const isUserLoggedIn = () => {
    return !!localStorage.getItem("user");
  };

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
  // LOAD HOD DATA
  // =====================================================

  useEffect(() => {
    // HOD data is passed from SuperHods page
    const hod = location.state?.hod;

    if (!hod) {
      toast.error("HOD information not found");
      navigate("/superadmin/hods");
      return;
    }

    // ===================================================
    // SET HOD ID
    // ===================================================

    setHodId(hod.hodId || "");

    // ===================================================
    // SET FORM DATA
    // ===================================================

    setFormData({
      name: hod.name || "",
      email: hod.email || "",
      password: "",
      department: hod.department || "",
    });
  }, [location.state, navigate]);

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
  // UPDATE HOD
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    const {
      name,
      email,
      password,
      department,
    } = formData;

    if (
      !name.trim() ||
      !email.trim() ||
      !department.trim()
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        toast.error("Please login as Super Admin");
        navigate("/signin");
        return;
      }

      const response = await fetch(
        `${API_URL}/hod/${id}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            department: department.trim(),

            // Only send password if entered
            ...(password.trim()
              ? {
                  password: password.trim(),
                }
              : {}),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(
          data.message || "Failed to update HOD"
        );
        return;
      }

      toast.success("HOD updated successfully!");

      setTimeout(() => {
        navigate("/superadmin/hods");
      }, 700);
    } catch (error) {
      console.error("Update HOD Error:", error);

      toast.error(
        "Unable to connect to server"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="edit-hod-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="edit-hod-header">

        <div>
          <p className="edit-hod-small-title">
            EVENTHUB • KMV
          </p>

          <h1>Edit HOD</h1>

          <p>
            Update the details of the
            Head of Department.
          </p>
        </div>

        <button
          type="button"
          className="back-edit-hod-btn"
          onClick={() =>
            navigate("/superadmin/hods")
          }
        >
          ← Back to HODs
        </button>

      </div>

      {/* =================================================
          FORM CARD
      ================================================= */}

      <div className="edit-hod-card">

        <div className="edit-hod-card-header">

          <div className="edit-hod-icon">
            <FaPen />
          </div>

          <div>
            <h2>HOD Information</h2>

            <p>
              Update the information below.
            </p>
          </div>

        </div>

        <form onSubmit={handleSubmit}>

          {/* =================================================
              HOD ID
          ================================================= */}

          <div className="edit-hod-form-group">

            <label htmlFor="hodId">
              HOD ID
            </label>

            <input
              id="hodId"
              type="text"
              name="hodId"
              value={hodId || "Not Available"}
              readOnly
              disabled
              className="hod-id-readonly-input"
            />

            <small>
              HOD ID is generated by the system
              and cannot be changed.
            </small>

          </div>

          {/* =================================================
              NAME
          ================================================= */}

          <div className="edit-hod-form-group">

            <label htmlFor="name">
              HOD Name
            </label>

            <input
              id="name"
              type="text"
              name="name"
              placeholder="Enter HOD full name"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
            />

          </div>

          {/* =================================================
              EMAIL
          ================================================= */}

          <div className="edit-hod-form-group">

            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              name="email"
              placeholder="hod@example.com"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
            />

          </div>

          {/* =================================================
              PASSWORD
          ================================================= */}

          <div className="edit-hod-form-group">

            <label htmlFor="password">
              New Password
            </label>

            <input
              id="password"
              type="password"
              name="password"
              placeholder="Leave empty to keep current password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
            />

            <small>
              Only enter a password if you
              want to change it.
            </small>

          </div>

          {/* =================================================
              DEPARTMENT
          ================================================= */}

          <div className="edit-hod-form-group">

            <label htmlFor="department">
              Department
            </label>

            <select
              id="department"
              name="department"
              value={formData.department}
              onChange={handleChange}
            >

              <option value="">
                Select Department
              </option>

              <option value="BCA">
                BCA
              </option>

              <option value="BBA">
                BBA
              </option>

              <option value="B.Com">
                B.Com
              </option>

              <option value="Computer Science">
                Computer Science
              </option>

              <option value="English">
                English
              </option>

              <option value="Commerce">
                Commerce
              </option>

              <option value="Management">
                Management
              </option>

              <option value="Other">
                Other
              </option>

            </select>

          </div>

          {/* =================================================
              INSTITUTION INFORMATION
          ================================================= */}

          <div className="edit-hod-institution-box">

            {/* HOD ID */}

            <div>
              <span>
                HOD ID
              </span>

              <strong>
                {hodId || "Not Available"}
              </strong>
            </div>

            {/* INSTITUTION */}

            <div>
              <span>
                Institution
              </span>

              <strong>
                Kanya Maha Vidyalaya (KMV)
              </strong>
            </div>

            {/* ROLE */}

            <div>
              <span>
                Role
              </span>

              <strong>
                HOD
              </strong>
            </div>

          </div>

          {/* =================================================
              BUTTONS
          ================================================= */}

          <div className="edit-hod-form-actions">

            <button
              type="button"
              className="cancel-edit-hod-btn"
              onClick={() =>
                navigate("/superadmin/hods")
              }
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="update-hod-btn"
              disabled={loading}
            >
              {loading
                ? "Updating..."
                : "Update HOD"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
};

export default EditHOD;