import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaChalkboardUser, FaCheck, FaXmark } from "react-icons/fa6";


const API_URL = "http://localhost:8000/api/v1/hod";

const HodTeachers = () => {
  const navigate = useNavigate();

  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");

  // =====================================================
  // REJECTION MODAL STATES
  // =====================================================

  const [showRejectModal, setShowRejectModal] =
    useState(false);

  const [selectedTeacher, setSelectedTeacher] =
    useState(null);

  const [rejectionReason, setRejectionReason] =
    useState("");

  // =====================================================
  // CHECK USER LOGIN FOR FOOTER LINKS
  // =====================================================

  const isUserLoggedIn = () => {
    return !!localStorage.getItem("user");
  };

  // =====================================================
  // FETCH ALL TEACHERS
  // =====================================================

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");

      if (!token || !user) {
        navigate("/signin");
        return;
      }

      let parsedUser;

      try {
        parsedUser = JSON.parse(user);
      } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/signin");
        return;
      }

      // ONLY HOD CAN ACCESS THIS PAGE

      if (parsedUser.role !== "hod") {
        navigate("/");
        return;
      }

      // GET ALL TEACHERS

      const response = await fetch(
        `${API_URL}/teachers`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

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
          data.message ||
            "Failed to load teachers"
        );
      }

      setTeachers(data.teachers || []);
    } catch (err) {
      console.error(
        "Fetch Teachers Error:",
        err
      );

      setError(
        err.message ||
          "Failed to load teachers"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // CLOSE REJECT MODAL
  // =====================================================

  const closeRejectModal = () => {
    if (updatingId) {
      return;
    }

    setShowRejectModal(false);
    setSelectedTeacher(null);
    setRejectionReason("");
  };

  // =====================================================
  // OPEN REJECT MODAL
  // =====================================================

  const openRejectModal = (teacher) => {
    setSelectedTeacher(teacher);
    setRejectionReason("");
    setShowRejectModal(true);
  };

  // =====================================================
  // UPDATE TEACHER STATUS
  // =====================================================

  const updateTeacherStatus = async (
    teacherId,
    newStatus,
    reason = ""
  ) => {
    try {
      setUpdatingId(teacherId);

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/signin");
        return;
      }

      let endpoint = "";

      if (newStatus === "approved") {
        endpoint =
          `${API_URL}/teachers/${teacherId}/approve`;
      } else if (newStatus === "rejected") {
        endpoint =
          `${API_URL}/teachers/${teacherId}/reject`;
      } else {
        throw new Error(
          "Invalid teacher status"
        );
      }

      // REJECTION REASON REQUIRED

      if (
        newStatus === "rejected" &&
        !reason.trim()
      ) {
        throw new Error(
          "Please enter a rejection reason."
        );
      }

      // SEND REQUEST

      const response = await fetch(
        endpoint,
        {
          method: "PUT",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body:
            newStatus === "rejected"
              ? JSON.stringify({
                  reason: reason.trim(),
                })
              : JSON.stringify({}),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            `Failed to ${newStatus} teacher`
        );
      }

      // UPDATE UI

      setTeachers(
        (previousTeachers) =>
          previousTeachers.map(
            (teacher) =>
              teacher._id === teacherId
                ? {
                    ...teacher,
                    status: newStatus,

                    rejectionReason:
                      newStatus ===
                      "rejected"
                        ? reason.trim()
                        : "",
                  }
                : teacher
          )
      );

      // CLOSE MODAL

      if (newStatus === "rejected") {
        setShowRejectModal(false);
        setSelectedTeacher(null);
        setRejectionReason("");
      }
    } catch (err) {
      console.error(
        "Update Teacher Status Error:",
        err
      );

      alert(
        err.message ||
          "Failed to update teacher status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================================
  // CONFIRM REJECTION
  // =====================================================

  const confirmRejectTeacher = () => {
    if (!selectedTeacher) {
      return;
    }

    const cleanReason =
      rejectionReason.trim();

    if (!cleanReason) {
      alert(
        "Please enter a reason for rejecting this teacher."
      );
      return;
    }

    updateTeacherStatus(
      selectedTeacher._id,
      "rejected",
      cleanReason
    );
  };

  // =====================================================
  // PAGE LOAD
  // =====================================================

  useEffect(() => {
    fetchTeachers();
  }, []);

  // =====================================================
  // FILTER TEACHERS
  // =====================================================

  const filteredTeachers =
    activeFilter === "all"
      ? teachers
      : teachers.filter(
          (teacher) =>
            (teacher.status ||
              "pending") ===
            activeFilter
        );

  // =====================================================
  // COUNTS
  // =====================================================

  const totalTeachers =
    teachers.length;

  const pendingTeachers =
    teachers.filter(
      (teacher) =>
        (teacher.status ||
          "pending") ===
        "pending"
    ).length;

  const approvedTeachers =
    teachers.filter(
      (teacher) =>
        teacher.status ===
        "approved"
    ).length;

  const rejectedTeachers =
    teachers.filter(
      (teacher) =>
        teacher.status ===
        "rejected"
    ).length;

  // =====================================================
  // FOOTER
  // =====================================================

 

  
  

  // =====================================================
  // MAIN PAGE
  // =====================================================

  return (
    <main className="hod-teachers-page">

      {/* PAGE HEADER */}

      <section className="hod-teachers-header">

        <div className="hod-header-content">

          {/* BREADCRUMB */}

          <div className="hod-breadcrumb">

            <button
              onClick={() =>
                navigate(
                  "/hod/dashboard"
                )
              }
            >
              Dashboard
            </button>

            <span>
              /
            </span>

            <span>
              Teachers
            </span>

          </div>

          {/* BADGE */}

          <span className="hod-admin-badge">
            EVENTHUB ADMIN
          </span>

          {/* TITLE */}

          <h1>
            Teacher Management
          </h1>

          <p>
            Review teacher registrations
            and manage their approval
            status.
          </p>

        </div>

        {/* BACK BUTTON */}

        <button
          className="hod-back-dashboard"
          onClick={() =>
            navigate(
              "/hod/dashboard"
            )
          }
        >
          ← Dashboard
        </button>

      </section>

      {/* =================================================
          STATISTICS
      ================================================= */}

      <section className="hod-teacher-stats">

        {/* TOTAL */}

        <div
          className={`hod-teacher-stat ${
            activeFilter === "all"
              ? "active"
              : ""
          }`}
          onClick={() =>
            setActiveFilter("all")
          }
        >

          <div className="hod-stat-symbol total">
            <FaChalkboardUser />
          </div>

          <div>

            <span>
              Total Teachers
            </span>

            <strong>
              {totalTeachers}
            </strong>

          </div>

        </div>

        {/* PENDING */}

        <div
          className={`hod-teacher-stat ${
            activeFilter === "pending"
              ? "active"
              : ""
          }`}
          onClick={() =>
            setActiveFilter("pending")
          }
        >

          <div className="hod-stat-symbol pending">
            ⏳
          </div>

          <div>

            <span>
              Pending
            </span>

            <strong>
              {pendingTeachers}
            </strong>

          </div>

        </div>

        {/* APPROVED */}

        <div
          className={`hod-teacher-stat ${
            activeFilter === "approved"
              ? "active"
              : ""
          }`}
          onClick={() =>
            setActiveFilter("approved")
          }
        >

          <div className="hod-stat-symbol approved">
            <FaCheck />
          </div>

          <div>

            <span>
              Approved
            </span>

            <strong>
              {approvedTeachers}
            </strong>

          </div>

        </div>

        {/* REJECTED */}

        <div
          className={`hod-teacher-stat ${
            activeFilter === "rejected"
              ? "active"
              : ""
          }`}
          onClick={() =>
            setActiveFilter("rejected")
          }
        >

          <div className="hod-stat-symbol rejected">
            <FaXmark />
          </div>

          <div>

            <span>
              Rejected
            </span>

            <strong>
              {rejectedTeachers}
            </strong>

          </div>

        </div>

      </section>

      {/* =================================================
          TEACHERS CONTENT
      ================================================= */}

      <section className="hod-teachers-container">

        {/* TOOLBAR */}

        <div className="hod-teachers-toolbar">

          <div>

            <h2>
              Registered Teachers
            </h2>

            <p>
              {activeFilter ===
              "all"
                ? "Showing all registered teachers"
                : `Showing ${activeFilter} teachers`}
            </p>

          </div>

          <button
            className="hod-refresh-button"
            onClick={fetchTeachers}
          >
            <span>
              ↻
            </span>

            Refresh
          </button>

        </div>

        {/* EMPTY STATE */}

        {filteredTeachers.length ===
        0 ? (

          <div className="hod-no-teachers">

            <div className="hod-empty-icon">
              <FaChalkboardUser />
            </div>

            <h3>
              No Teachers Found
            </h3>

            <p>
              There are no teachers in
              this category.
            </p>

            {activeFilter !==
              "all" && (
              <button
                onClick={() =>
                  setActiveFilter(
                    "all"
                  )
                }
              >
                View All Teachers
              </button>
            )}

          </div>

        ) : (

          /* TEACHERS TABLE */

          <div className="hod-teachers-table-wrapper">

            <table className="hod-teachers-table">

              <thead>

                <tr>

                  <th>
                    #
                  </th>

                  <th>
                    Teacher
                  </th>

                  <th>
                    Email
                  </th>

                  <th>
                    Registration Date
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    HOD Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {filteredTeachers.map(
                  (
                    teacher,
                    index
                  ) => {

                    const currentStatus =
                      teacher.status ||
                      "pending";

                    const isUpdating =
                      updatingId ===
                      teacher._id;

                    return (

                      <tr
                        key={
                          teacher._id
                        }
                      >

                        {/* NUMBER */}

                        <td>

                          <span className="teacher-number">
                            {index + 1}
                          </span>

                        </td>

                        {/* TEACHER */}

                        <td>

                          <div className="hod-teacher-profile">

                            <div className="hod-teacher-avatar">

                              {teacher.name
                                ?.charAt(
                                  0
                                )
                                ?.toUpperCase() ||
                                "T"}

                            </div>

                            <div className="hod-teacher-name">

                              <strong>
                                {teacher.name ||
                                  "Unknown Teacher"}
                              </strong>

                              <span>
                                Teacher
                              </span>

                            </div>

                          </div>

                        </td>

                        {/* EMAIL */}

                        <td>

                          <span className="hod-teacher-email">
                            {teacher.email ||
                              "—"}
                          </span>

                        </td>

                        {/* DATE */}

                        <td>

                          <span className="teacher-date">

                            {teacher.createdAt
                              ? new Date(
                                  teacher.createdAt
                                ).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month:
                                      "short",
                                    year:
                                      "numeric",
                                  }
                                )
                              : "—"}

                          </span>

                        </td>

                        {/* STATUS */}

                        <td>

                          <div className="teacher-status-wrapper">

                            <span
                              className={`hod-teacher-status ${currentStatus}`}
                            >

                              <span className="status-dot"></span>

                              {currentStatus
                                .charAt(
                                  0
                                )
                                .toUpperCase() +
                                currentStatus.slice(
                                  1
                                )}

                            </span>

                            {/* REJECTION REASON */}

                            {currentStatus ===
                              "rejected" &&
                              teacher.rejectionReason && (
                                <span
                                  className="teacher-rejection-reason"
                                  title={
                                    teacher.rejectionReason
                                  }
                                >
                                  Reason:{" "}
                                  {
                                    teacher.rejectionReason
                                  }
                                </span>
                              )}

                          </div>

                        </td>

                        {/* HOD ACTIONS */}

                        <td>

                          <div className="hod-teacher-actions">

                            {/* APPROVE */}

                            <button
                              className="hod-approve-btn"
                              disabled={
                                isUpdating ||
                                currentStatus ===
                                  "approved"
                              }
                              onClick={() =>
                                updateTeacherStatus(
                                  teacher._id,
                                  "approved"
                                )
                              }
                            >

                              {isUpdating &&
                              currentStatus !==
                                "approved"
                                ? "Updating..."
                                : <><FaCheck /> Approve</>}

                            </button>

                            {/* REJECT */}

                            <button
                              className="hod-reject-btn"
                              disabled={
                                isUpdating ||
                                currentStatus ===
                                  "rejected"
                              }
                              onClick={() =>
                                openRejectModal(
                                  teacher
                                )
                              }
                            >

                              {isUpdating &&
                              currentStatus !==
                                "rejected"
                                ? "Updating..."
                                : <><FaXmark /> Reject</>}

                            </button>

                          </div>

                        </td>

                      </tr>

                    );
                  }
                )}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* =================================================
          REJECT TEACHER MODAL
      ================================================= */}

      {showRejectModal &&
        selectedTeacher && (

          <div
            className="reject-modal-overlay"
            onClick={(e) => {
              if (
                e.target ===
                e.currentTarget
              ) {
                closeRejectModal();
              }
            }}
          >

            <div className="reject-modal">

              {/* HEADER */}

              <div className="reject-modal-header">

                <div className="reject-modal-icon">
                  <FaXmark />
                </div>

                <div>

                  <h2>
                    Reject Teacher
                  </h2>

                  <p>
                    Please provide a reason
                    for rejecting this teacher
                    registration.
                  </p>

                </div>

              </div>

              {/* TEACHER INFO */}

              <div className="reject-teacher-info">

                <strong>
                  {selectedTeacher.name ||
                    "Unknown Teacher"}
                </strong>

                <span>
                  {selectedTeacher.email ||
                    "—"}
                </span>

              </div>

              {/* REASON */}

              <div className="reject-reason-field">

                <label>
                  Rejection Reason
                  <span>
                    *
                  </span>
                </label>

                <textarea
                  value={
                    rejectionReason
                  }
                  onChange={(e) =>
                    setRejectionReason(
                      e.target.value
                    )
                  }
                  placeholder="Enter the reason for rejecting this teacher..."
                  rows={5}
                  maxLength={500}
                  autoFocus
                />

                <div className="reject-reason-footer">

                  <span>
                    This reason will be
                    recorded for this teacher.
                  </span>

                  <span>
                    {
                      rejectionReason.length
                    }
                    /500
                  </span>

                </div>

              </div>

              {/* ACTIONS */}

              <div className="reject-modal-actions">

                <button
                  type="button"
                  className="reject-cancel-btn"
                  disabled={
                    !!updatingId
                  }
                  onClick={
                    closeRejectModal
                  }
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="reject-confirm-btn"
                  disabled={
                    !!updatingId ||
                    !rejectionReason.trim()
                  }
                  onClick={
                    confirmRejectTeacher
                  }
                >
                  {updatingId ===
                  selectedTeacher._id
                    ? "Rejecting..."
                    : <><FaXmark /> Confirm Reject</>}
                </button>

              </div>

            </div>

          </div>
        )}

    </main>
  );
};

export default HodTeachers;