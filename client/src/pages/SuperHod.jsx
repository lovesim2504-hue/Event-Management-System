import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import emailjs from "@emailjs/browser";
import { FaEnvelope, FaUser } from "react-icons/fa6";

// =========================================================
// API
// =========================================================

const API_URL =
  "http://localhost:8000/api/v1/superadmin";

// =========================================================
// EMAILJS
// =========================================================

const EMAIL_SERVICE_ID = "service_8dwefsq";
const EMAIL_TEMPLATE_ID = "template_y2z4g8w";
const EMAIL_PUBLIC_KEY = "SWyst4JfNKNBfPmYx";

emailjs.init({
  publicKey: EMAIL_PUBLIC_KEY,
});

// =========================================================
// COMPONENT
// =========================================================

const SuperHod = () => {
  const navigate = useNavigate();

  // =====================================================
  // FORM DATA
  // =====================================================

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
    otherDepartment: "",
  });

  const [loading, setLoading] = useState(false);

  // =====================================================
  // FOOTER LOGIN CHECK
  // =====================================================

  const isUserLoggedIn = () => {
    return !!localStorage.getItem("user");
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
  // SEND HOD DETAILS EMAIL
  // =====================================================

  const sendHODDetailsEmail = async ({
    name,
    email,
    hodId,
    department,
    password,
  }) => {
    try {
      const templateParams = {
        to_name: name,
        to_email: email,

        // HOD details
        hod_id: hodId,
        department: department,
        password: password,
        role: "HOD",
      };

      const response = await emailjs.send(
        EMAIL_SERVICE_ID,
        EMAIL_TEMPLATE_ID,
        templateParams
      );

      console.log(
        "HOD details email sent successfully:",
        response.status
      );

      return {
        success: true,
        response,
      };
    } catch (error) {
      console.error(
        "HOD EmailJS Error:",
        error
      );

      return {
        success: false,
        error,
      };
    }
  };

  // =====================================================
  // CREATE HOD
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    const {
      name,
      email,
      password,
      department,
      otherDepartment,
    } = formData;

    // =====================================================
    // FINAL DEPARTMENT
    // =====================================================

    const finalDepartment =
      department === "Other"
        ? otherDepartment.trim()
        : department.trim();

    // =====================================================
    // VALIDATION
    // =====================================================

    if (
      !name.trim() ||
      !email.trim() ||
      !password.trim() ||
      !finalDepartment
    ) {
      toast.error("Please fill all fields");
      return;
    }

    // =====================================================
    // OTHER DEPARTMENT VALIDATION
    // =====================================================

    if (
      department === "Other" &&
      !otherDepartment.trim()
    ) {
      toast.error(
        "Please enter the department name"
      );
      return;
    }

    try {
      setLoading(true);

      // =====================================================
      // GET SUPER ADMIN TOKEN
      // =====================================================

      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("authToken");

      if (!token) {
        toast.error(
          "Please login as Super Admin"
        );

        navigate("/signin");
        return;
      }

      // =====================================================
      // CREATE HOD REQUEST
      // =====================================================

      const response = await fetch(
        `${API_URL}/hod/create`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password: password.trim(),
            department: finalDepartment,
          }),
        }
      );

      const data = await response.json();

      // =====================================================
      // ERROR RESPONSE
      // =====================================================

      if (!response.ok) {
        toast.error(
          data.message ||
            "Failed to create HOD"
        );

        return;
      }

      // =====================================================
      // GET GENERATED HOD ID
      // =====================================================

      const generatedHodId =
        data?.credentials?.hodId ||
        data?.hod?.hodId;

      if (!generatedHodId) {
        console.error(
          "HOD created but HOD ID was not returned:",
          data
        );

        toast.error(
          "HOD created, but HOD ID was not received"
        );

        return;
      }

      // =====================================================
      // SEND HOD DETAILS EMAIL
      // =====================================================

      const emailResult =
        await sendHODDetailsEmail({
          name: name.trim(),
          email: email.trim(),
          hodId: generatedHodId,
          department: finalDepartment,
          password: password.trim(),
        });

      // =====================================================
      // SUCCESS MESSAGE
      // =====================================================

      if (emailResult.success) {
        toast.success(
          `HOD created successfully! HOD ID: ${generatedHodId}. Details sent to email.`
        );
      } else {
        toast.success(
          `HOD created successfully! HOD ID: ${generatedHodId}`
        );

        toast.error(
          "HOD email could not be sent. Please check EmailJS."
        );
      }

      // =====================================================
      // RESET FORM
      // =====================================================

      setFormData({
        name: "",
        email: "",
        password: "",
        department: "",
        otherDepartment: "",
      });

      // =====================================================
      // GO BACK TO HOD LIST
      // =====================================================

      setTimeout(() => {
        navigate("/superadmin/hods");
      }, 1200);

    } catch (error) {
      console.error(
        "Create HOD Error:",
        error
      );

      toast.error(
        "Unable to connect to server"
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="create-hod-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="create-hod-header">

        <div>

          <p className="create-hod-small-title">
            EVENTHUB • KMV
          </p>

          <h1>
            Create HOD
          </h1>

          <p>
            Add a new Head of Department to
            EventHub.
          </p>

        </div>

        <button
          type="button"
          className="back-hod-btn"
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

      <div className="create-hod-card">

        {/* =================================================
            CARD HEADER
        ================================================= */}

        <div className="create-hod-card-header">

          <div className="hod-form-icon">
            <FaUser />
          </div>

          <div>

            <h2>
              HOD Information
            </h2>

            <p>
              Enter the details of the new
              department head.
            </p>

          </div>

        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form onSubmit={handleSubmit}>

          {/* =================================================
              NAME
          ================================================= */}

          <div className="hod-form-group">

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

          <div className="hod-form-group">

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

          <div className="hod-form-group">

            <label htmlFor="password">
              Temporary Password
            </label>

            <input
              id="password"
              type="password"
              name="password"
              placeholder="Enter temporary password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
            />

            <small>
              This password will be included in
              the HOD's account email.
            </small>

          </div>

          {/* =================================================
              DEPARTMENT
          ================================================= */}

          <div className="hod-form-group">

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

              <option value="PG Department of Computer Applications">
                PG Department of Computer Applications
              </option>

              <option value="PG Department of Commerce">
                PG Department of Commerce
              </option>

              <option value="PG Department of Retail Management">
                PG Department of Retail Management
              </option>

              <option value="PG Department of English">
                PG Department of English
              </option>

              <option value="PG Department of Punjabi">
                PG Department of Punjabi
              </option>

              <option value="PG Department of Hindi">
                PG Department of Hindi
              </option>

              <option value="PG Department of Music">
                PG Department of Music
              </option>

              <option value="PG Department of Fashion Designing">
                PG Department of Fashion Designing
              </option>

              <option value="Other">
                Other
              </option>

            </select>

            {/* =================================================
                OTHER DEPARTMENT
            ================================================= */}

            {formData.department === "Other" && (
              <div className="other-department-box">

                <label htmlFor="otherDepartment">
                  Enter Department Name
                </label>

                <input
                  id="otherDepartment"
                  type="text"
                  name="otherDepartment"
                  placeholder="Enter department name"
                  value={
                    formData.otherDepartment
                  }
                  onChange={handleChange}
                  autoFocus
                />

              </div>
            )}

          </div>

          {/* =================================================
              INSTITUTION
          ================================================= */}

          <div className="hod-institution-box">

            <div>

              <span>
                Institution
              </span>

              <strong>
                Kanya Maha Vidyalaya (KMV)
              </strong>

            </div>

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
              EMAIL INFORMATION
          ================================================= */}

          <div
            style={{
              marginTop: "18px",
              padding: "14px 16px",
              borderRadius: "10px",
              background: "#eaf1ff",
              border: "1px solid #d5e2ff",
              color: "#24478f",
              fontSize: "14px",
              lineHeight: "1.5",
            }}
          >
            <FaEnvelope /> After the HOD is created, their
            <strong> HOD ID and login details </strong>
            will be sent to the email address
            entered above.
          </div>

          {/* =================================================
              BUTTONS
          ================================================= */}

          <div className="hod-form-actions">

            <button
              type="button"
              className="cancel-hod-btn"
              onClick={() =>
                navigate("/superadmin/hods")
              }
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="create-hod-btn"
              disabled={loading}
            >
              {loading
                ? "Creating..."
                : "Create HOD"}
            </button>

          </div>

        </form>

      </div>

      

    </div>
  );
};

export default SuperHod;