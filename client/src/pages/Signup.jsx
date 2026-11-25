import toast from "react-hot-toast";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import emailjs from "@emailjs/browser";

import { FaChampagneGlasses, FaCheck, FaRegCircle } from "react-icons/fa6";

// =====================================================
// EMAILJS CONFIGURATION
// =====================================================

const EMAILJS_SERVICE_ID = "service_8dwefsq";
const EMAILJS_TEMPLATE_ID = "template_y2z4g8w";
const EMAILJS_PUBLIC_KEY = "SWyst4JfNKNBfPmYx";

// =====================================================
// SEND ID EMAIL
// =====================================================

const sendIdEmail = async ({
  name,
  email,
  userId,
  idType,
}) => {
  try {
    const templateParams = {
      to_name: name,
      to_email: email,
      user_id: userId,
      id_type: idType,
    };

    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      {
        publicKey: EMAILJS_PUBLIC_KEY,
      }
    );

    console.log(
      "EmailJS email sent successfully:",
      response.status,
      response.text
    );

    return true;
  } catch (error) {
    console.error("EmailJS error:", error);
    return false;
  }
};

// =====================================================
// SIGNUP COMPONENT
// =====================================================

const Signup = () => {
  const navigate = useNavigate();

  // =====================================================
  // FORM DATA
  // =====================================================

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    institutionName: "",
    department: "",
    role: "student",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Student / Teacher ID
  const [generatedId, setGeneratedId] = useState("");
  const [generatedIdType, setGeneratedIdType] = useState("");

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);

  // =====================================================
  // PASSWORD VALIDATION
  // =====================================================

  const passwordRules = {
    minLength: formData.password.length >= 8,

    uppercase:
      /[A-Z]/.test(formData.password),

    lowercase:
      /[a-z]/.test(formData.password),

    number:
      /[0-9]/.test(formData.password),

    special:
      /[!@#$%^&*(),.?":{}|<>_\-\\[\]/`~+=;]/.test(
        formData.password
      ),
  };

  // =====================================================
  // HANDLE INPUT CHANGE
  // =====================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear messages
    if (error) {
      setError("");
    }

    if (success) {
      setSuccess("");
    }

    // Clear generated ID if user changes form
    if (generatedId) {
      setGeneratedId("");
      setGeneratedIdType("");
    }

    // Clear department when switching role
    if (
      name === "role" &&
      value === "student"
    ) {
      setFormData((prev) => ({
        ...prev,
        role: "student",
        department: "",
      }));
    }

    if (
      name === "role" &&
      value === "teacher"
    ) {
      setFormData((prev) => ({
        ...prev,
        role: "teacher",
        department: "",
      }));
    }
  };

  // =====================================================
  // HANDLE SIGNUP
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setGeneratedId("");
    setGeneratedIdType("");

    // =====================================================
    // VALIDATION
    // =====================================================

    if (!formData.name.trim()) {
      setError(
        "Please enter your full name."
      );
      return;
    }

    if (!formData.email.trim()) {
      setError(
        "Please enter your email address."
      );
      return;
    }

    // Email validation
    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailRegex.test(
        formData.email.trim()
      )
    ) {
      setError(
        "Please enter a valid email address."
      );
      return;
    }

    if (!formData.password) {
      setError(
        "Please enter a password."
      );
      return;
    }

    if (formData.password.length < 8) {
      setError(
        "Password must be at least 8 characters."
      );
      return;
    }

    if (!/[A-Z]/.test(formData.password)) {
      setError(
        "Password must contain at least one uppercase letter."
      );
      return;
    }

    if (!/[a-z]/.test(formData.password)) {
      setError(
        "Password must contain at least one lowercase letter."
      );
      return;
    }

    if (!/[0-9]/.test(formData.password)) {
      setError(
        "Password must contain at least one number."
      );
      return;
    }

    if (
      !/[!@#$%^&*(),.?":{}|<>_\-\\[\]/`~+=;]/.test(
        formData.password
      )
    ) {
      setError(
        "Password must contain at least one special character."
      );
      return;
    }

    if (
      !formData.institutionName.trim()
    ) {
      setError(
        "Please enter your institution name."
      );
      return;
    }

    // Department required for students
    if (
      formData.role === "student" &&
      !formData.department.trim()
    ) {
      setError(
        "Please enter your course/department."
      );
      return;
    }

    // Department required for teachers
    if (
      formData.role === "teacher" &&
      !formData.department.trim()
    ) {
      setError(
        "Please enter your department."
      );
      return;
    }

    setLoading(true);

    try {
      // =====================================================
      // CREATE ACCOUNT
      // =====================================================

      const response = await fetch(
        "https://event-management-system-backend-hxr2.onrender.com/api/v1/auth/signup",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: formData.name.trim(),

            email:
              formData.email.trim(),

            password:
              formData.password,

            institutionName:
              formData.institutionName.trim(),

            department:
              formData.department.trim(),

            role:
              formData.role,
          }),
        }
      );

      const data =
        await response.json();

      // =====================================================
      // BACKEND ERROR
      // =====================================================

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Signup failed."
        );
      }

      // =====================================================
      // STUDENT SIGNUP
      // =====================================================

      if (
        formData.role === "student"
      ) {
        const studentId =
          data?.user?.studentId ||
          data?.studentId ||
          "";

        // -------------------------------------------------
        // CHECK GENERATED ID
        // -------------------------------------------------

        if (!studentId) {
          setSuccess(
            "Account created successfully, but your Student ID was not returned."
          );

          toast.success(
            "Account created successfully!"
          );
        } else {
          // -------------------------------------------------
          // SHOW STUDENT ID
          // -------------------------------------------------

          setGeneratedId(studentId);

          setGeneratedIdType(
            "Student ID"
          );

          // -------------------------------------------------
          // SEND EMAIL
          // -------------------------------------------------

          const emailSent =
            await sendIdEmail({
              name:
                formData.name.trim(),

              email:
                formData.email.trim(),

              userId:
                studentId,

              idType:
                "Student ID",
            });

          // -------------------------------------------------
          // EMAIL SUCCESS
          // -------------------------------------------------

          if (emailSent) {
            setSuccess(
              "Account created successfully! Your Student ID has been sent to your email."
            );

            toast.success(
              "Account created! Student ID sent to your email."
            );
          }

          // -------------------------------------------------
          // EMAIL FAILED
          // -------------------------------------------------

          else {
            setSuccess(
              "Account created successfully, but we could not send the Student ID email. Please save your ID shown below."
            );

            toast.success(
              "Account created successfully!"
            );
          }
        }
      }

      // =====================================================
      // TEACHER SIGNUP
      // =====================================================

      if (
        formData.role === "teacher"
      ) {
        const teacherId =
          data?.user?.teacherId ||
          data?.teacherId ||
          "";

        // -------------------------------------------------
        // SHOW TEACHER ID
        // -------------------------------------------------

        if (teacherId) {
          setGeneratedId(
            teacherId
          );

          setGeneratedIdType(
            "Teacher ID"
          );

          // -------------------------------------------------
          // SEND TEACHER ID EMAIL
          // -------------------------------------------------

          const emailSent =
            await sendIdEmail({
              name:
                formData.name.trim(),

              email:
                formData.email.trim(),

              userId:
                teacherId,

              idType:
                "Teacher ID",
            });

          // -------------------------------------------------
          // EMAIL SUCCESS
          // -------------------------------------------------

          if (emailSent) {
            setSuccess(
              "Teacher account created successfully! Your Teacher ID has been sent to your email. Your account is waiting for HOD approval."
            );

            toast.success(
              "Teacher account created! Teacher ID sent to your email."
            );
          }

          // -------------------------------------------------
          // EMAIL FAILED
          // -------------------------------------------------

          else {
            setSuccess(
              "Teacher account created successfully, but we could not send the Teacher ID email. Please save your ID shown below. Your account is waiting for HOD approval."
            );

            toast.success(
              "Teacher account created successfully!"
            );
          }
        } else {
          setSuccess(
            "Teacher account created successfully. Your account is waiting for HOD approval."
          );

          toast.success(
            "Teacher account created successfully!"
          );
        }
      }

      // =====================================================
      // RESET FORM
      // =====================================================

      setFormData({
        name: "",
        email: "",
        password: "",
        institutionName: "",
        department: "",
        role: "student",
      });

      setShowPassword(false);

      // =====================================================
      // REDIRECT
      // =====================================================

      setTimeout(() => {
        navigate("/signin");
      }, 5000);

    } catch (error) {
      console.error(
        "Signup error:",
        error
      );

      setError(
        error.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // HANDLE PROTECTED EVENT LINKS
  // =====================================================

  const handleEventsClick = (e) => {
    if (
      !localStorage.getItem("user")
    ) {
      e.preventDefault();
      navigate("/signin");
    }
  };

  // =====================================================
  // PASSWORD RULE COMPONENT
  // =====================================================

  const PasswordRule = ({
    valid,
    children,
  }) => {
    return (
      <p
        className={
          valid
            ? "password-rule valid"
            : "password-rule"
        }
      >
        <span className="password-rule-icon">
          {valid ? <FaCheck /> : <FaRegCircle />}
        </span>

        <span>
          {children}
        </span>
      </p>
    );
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <>
      <main className="auth-page">

        <div className="auth-container">

          {/* =================================================
              LEFT SIDE
          ================================================= */}

          <div className="auth-left">

            <h1>
              Join EventHub 
            </h1>

            <p>
              Create your account and
              discover exciting college
              events, workshops and
              competitions.
            </p>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Discover college events
              </p>
            </div>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Register for events
              </p>
            </div>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Build your campus
                experience
              </p>
            </div>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Get your unique Student ID
              </p>
            </div>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Receive your ID by email
              </p>
            </div>

          </div>

          {/* =================================================
              RIGHT SIDE
          ================================================= */}

          <div className="auth-form">

            <h2>
              Create Account
            </h2>

            <p className="auth-subtitle">
              Register for your EventHub
              account
            </p>

            {/* ERROR */}

            {error && (
              <div
                className="error-message"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* SUCCESS */}

            {success && (
              <div
                className="success-message"
                role="status"
              >
                {success}
              </div>
            )}

            {/* GENERATED ID */}

            {generatedId && (
              <div
                className="student-id-success"
                role="status"
              >

                <p>
                  Your {generatedIdType}
                </p>

                <strong>
                  {generatedId}
                </strong>

                <span>
                  {generatedIdType} has also
                  been sent to your email.
                </span>

              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* NAME */}

              <div className="form-group">

                <label htmlFor="name">
                  Full Name
                </label>

                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                />

              </div>

              {/* EMAIL */}

              <div className="form-group">

                <label htmlFor="email">
                  Email
                </label>

                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />

              </div>

              {/* PASSWORD */}

              <div className="form-group password-group">

                <label htmlFor="password">
                  Password
                </label>

                <div className="password-input-wrapper">

                  <input
                    id="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    name="password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  {/* PASSWORD TOGGLE */}

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(
                        (prev) =>
                          !prev
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    title={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >

                    {showPassword ? (

                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >

                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />

                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />

                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />

                        <line
                          x1="2"
                          y1="2"
                          x2="22"
                          y2="22"
                        />

                      </svg>

                    ) : (

                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >

                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />

                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                        />

                      </svg>

                    )}

                  </button>

                </div>

              </div>

              {/* INSTITUTION */}

              <div className="form-group">

                <label htmlFor="institutionName">
                  Institution Name
                </label>

                <input
                  id="institutionName"
                  type="text"
                  name="institutionName"
                  placeholder="Enter your institution name"
                  value={
                    formData.institutionName
                  }
                  onChange={handleChange}
                  autoComplete="organization"
                  required
                />

              </div>

              {/* ROLE */}

              <div className="form-group">

                <label htmlFor="role">
                  Register As
                </label>

                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                >

                  <option value="student">
                    Student
                  </option>

                  <option value="teacher">
                    Teacher
                  </option>

                </select>

              </div>

              {/* DEPARTMENT */}

              <div className="form-group">

                <label htmlFor="department">
                  {formData.role === "student"
                    ? "Course / Department"
                    : "Department"}
                </label>

                <input
                  id="department"
                  type="text"
                  name="department"
                  placeholder={
                    formData.role === "student"
                      ? "Enter your course / department"
                      : "Enter your department"
                  }
                  value={
                    formData.department
                  }
                  onChange={handleChange}
                  required
                />

              </div>

              {/* STUDENT INFORMATION */}

              {formData.role === "student" && (
                <div className="student-id-info">

                  <span>ℹ️</span>

                  <p>
                    After registration,
                    your unique Student ID
                    will be generated
                    automatically and sent
                    to your email.
                  </p>

                </div>
              )}

              {/* TEACHER INFORMATION */}

              {formData.role === "teacher" && (
                <div className="teacher-info">

                  <span>ℹ️</span>

                  <p>
                    Teacher accounts require
                    HOD approval before you
                    can access the teacher
                    dashboard.
                  </p>

                </div>
              )}

              {/* SUBMIT */}

              <button
                type="submit"
                className="auth-button"
                disabled={loading}
              >

                {loading
                  ? "Creating Account..."
                  : "Create Account"}

              </button>

            </form>

            {/* LOGIN */}

            <p className="auth-login-text">

              Already have an account?{" "}

              <Link to="/signin">
                Sign In
              </Link>

            </p>

          </div>

        </div>

      </main>

      
    </>
  );
};

export default Signup;