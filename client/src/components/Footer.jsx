import React from "react";
import { Link } from "react-router-dom";

import { FaEnvelope, FaLocationDot, FaPhone } from "react-icons/fa6";

// =====================================================
// CHECK USER LOGIN
// =====================================================

function isUserLoggedIn() {
  const token = localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken");

  return !!token;
}

// =====================================================
// FOOTER
// =====================================================

const Footer = () => {
  // ---------------------------------------------------
  // Protected Events Link
  // ---------------------------------------------------

  const handleProtectedLink = (e) => {
    if (!isUserLoggedIn()) {
      e.preventDefault();
      window.location.href = "/signin";
    }
  };

  return (
    <footer className="footer">

      {/* =================================================
          MAIN FOOTER
      ================================================= */}

      <div className="footer-container">

        {/* =================================================
            ABOUT
        ================================================= */}

        <div className="footer-section footer-about">

          <h2 className="footer-logo">
            KMV Events
          </h2>

          <p className="footer-description">
            Your gateway to exciting college events,
            workshops, competitions and cultural
            activities at KMV.
          </p>

          {/* SOCIAL MEDIA */}

          <div className="footer-social">

            {/* FACEBOOK */}

            <a
              href="https://www.facebook.com/kmvjal/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="social-icon"
            >
              f
            </a>

            {/* INSTAGRAM */}

            <a
              href="https://www.instagram.com/kanyamahavidyalaya/?hl=en"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="social-icon"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect
                  x="3"
                  y="3"
                  width="18"
                  height="18"
                  rx="5"
                  ry="5"
                />

                <circle
                  cx="12"
                  cy="12"
                  r="4"
                />

                <circle
                  cx="17.5"
                  cy="6.5"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            </a>

            {/* X */}

            <a
              href="https://x.com/Kmvjal/status/1597617347296391170?s=48&t=EmBsFjZUlYfd-8czwDecEw"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X / Twitter"
              className="social-icon social-x"
            >
              𝕏
            </a>

            {/* YOUTUBE */}

            <a
              href="https://www.youtube.com/@kanyamahavidyalayajalandha4178"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="social-icon"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="currentColor"
              >
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.7 31.7 0 0 0 0 12a31.7 31.7 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.7 31.7 0 0 0 24 12a31.7 31.7 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
              </svg>
            </a>

          </div>

        </div>


        {/* =================================================
            QUICK LINKS
        ================================================= */}

        <div className="footer-section">

          <h3>
            Quick Links
          </h3>

          <Link to="/">
            Home
          </Link>

          <Link
            to="/userevents"
            onClick={handleProtectedLink}
          >
            Events
          </Link>

          <Link to="/signup">
            Create Account
          </Link>

          <Link to="/signin">
            Login
          </Link>

        </div>


        {/* =================================================
            EVENT CATEGORIES
        ================================================= */}

        <div className="footer-section">

          <h3>
            Event Categories
          </h3>

          <Link
            to="/userevents"
            onClick={handleProtectedLink}
          >
            Technical Events
          </Link>

          <Link
            to="/userevents"
            onClick={handleProtectedLink}
          >
            Cultural Events
          </Link>

          <Link
            to="/userevents"
            onClick={handleProtectedLink}
          >
            Workshops
          </Link>

          <Link
            to="/userevents"
            onClick={handleProtectedLink}
          >
            Competitions
          </Link>

        </div>


        {/* =================================================
            CONTACT
        ================================================= */}

        <div className="footer-section footer-contact">

          <h3>
            Contact Us
          </h3>

          <p>
            <span className="contact-icon">  <FaLocationDot /> </span>
            <span>
              Kanya Maha Vidyalaya,
              <br />
              Jalandhar
            </span>
          </p>

          <p>
            <span className="contact-icon">  <FaEnvelope /> </span>
            <span>
              kmvjalandhar@yahoo.com
            </span>
          </p>

          <p>
            <span className="contact-icon">  <FaPhone /> </span>
            <span>
              0181-2296605
            </span>
          </p>

          <Link
            to="/contact"
            className="footer-contact-btn"
          >
            Contact Us
          </Link>

        </div>

      </div>


      {/* =================================================
          BOTTOM FOOTER
      ================================================= */}

      <div className="footer-bottom">

        <div className="footer-bottom-container">

          <p>
            © 2026 KMV Events. All Rights Reserved.
          </p>

        </div>

      </div>

    </footer>
  );
};

export default Footer;