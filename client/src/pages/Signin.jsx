import toast from "react-hot-toast";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";

import { FaCheck, FaHandSparkles } from "react-icons/fa6";

const Signin = () => {
  const navigate = useNavigate();

  // =========================================
  // FORM DATA
  // =========================================

  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // PASSWORD VISIBILITY
  const [showPassword, setShowPassword] = useState(false);

  // =========================================
  // CHECK USER LOGIN
  // =========================================

  const isUserLoggedIn = () => {
    return !!localStorage.getItem("user");
  };

  // =========================================
  // HANDLE INPUT CHANGE
  // =========================================

  const handleChange = (e) => {
    let value = e.target.value;

    // Automatically uppercase HOD ID
    // while keeping normal email unchanged
    if (
      e.target.name === "identifier" &&
      value.toUpperCase().startsWith("KMV-HOD-")
    ) {
      value = value.toUpperCase();
    }

    setFormData({
      ...formData,
      [e.target.name]: value,
    });

    // Clear error while typing
    if (error) {
      setError("");
    }
  };

  // =========================================
  // ROLE BASED REDIRECT
  // =========================================

  const redirectUser = (user) => {
    if (user.role === "teacher") {
      navigate("/teacher/dashboard");
    } else if (user.role === "hod") {
      navigate("/hod/dashboard");
    } else if (user.role === "student") {
      navigate("/");
    } else if (user.role === "superadmin") {
      navigate("/superadmin/dashboard");
    } else {
      navigate("/");
    }
  };

  // =========================================
  // NORMAL EMAIL / HOD SIGNIN
  // =========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    // =========================================
    // GET IDENTIFIER
    // =========================================

    const identifier = formData.identifier.trim();

    // =========================================
    // BASIC VALIDATION
    // =========================================

    if (!identifier) {
      setError("Please enter your email address or HOD ID.");
      return;
    }

    if (!formData.password) {
      setError("Please enter your password.");
      return;
    }

    // =========================================
    // DETECT EMAIL OR HOD ID
    // =========================================

    const hodIdRegex = /^KMV-HOD-[A-Z0-9]+-\d{4}-\d{4}$/;

    const isHODLogin = hodIdRegex.test(
      identifier.toUpperCase()
    );

    // =========================================
    // EMAIL VALIDATION
    // =========================================

    if (!isHODLogin) {
      const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(identifier)) {
        setError(
          "Please enter a valid email address or HOD ID."
        );
        return;
      }
    }

    // =========================================
    // HOD ID VALIDATION
    // =========================================

    if (
      identifier.toUpperCase().startsWith("KMV-HOD-") &&
      !isHODLogin
    ) {
      setError(
        "Please enter a valid HOD ID. Example: KMV-HOD-BCA-2026-0001"
      );
      return;
    }

    setLoading(true);

    try {
      // =========================================
      // CREATE REQUEST BODY
      // =========================================

      let requestBody;

      if (isHODLogin) {
        // HOD LOGIN
        requestBody = {
          hodId: identifier.toUpperCase(),
          password: formData.password,
        };
      } else {
        // NORMAL EMAIL LOGIN
        requestBody = {
          email: identifier.toLowerCase(),
          password: formData.password,
        };
      }

      console.log(
        "Signin request:",
        isHODLogin
          ? {
              hodId: requestBody.hodId,
              loginType: "HOD",
            }
          : {
              email: requestBody.email,
              loginType: "EMAIL",
            }
      );

      // =========================================
      // API REQUEST
      // =========================================

      const response = await fetch(
        "https://event-management-system-backend-hxr2.onrender.com/api/v1/auth/signin",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      const data = await response.json();

      // =========================================
      // ERROR RESPONSE
      // =========================================

      if (!response.ok) {
        throw new Error(
          data.message || "Login failed"
        );
      }

      // =========================================
      // SAVE JWT TOKEN
      // =========================================

      localStorage.setItem(
        "token",
        data.token
      );

      // =========================================
      // SAVE USER
      // =========================================

      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      // =========================================
      // UPDATE NAVBAR
      // =========================================

      window.dispatchEvent(
        new Event("userLogin")
      );

      // =========================================
      // SUCCESS MESSAGE
      // =========================================

      toast.success("Login successful!");

      toast.success(
        `Welcome back, ${data.user.name}!`
      );

      // =========================================
      // REDIRECT BASED ON ROLE
      // =========================================

      redirectUser(data.user);
    } catch (error) {
      console.error(
        "Login error:",
        error
      );

      setError(
        error.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================
  // GOOGLE LOGIN
  // =========================================

  const handleGoogleLogin = async (
    credentialResponse
  ) => {
    setError("");
    setGoogleLoading(true);

    try {
      if (!credentialResponse?.credential) {
        throw new Error(
          "Google credential was not received."
        );
      }

      const response = await fetch(
        "https://event-management-system-backend-hxr2.onrender.com/api/v1/auth/google-login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            credential:
              credentialResponse.credential,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Google login failed"
        );
      }

      // =========================================
      // SAVE JWT TOKEN
      // =========================================

      localStorage.setItem(
        "token",
        data.token
      );

      // =========================================
      // SAVE USER
      // =========================================

      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      // =========================================
      // UPDATE NAVBAR
      // =========================================

      window.dispatchEvent(
        new Event("userLogin")
      );

      console.log(
        "Google login successful:",
        data
      );

      console.log(
        "Google logged-in user:",
        data.user
      );

      // =========================================
      // REDIRECT BASED ON ROLE
      // =========================================

      redirectUser(data.user);
    } catch (error) {
      console.error(
        "Google login error:",
        error
      );

      setError(
        error.message ||
          "Google login failed. Please try again."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  // =========================================
  // GOOGLE LOGIN ERROR
  // =========================================

  const handleGoogleError = () => {
    setError(
      "Google sign-in failed. Please try again."
    );
  };

  // =========================================
  // UI
  // =========================================

  return (
    <>
      {/* =================================================
          SIGNIN PAGE
      ================================================= */}

      <div className="auth-page">

        <div className="auth-container">

          {/* ================= LEFT SIDE ================= */}

          <div className="auth-left">

            <h1>
              Welcome Back
            </h1>

            <p>
              Login to manage your college events,
              registrations and participation.
            </p>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Discover upcoming events
              </p>
            </div>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Register for college events
              </p>
            </div>

            <div className="auth-feature">
              <span><FaCheck /></span>
              <p>
                Manage your activities
              </p>
            </div>

          </div>

          {/* ================= RIGHT SIDE ================= */}

          <div className="auth-form">

            <h2>
              Sign In
            </h2>

            <p className="auth-subtitle">
              Login to your account
            </p>

            {/* ================= ERROR ================= */}

            {error && (
              <div
                className="error-message"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* ================= LOGIN FORM ================= */}

            <form onSubmit={handleSubmit}>

              {/* =================================================
                  EMAIL / USER ID
              ================================================= */}

              <div className="form-group">

                <label htmlFor="signin-identifier">
                  Email / User ID
                </label>

                <input
                  id="signin-identifier"
                  type="text"
                  name="identifier"
                  placeholder="Enter your email or User ID"
                  value={formData.identifier}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />

              </div>

              {/* =================================================
                  PASSWORD
              ================================================= */}

              <div className="form-group password-group">

                <label htmlFor="signin-password">
                  Password
                </label>

                <div className="password-input-wrapper">

                  <input
                    id="signin-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />

                  {/* SHOW / HIDE PASSWORD */}

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(
                        (prev) => !prev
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

                      /* EYE OFF */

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

                      /* EYE */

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

              {/* =================================================
                  LOGIN BUTTON
              ================================================= */}

              <button
                type="submit"
                className="auth-button"
                disabled={
                  loading ||
                  googleLoading
                }
              >

                {loading
                  ? "Signing In..."
                  : "Sign In"}

              </button>

            </form>

            {/* =================================================
                OR
            ================================================= */}

            <div className="google-divider">

              <span className="divider-line"></span>

              <span className="divider-text">
                OR
              </span>

              <span className="divider-line"></span>

            </div>

            {/* =================================================
                GOOGLE LOGIN
            ================================================= */}

            <div className="google-login-container">

              {googleLoading ? (

                <p className="google-loading">
                  Signing in with Google...
                </p>

              ) : (

                <GoogleLogin
                  onSuccess={
                    handleGoogleLogin
                  }
                  onError={
                    handleGoogleError
                  }
                  useOneTap={false}
                />

              )}

            </div>

            {/* =================================================
                SIGNUP
            ================================================= */}

            <p className="auth-login-text">

              Don't have an account?{" "}

              <a href="/signup">
                Create Account
              </a>

            </p>

          </div>

        </div>

      </div>

    </>
  );
};

export default Signin;