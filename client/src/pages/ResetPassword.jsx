import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaEye, FaEyeSlash } from "react-icons/fa6";

const AUTH_API = "http://localhost:8000/api/v1/auth";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  // =====================================================
  // RESET PASSWORD
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ---------------------------------------------
    // TOKEN VALIDATION
    // ---------------------------------------------

    if (!token) {
      toast.error("Invalid or missing reset link.");
      return;
    }

    // ---------------------------------------------
    // PASSWORD VALIDATION
    // ---------------------------------------------

    if (!password.trim()) {
      toast.error("Please enter a new password.");
      return;
    }

    if (password.length < 8) {
      toast.error(
        "Password must be at least 8 characters long."
      );
      return;
    }

    if (!confirmPassword.trim()) {
      toast.error("Please confirm your new password.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      // IMPORTANT:
      // Backend route is:
      // POST /reset-password/:token
      //
      // Therefore token must be part of the URL.

      const response = await fetch(
        `${AUTH_API}/reset-password/${encodeURIComponent(token)}`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            password,
            newPassword: password,
          }),
        }
      );

      // ---------------------------------------------
      // READ RESPONSE SAFELY
      // ---------------------------------------------

      const data = await response.json();

      console.log("Reset Password API:", data);

      // ---------------------------------------------
      // ERROR
      // ---------------------------------------------

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to reset password."
        );
      }

      // ---------------------------------------------
      // SUCCESS
      // ---------------------------------------------

      toast.success(
        data.message ||
          "Password reset successfully."
      );

      setPassword("");
      setConfirmPassword("");

      // Go to signin after success
      setTimeout(() => {
        navigate("/signin");
      }, 1500);
    } catch (error) {
      console.error(
        "Reset password error:",
        error
      );

      toast.error(
        error.message ||
          "Something went wrong while resetting your password."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="reset-password-page">
      <div className="reset-password-card">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="reset-password-header">

          <span className="reset-password-label">
            ACCOUNT SECURITY
          </span>

          <h1>
            Reset Password
          </h1>

          <p>
            Create a new password for your
            EVENTHUB account.
          </p>

        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form onSubmit={handleSubmit}>

          {/* =================================================
              NEW PASSWORD
          ================================================= */}

          <div className="reset-password-group">

            <label htmlFor="password">
              New Password
            </label>

            <div className="reset-password-input-wrapper">

              <input
                id="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Enter new password"
                autoComplete="new-password"
                disabled={loading}
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (prev) => !prev
                  )
                }
                disabled={loading}
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword
                  ? <FaEyeSlash />
                  : <FaEye />}
              </button>

            </div>

          </div>

          {/* =================================================
              CONFIRM PASSWORD
          ================================================= */}

          <div className="reset-password-group">

            <label htmlFor="confirmPassword">
              Confirm Password
            </label>

            <div className="reset-password-input-wrapper">

              <input
                id="confirmPassword"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(
                    e.target.value
                  )
                }
                placeholder="Confirm new password"
                autoComplete="new-password"
                disabled={loading}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (prev) => !prev
                  )
                }
                disabled={loading}
                aria-label={
                  showConfirmPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showConfirmPassword
                  ? <FaEyeSlash />
                  : <FaEye />}
              </button>

            </div>

          </div>

          {/* =================================================
              SUBMIT
          ================================================= */}

          <button
            type="submit"
            disabled={loading}
            className="reset-password-submit"
          >
            {loading
              ? "Updating Password..."
              : "Update Password"}
          </button>

        </form>
      </div>
    </div>
  );
};

export default ResetPassword;