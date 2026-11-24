
import toast from "react-hot-toast";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { FaCalendarDays, FaChalkboardUser, FaCheck, FaGraduationCap, FaSignature, FaXmark } from "react-icons/fa6";

const API_URL = "http://localhost:8000/api/v1/hod";

const HodDashboard = () => {
  const navigate = useNavigate();
  const signatureInputRef = useRef(null);

  const [statistics, setStatistics] = useState(null);
  const [hod, setHod] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // SIGNATURE STATES
  const [signatureFile, setSignatureFile] = useState(null);
  const [signaturePreview, setSignaturePreview] = useState("");
  const [uploadingSignature, setUploadingSignature] = useState(false);

  // =========================================
  // FETCH HOD DASHBOARD
  // =========================================

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/signin");
        return;
      }

      const response = await fetch(`${API_URL}/dashboard`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/signin");
          return;
        }

        if (response.status === 403) {
          navigate("/");
          return;
        }

        throw new Error(
          data.message || "Failed to load dashboard"
        );
      }

      setStatistics(data.statistics);
      setHod(data.hod);

      if (data.hod?.signatureUrl) {
        setSignaturePreview(data.hod.signatureUrl);
      } else {
        setSignaturePreview("");
      }
    } catch (error) {
      console.error("HOD Dashboard Error:", error);

      setError(
        error.message || "Failed to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // =========================================
  // CHECK HOD + FETCH DATA
  // =========================================

  useEffect(() => {
    const user = localStorage.getItem("user");

    if (!user) {
      navigate("/signin");
      return;
    }

    try {
      const parsedUser = JSON.parse(user);

      if (parsedUser.role !== "hod") {
        navigate("/");
        return;
      }

      fetchDashboard();
    } catch (error) {
      console.error("User data error:", error);

      localStorage.removeItem("user");
      localStorage.removeItem("token");

      navigate("/signin");
    }
  }, [navigate, fetchDashboard]);

  // =========================================
  // CLEANUP SIGNATURE PREVIEW URL
  // =========================================

  useEffect(() => {
    return () => {
      if (signaturePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(signaturePreview);
      }
    };
  }, [signaturePreview]);

  // =========================================
  // SELECT SIGNATURE IMAGE
  // =========================================

  const handleSignatureChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error(
        "Only PNG, JPG, JPEG and WEBP images are allowed."
      );

      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Signature image must be below 2 MB.");

      event.target.value = "";
      return;
    }

    setSignatureFile(file);
    setSignaturePreview(URL.createObjectURL(file));
  };

  // =========================================
  // UPLOAD HOD SIGNATURE
  // =========================================

  const handleSignatureUpload = async () => {
    if (!signatureFile) {
      toast.error("Please select a signature image first.");
      return;
    }

    try {
      setUploadingSignature(true);

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/signin");
        return;
      }

      const formData = new FormData();

      // Must match signatureUpload.single("signature")
      formData.append("signature", signatureFile);

      const response = await fetch(`${API_URL}/signature`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to upload signature"
        );
      }

      if (!data.signatureUrl) {
        throw new Error(
          "Signature uploaded, but its URL was not returned."
        );
      }

      setHod((previous) => ({
        ...previous,
        signatureUrl: data.signatureUrl,
      }));

      setSignaturePreview(data.signatureUrl);
      setSignatureFile(null);

      if (signatureInputRef.current) {
        signatureInputRef.current.value = "";
      }

      toast.success(
        data.message || "HOD signature uploaded successfully!"
      );
    } catch (error) {
      console.error("HOD Signature Upload Error:", error);

      toast.error(
        error.message || "Failed to upload signature"
      );
    } finally {
      setUploadingSignature(false);
    }
  };

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <div className="hod-loading">
        <div className="hod-spinner"></div>
        <p>Loading HOD Dashboard...</p>
      </div>
    );
  }

  // =========================================
  // ERROR
  // =========================================

  if (error) {
    return (
      <div className="hod-dashboard-page">
        <div className="hod-error-box">
          <h3>Something went wrong</h3>

          <p>{error}</p>

          <button
            onClick={fetchDashboard}
            className="hod-retry-btn"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // =========================================
  // DASHBOARD
  // =========================================

  return (
    <main className="hod-dashboard-page">

      {/* =====================================
          HEADER
      ===================================== */}

      <section className="hod-dashboard-header">
        <div>
          <span className="hod-badge">
            EVENTHUB ADMIN
          </span>

          <h1>HOD Dashboard</h1>

          <p>
            Manage teachers, events and approvals
            from one place.
          </p>

          {hod && (
            <div className="hod-profile-info">
              <strong>{hod.name}</strong>
              <span>{hod.department}</span>

              {hod.hodId && (
                <span>{hod.hodId}</span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* =====================================
          HOD DIGITAL SIGNATURE
      ===================================== */}

      <section className="hod-signature-section">

        <div className="hod-signature-content">

          {/* COLUMN 1: HEADING */}

          <div className="hod-signature-heading">

            <span className="hod-signature-icon">
              <FaSignature />
            </span>

            <div>
              <span className="hod-signature-eyebrow">
                CERTIFICATE AUTHENTICATION
              </span>

              <h2>
                Department HOD Digital Signature
              </h2>

              <p className="hod-signature-description">
                Maintain the authenticity of departmental certificates through your verified digital signature. Your signature will appear alongside the Principal's signature on eligible certificates.
              </p>
            </div>

          </div>

          {/* COLUMN 2: SIGNATURE PREVIEW */}

          <div className="hod-signature-preview">

            <span className="hod-signature-preview-label">
              SIGNATURE PREVIEW
            </span>

            <div className="hod-signature-image-area">

              {signaturePreview ? (
                <img
                  src={signaturePreview}
                  alt="HOD digital signature"
                  className="hod-signature-image"
                />
              ) : (
                <div className="hod-signature-placeholder">
                  <span><FaSignature /></span>
                  <p>No signature uploaded yet</p>
                </div>
              )}

            </div>

            <span
              className={`hod-signature-status ${
                hod?.signatureUrl
                  ? "signature-uploaded"
                  : "signature-missing"
              }`}
            >
              {hod?.signatureUrl
                ? <><FaCheck /> Signature uploaded</>
                : "Signature not uploaded"}
            </span>

          </div>

          {/* COLUMN 3: UPLOAD FORM */}

          <div className="hod-signature-upload-area">

            <h3>
              {hod?.signatureUrl
                ? "Replace Your Signature"
                : "Upload Your Signature"}
            </h3>

            <p>
              Select a clear image of your official
              signature.
            </p>

            <div className="hod-signature-file-wrapper">
              <input
                ref={signatureInputRef}
                type="file"
                className="hod-signature-file-input"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleSignatureChange}
                disabled={uploadingSignature}
              />
            </div>

            <div className="hod-signature-requirements">
              <span>PNG, JPG, JPEG or WEBP</span>
              <span>Maximum size: 2 MB</span>
            </div>

            {signatureFile && (
              <p className="hod-selected-file">
                Selected: {signatureFile.name}
              </p>
            )}

            <button
              type="button"
              className="hod-signature-upload-btn"
              onClick={handleSignatureUpload}
              disabled={!signatureFile || uploadingSignature}
            >
              {uploadingSignature
                ? "Uploading Signature..."
                : hod?.signatureUrl
                ? "Replace Signature"
                : "Upload Signature"}
            </button>

            <p className="hod-signature-note">
              Your signature is associated with your
              HOD account and department.
            </p>

          </div>

        </div>

      </section>

      {/* =====================================
          STATISTICS
      ===================================== */}

      <section className="hod-statistics">

        {/* TOTAL TEACHERS */}

        <div className="hod-stat-card">
          <div className="hod-stat-icon teacher-icon">
            <FaChalkboardUser />
          </div>

          <div>
            <p>Total Teachers</p>
            <h2>{statistics?.teachers?.total || 0}</h2>
            <span className="stat-info">
              Teachers registered
            </span>
          </div>
        </div>

        {/* PENDING TEACHERS */}

        <div className="hod-stat-card pending-card">
          <div className="hod-stat-icon pending-icon">
            ⏳
          </div>

          <div>
            <p>Pending Teachers</p>
            <h2>{statistics?.teachers?.pending || 0}</h2>
            <span className="stat-info">
              Awaiting approval
            </span>
          </div>
        </div>

        {/* APPROVED TEACHERS */}

        <div className="hod-stat-card">
          <div className="hod-stat-icon approved-icon">
            <FaCheck />
          </div>

          <div>
            <p>Approved Teachers</p>
            <h2>{statistics?.teachers?.approved || 0}</h2>
            <span className="stat-info">
              Active teachers
            </span>
          </div>
        </div>

        {/* STUDENTS */}

        <div className="hod-stat-card">
          <div className="hod-stat-icon student-icon">
            <FaGraduationCap />
          </div>

          <div>
            <p>Total Students</p>
            <h2>{statistics?.students?.total || 0}</h2>
            <span className="stat-info">
              Registered students
            </span>
          </div>
        </div>

        {/* TOTAL EVENTS */}

        <div className="hod-stat-card">
          <div className="hod-stat-icon event-icon">
            <FaCalendarDays />
          </div>

          <div>
            <p>Total Events</p>
            <h2>{statistics?.events?.total || 0}</h2>
            <span className="stat-info">
              All events
            </span>
          </div>
        </div>

        {/* PENDING EVENTS */}

        <div className="hod-stat-card pending-card">
          <div className="hod-stat-icon pending-icon">
            ⏰
          </div>

          <div>
            <p>Pending Events</p>
            <h2>{statistics?.events?.pending || 0}</h2>
            <span className="stat-info">
              Awaiting approval
            </span>
          </div>
        </div>

        {/* APPROVED EVENTS */}

        <div className="hod-stat-card">
          <div className="hod-stat-icon approved-icon">
            <FaCheck />
          </div>

          <div>
            <p>Approved Events</p>
            <h2>{statistics?.events?.approved || 0}</h2>
            <span className="stat-info">
              Published events
            </span>
          </div>
        </div>

        {/* REJECTED */}

        <div className="hod-stat-card">
          <div className="hod-stat-icon rejected-icon">
            <FaXmark />
          </div>

          <div>
            <p>Rejected</p>

            <h2>
              {(statistics?.teachers?.rejected || 0) +
                (statistics?.events?.rejected || 0)}
            </h2>

            <span className="stat-info">
              Teachers + Events
            </span>
          </div>
        </div>

      </section>

      {/* =====================================
          QUICK ACTIONS
      ===================================== */}

      <section className="hod-actions-section">

        <div className="hod-section-heading">
          <div>
            <h2>Quick Actions</h2>

            <p>
              Manage approvals and EventHub activities.
            </p>
          </div>
        </div>

        <div className="hod-action-grid">

          {/* TEACHERS */}

          <button
            className="hod-action-card"
            onClick={() => navigate("/hod/teachers")}
          >
            <div className="action-icon">
              <FaChalkboardUser />
            </div>

            <div>
              <h3>Manage Teachers</h3>

              <p>
                Review and approve teacher registrations.
              </p>
            </div>

            <span className="action-arrow">
              →
            </span>
          </button>

          {/* EVENTS */}

          <button
            className="hod-action-card"
            onClick={() => navigate("/hod/events")}
          >
            <div className="action-icon">
              <FaCalendarDays />
            </div>

            <div>
              <h3>Manage Events</h3>

              <p>
                Review and approve submitted events.
              </p>
            </div>

            <span className="action-arrow">
              →
            </span>
          </button>

        </div>

      </section>

    </main>
  );
};

export default HodDashboard;
