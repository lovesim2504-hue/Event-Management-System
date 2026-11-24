import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaBuildingColumns, FaUser, FaUsers } from "react-icons/fa6";

const API_URL =
  "http://localhost:8000/api/v1/superadmin";

const SuperHods = () => {
  const navigate = useNavigate();

  const [hods, setHods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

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
  // FETCH HODS
  // =====================================================

  const fetchHODs = async () => {
    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        toast.error("Please login as Super Admin");
        navigate("/signin");
        return;
      }

      const response = await fetch(
        `${API_URL}/hods`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(
          data.message || "Failed to fetch HODs"
        );
        return;
      }

      setHods(data.hods || []);
    } catch (error) {
      console.error("Fetch HODs Error:", error);

      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // LOAD HODS
  // =====================================================

  useEffect(() => {
    fetchHODs();
  }, []);

  // =====================================================
  // ADD HOD
  // =====================================================

  const handleAddHOD = () => {
    navigate("/superadmin/hod/create");
  };

  // =====================================================
  // EDIT HOD
  // =====================================================

  const handleEditHOD = (hod) => {
    navigate(`/superadmin/hod/edit/${hod._id}`, {
      state: {
        hod,
      },
    });
  };

  // =====================================================
  // DELETE HOD
  // =====================================================

  const handleDeleteHOD = async (hod) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete HOD "${hod.name}"?`
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setDeletingId(hod._id);

      const token = getToken();

      if (!token) {
        toast.error("Please login as Super Admin");
        navigate("/signin");
        return;
      }

      const response = await fetch(
        `${API_URL}/hod/${hod._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(
          data.message || "Failed to delete HOD"
        );
        return;
      }

      toast.success("HOD deleted successfully");

      // Remove deleted HOD immediately from UI
      setHods((prevHods) =>
        prevHods.filter(
          (item) => item._id !== hod._id
        )
      );
    } catch (error) {
      console.error("Delete HOD Error:", error);

      toast.error("Unable to connect to server");
    } finally {
      setDeletingId(null);
    }
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="super-hods-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="super-hods-header">

        <div>
          <p className="super-hods-label">
            EVENTHUB • KMV
          </p>

          <h1>HOD Management</h1>

          <p className="super-hods-subtitle">
            Manage all Heads of Departments
            across KMV EventHub.
          </p>
        </div>

        <button
          type="button"
          className="add-hod-button"
          onClick={handleAddHOD}
        >
          <span>+</span>
          Add HOD
        </button>

      </div>

      {/* =================================================
          STATS
      ================================================= */}

      <div className="hod-stats">

        <div className="hod-stat-card">

          <div className="hod-stat-icon">
            <FaUsers />
          </div>

          <div>
            <span>Total HODs</span>

            <strong>
              {hods.length}
            </strong>
          </div>

        </div>

        <div className="hod-stat-card">

          <div className="hod-stat-icon">
            <FaBuildingColumns />
          </div>

          <div>
            <span>Institution</span>

            <strong>
              KMV
            </strong>
          </div>

        </div>

      </div>

      {/* =================================================
          HOD LIST
      ================================================= */}

      <div className="hod-list-card">

        <div className="hod-list-header">

          <div>
            <h2>All HODs</h2>

            <p>
              HOD accounts created by the
              Super Admin.
            </p>
          </div>

          <span className="hod-count">
            {hods.length} HOD
            {hods.length !== 1 ? "s" : ""}
          </span>

        </div>

        {/* =================================================
            LOADING
        ================================================= */}

        {loading && (
          <div className="hod-empty-state">

            <div className="hod-loader"></div>

            <p>
              Loading HODs...
            </p>

          </div>
        )}

        {/* =================================================
            EMPTY
        ================================================= */}

        {!loading && hods.length === 0 && (
          <div className="hod-empty-state">

            <div className="empty-hod-icon">
              <FaUser />
            </div>

            <h3>
              No HODs yet
            </h3>

            <p>
              Create the first HOD for
              your institution.
            </p>

            <button
              type="button"
              onClick={handleAddHOD}
            >
              + Create First HOD
            </button>

          </div>
        )}

        {/* =================================================
            HOD TABLE
        ================================================= */}

        {!loading && hods.length > 0 && (
          <div className="hod-table-wrapper">

            <table className="hod-table">

              <thead>
                <tr>
                  <th>HOD</th>
                  <th>HOD ID</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Institution</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {hods.map((hod) => (
                  <tr key={hod._id}>

                    {/* =================================================
                        HOD
                    ================================================= */}

                    <td>
                      <div className="hod-person">

                        <div className="hod-avatar">
                          {hod.name
                            ?.charAt(0)
                            ?.toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {hod.name}
                          </strong>

                          <small>
                            HOD
                          </small>
                        </div>

                      </div>
                    </td>

                    {/* =================================================
                        HOD ID
                    ================================================= */}

                    <td>
                      <span className="hod-id-badge">
                        {hod.hodId || "N/A"}
                      </span>
                    </td>

                    {/* =================================================
                        EMAIL
                    ================================================= */}

                    <td>
                      <span className="hod-email">
                        {hod.email}
                      </span>
                    </td>

                    {/* =================================================
                        DEPARTMENT
                    ================================================= */}

                    <td>
                      <span className="department-badge">
                        {hod.department ||
                          "Not Assigned"}
                      </span>
                    </td>

                    {/* =================================================
                        INSTITUTION
                    ================================================= */}

                    <td>
                      {hod.institutionCode ||
                        "KMV"}
                    </td>

                    {/* =================================================
                        ACTIONS
                    ================================================= */}

                    <td>
                      <div className="hod-actions">

                        <button
                          type="button"
                          className="edit-hod-btn"
                          onClick={() =>
                            handleEditHOD(hod)
                          }
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-hod-btn"
                          onClick={() =>
                            handleDeleteHOD(hod)
                          }
                          disabled={
                            deletingId ===
                            hod._id
                          }
                        >
                          {deletingId ===
                          hod._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

    </div>
  );
};

export default SuperHods;