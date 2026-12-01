
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { FaBuilding, FaCalendarDays, FaChalkboardUser, FaChampagneGlasses, FaGraduationCap, FaLocationDot, FaSignature, FaUser } from "react-icons/fa6";

const API_BASE_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8000/api/v1"
    : "https://event-management-system-backend-hxr2.onrender.com/api/v1";

const API_URL = `${API_BASE_URL}/superadmin`;

/* =========================================================
   KMV DEPARTMENTS
========================================================= */

const DEPARTMENTS = [
  "PG Department of Computer Applications",
  "PG Department of Commerce",
  "PG Department of Retail Management",
  "PG Department of English",
  "PG Department of Punjabi",
  "PG Department of Hindi",
  "PG Department of Music",
  "PG Department of Fashion Designing",
];

/* =========================================================
   DEPARTMENT IMAGES
========================================================= */

const DEPARTMENT_IMAGES = {
  "PG Department of Computer Applications": "/computer.jpg",
  "PG Department of Commerce": "/commerce.jpg",
  "PG Department of Retail Management": "/retail.jpg",
  "PG Department of English": "/english.jpg",
  "PG Department of Punjabi": "/punjabi.jpg",
  "PG Department of Hindi": "/hindi.jpg",
  "PG Department of Music": "/music.jpg",
  "PG Department of Fashion Designing": "/fashion.jpg",
};

/* =========================================================
   DEPARTMENT SHORT NAME
========================================================= */

const getDepartmentShortName = (department) => {
  const names = {
    "PG Department of Computer Applications": "Computer Applications",
    "PG Department of Commerce": "Commerce",
    "PG Department of Retail Management": "Retail Management",
    "PG Department of English": "English",
    "PG Department of Punjabi": "Punjabi",
    "PG Department of Hindi": "Hindi",
    "PG Department of Music": "Music",
    "PG Department of Fashion Designing": "Fashion Designing",
  };

  return names[department] || department;
};

/* =========================================================
   NORMALIZE DEPARTMENT NAME
========================================================= */

const normalizeDepartment = (department) => {
  return String(department || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
};

/* =========================================================
   REPORT HELPERS
========================================================= */

const getEventReportStatus = (event) => {
  const status = String(event?.status || "pending").toLowerCase();
  if (status === "rejected") return "Rejected";
  if (status !== "approved") return "Pending";

  if (!event?.date) return "Date TBA";
  const eventDate = new Date(event.date);
  if (Number.isNaN(eventDate.getTime())) return "Date TBA";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);
  return eventDate < today ? "Completed" : "Upcoming";
};

const csvEscape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

/* =========================================================
   COMPONENT
========================================================= */

const SuperAdminDashboard = () => {
  const navigate = useNavigate();

  /* =======================================================
     STATES
  ======================================================= */

  const [dashboardData, setDashboardData] = useState({
    hods: [],
    teachers: [],
    students: [],
    events: [],
  });

  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");

  const [customDepartment, setCustomDepartment] = useState("");

  const [loading, setLoading] = useState(true);

  // Principal signature
  const [principalSignature, setPrincipalSignature] = useState(
    () => localStorage.getItem("kmvPrincipalSignature") || ""
  );

  const [signatureFile, setSignatureFile] = useState(null);
  const [signatureUploading, setSignatureUploading] = useState(false);

  /* =======================================================
     GET TOKEN
  ======================================================= */

  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("authToken")
    );
  };

  /* =======================================================
     FETCH DASHBOARD DATA
  ======================================================= */

  const fetchDashboardData = async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      }

      const token = getToken();

      if (!token) {
        toast.error("Please login as Super Admin");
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
        toast.error(
          data.message || "Failed to load Super Admin Dashboard"
        );
        return;
      }

      const newDashboardData = {
        hods: Array.isArray(data.hods)
          ? data.hods.filter(Boolean)
          : [],

        teachers: Array.isArray(data.teachers)
          ? data.teachers.filter(Boolean)
          : [],

        students: Array.isArray(data.students)
          ? data.students.filter(Boolean)
          : [],

        events: Array.isArray(data.events)
          ? data.events.filter(Boolean)
          : [],
      };

      setDashboardData(newDashboardData);
    } catch (error) {
      console.error("Super Admin Dashboard Error:", error);
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    fetchDashboardData();
  }, []);

  /* =======================================================
     PRINCIPAL SIGNATURE UPLOAD
  ======================================================= */

  const handlePrincipalSignatureUpload = async () => {
    if (!signatureFile) {
      toast.error("Please select a signature image");
      return;
    }

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(signatureFile.type)) {
      toast.error("Only PNG, JPG, JPEG and WEBP images are allowed");
      return;
    }

    if (signatureFile.size > 2 * 1024 * 1024) {
      toast.error("Signature image must be smaller than 2 MB");
      return;
    }

    try {
      setSignatureUploading(true);

      const token = getToken();

      if (!token) {
        toast.error("Please login again");
        navigate("/signin");
        return;
      }

      const formData = new FormData();
      formData.append("signature", signatureFile);

      const response = await fetch(
        `${API_URL}/principal/signature`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Signature upload failed");
        return;
      }

      if (!data.signatureUrl) {
        toast.error("Signature URL was not returned by the server");
        return;
      }

      setPrincipalSignature(data.signatureUrl);

      localStorage.setItem(
        "kmvPrincipalSignature",
        data.signatureUrl
      );

      setSignatureFile(null);

      const fileInput = document.getElementById(
        "principal-signature-file"
      );

      if (fileInput) {
        fileInput.value = "";
      }

      toast.success("Principal signature uploaded successfully");
    } catch (error) {
      console.error("Principal Signature Error:", error);
      toast.error("Unable to upload signature");
    } finally {
      setSignatureUploading(false);
    }
  };

  /* =======================================================
     ACTIVE DEPARTMENT
  ======================================================= */

  const activeDepartment = useMemo(() => {
    if (selectedDepartment === "Other") {
      return customDepartment.trim();
    }

    return selectedDepartment;
  }, [selectedDepartment, customDepartment]);

  /* =======================================================
     FILTER DATA
  ======================================================= */

  const filteredData = useMemo(() => {
    if (selectedDepartment === "All Departments") {
      return dashboardData;
    }

    if (
      selectedDepartment === "Other" &&
      !customDepartment.trim()
    ) {
      return {
        hods: [],
        teachers: [],
        students: [],
        events: [],
      };
    }

    const department = normalizeDepartment(activeDepartment);

    const hods = dashboardData.hods.filter(
      (hod) =>
        hod &&
        normalizeDepartment(hod.department) === department
    );

    const teachers = dashboardData.teachers.filter(
      (teacher) =>
        teacher &&
        normalizeDepartment(teacher.department) === department
    );

    const students = dashboardData.students.filter(
      (student) =>
        student &&
        normalizeDepartment(student.department) === department
    );

    const events = dashboardData.events.filter((event) => {
      if (!event) return false;

      const eventDepartment =
        event.department ||
        event.organizer?.department ||
        "";

      return normalizeDepartment(eventDepartment) === department;
    });

    return {
      hods,
      teachers,
      students,
      events,
    };
  }, [
    selectedDepartment,
    customDepartment,
    activeDepartment,
    dashboardData,
  ]);

  /* =======================================================
     TOTAL STATISTICS
  ======================================================= */

  const stats = {
    departments:
      selectedDepartment === "All Departments"
        ? DEPARTMENTS.length
        : activeDepartment
          ? 1
          : 0,

    hods: filteredData.hods.length,
    teachers: filteredData.teachers.length,
    students: filteredData.students.length,
    events: filteredData.events.length,
  };

  /* =======================================================
     DEPARTMENT REPORT SUMMARY
  ======================================================= */

  const departmentReport = useMemo(() => {
    const events = filteredData.events || [];
    const report = {
      total: events.length,
      approved: 0,
      pending: 0,
      rejected: 0,
      completed: 0,
      upcoming: 0,
      dateTba: 0,
    };

    events.forEach((event) => {
      const status = getEventReportStatus(event);
      if (status === "Completed") report.completed += 1;
      else if (status === "Upcoming") report.upcoming += 1;
      else if (status === "Rejected") report.rejected += 1;
      else if (status === "Pending") report.pending += 1;
      else report.dateTba += 1;

      if (String(event.status || "pending").toLowerCase() === "approved") {
        report.approved += 1;
      }
    });

    return report;
  }, [filteredData.events]);

  const handleExportDepartmentReport = () => {
    if (selectedDepartment === "All Departments" || !activeDepartment) {
      toast.error("Please select a department first");
      return;
    }

    const rows = [
      ["KMV EVENTHUB - DEPARTMENT REPORT"],
      ["Department", activeDepartment],
      ["Generated On", new Date().toLocaleString("en-IN")],
      [],
      ["SUMMARY"],
      ["HODs", filteredData.hods.length],
      ["Teachers", filteredData.teachers.length],
      ["Students", filteredData.students.length],
      ["Total Events", departmentReport.total],
      ["Approved Events", departmentReport.approved],
      ["Pending Events", departmentReport.pending],
      ["Rejected Events", departmentReport.rejected],
      ["Completed Events", departmentReport.completed],
      ["Upcoming Events", departmentReport.upcoming],
      ["Events with Date TBA", departmentReport.dateTba],
      [],
      ["EVENT DETAILS"],
      ["Event Title", "Category", "Date", "Time", "Location", "Approval Status", "Report Status"],
      ...filteredData.events.map((event) => [
        event.title || "Untitled Event",
        event.category || "—",
        event.date || "—",
        event.time || "—",
        event.location || "—",
        event.status || "pending",
        getEventReportStatus(event),
      ]),
    ];

    const csv = "\uFEFF" + rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${getDepartmentShortName(activeDepartment).replace(/[^a-z0-9]+/gi, "-")}-report.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Department report exported successfully");
  };

  const handlePrintDepartmentReport = () => {
    if (selectedDepartment === "All Departments" || !activeDepartment) {
      toast.error("Please select a department first");
      return;
    }

    const popup = window.open("", "_blank", "width=1000,height=800");
    if (!popup) {
      toast.error("Please allow pop-ups to print the report");
      return;
    }

    const eventRows = filteredData.events.map((event) => `
      <tr><td>${event.title || "Untitled Event"}</td><td>${event.category || "—"}</td>
      <td>${event.date || "—"}</td><td>${event.location || "—"}</td>
      <td>${event.status || "pending"}</td><td>${getEventReportStatus(event)}</td></tr>
    `).join("");

    popup.document.write(`<!doctype html><html><head><title>Department Report</title>
      <style>body{font-family:Arial,sans-serif;padding:32px;color:#49372e}h1,h2{color:#49372e}
      .meta{color:#766458;margin-bottom:24px}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}
      .stat{border:1px solid #d8bfa6;padding:14px;border-radius:8px}.stat b{display:block;font-size:22px;margin-top:6px}
      table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #d8bfa6;padding:9px;text-align:left;font-size:12px}
      th{background:#f5ede3} @media print{button{display:none}}</style></head><body>
      <h1>KMV EVENTHUB</h1><h2>Department Activity Report</h2>
      <div class="meta"><b>Department:</b> ${activeDepartment}<br><b>Generated:</b> ${new Date().toLocaleString("en-IN")}</div>
      <div class="stats">
        <div class="stat">HODs<b>${filteredData.hods.length}</b></div><div class="stat">Teachers<b>${filteredData.teachers.length}</b></div>
        <div class="stat">Students<b>${filteredData.students.length}</b></div><div class="stat">Total Events<b>${departmentReport.total}</b></div>
        <div class="stat">Completed Events<b>${departmentReport.completed}</b></div><div class="stat">Upcoming Events<b>${departmentReport.upcoming}</b></div>
        <div class="stat">Pending Events<b>${departmentReport.pending}</b></div><div class="stat">Rejected Events<b>${departmentReport.rejected}</b></div>
        <div class="stat">Approved Events<b>${departmentReport.approved}</b></div>
      </div><h2>Event Details</h2><table><thead><tr><th>Event</th><th>Category</th><th>Date</th><th>Location</th><th>Approval</th><th>Activity</th></tr></thead>
      <tbody>${eventRows || '<tr><td colspan="6">No events found</td></tr>'}</tbody></table>
      <p style="margin-top:40px">Report generated by KMV EVENTHUB</p><script>window.onload=()=>window.print();</script></body></html>`);
    popup.document.close();
  };

  /* =======================================================
     GET DEPARTMENT IMAGE
  ======================================================= */

  const getDepartmentImage = (department) => {
    return DEPARTMENT_IMAGES[department] || "/default.jpg";
  };

  /* =======================================================
     CLICK DEPARTMENT IMAGE
  ======================================================= */

  const handleDepartmentClick = (department) => {
    setSelectedDepartment(department);
    setCustomDepartment("");

    setTimeout(() => {
      document
        .getElementById("selected-department")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 150);
  };

  /* =======================================================
     DEPARTMENT SELECT
  ======================================================= */

  const handleDepartmentChange = (e) => {
    const value = e.target.value;

    setSelectedDepartment(value);

    if (value !== "Other") {
      setCustomDepartment("");
    }
  };

  /* =======================================================
     CREATE HOD
  ======================================================= */

  const handleCreateHOD = () => {
    navigate("/superadmin/hod/create");
  };

  /* =======================================================
     IMAGE FALLBACK
  ======================================================= */

  const handleImageError = (e) => {
    if (!e.currentTarget.dataset.fallback) {
      e.currentTarget.dataset.fallback = "true";
      e.currentTarget.src = "/default.jpg";
    }
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="superadmin-dashboard">
      <style>
        {`

          .kmv-departments-wrapper {
            margin-top: 35px;
          }

          .kmv-department-heading {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 20px;
            margin-bottom: 30px;
          }

          .kmv-department-heading-left {
            flex: 1;
          }

          .kmv-section-label {
            display: inline-block;
            color: #315bb5;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 1.8px;
            margin-bottom: 8px;
          }

          .kmv-department-heading h2 {
            margin: 0;
            font-size: 32px;
            color: #1d2a44;
          }

          .kmv-department-heading p {
            margin: 8px 0 0;
            color: #718096;
            font-size: 15px;
          }

          .kmv-department-count {
            background: #eaf1ff;
            color: #315bb5;
            padding: 9px 16px;
            border-radius: 30px;
            font-size: 13px;
            font-weight: 700;
            white-space: nowrap;
          }

          .kmv-department-image-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 45px 30px;
          }

          .kmv-department-image-card {
            cursor: pointer;
            text-align: center;
            padding: 10px;
            border-radius: 24px;
            transition: all 0.3s ease;
            background: transparent;
          }

          .kmv-department-image-card:hover {
            transform: translateY(-7px);
          }

          .kmv-department-image-card.active {
            background: #f5efe7;
          }

          .kmv-department-image-circle {
            width: 190px;
            height: 190px;
            max-width: 100%;
            margin: 0 auto;
            position: relative;
            border-radius: 50%;
            overflow: hidden;
            background: #eaf1ff;
            border: 7px solid #ffffff;
            box-shadow:
              0 10px 30px rgba(49, 91, 181, 0.14),
              0 0 0 1px rgba(49, 91, 181, 0.08);
            transition: all 0.35s ease;
          }

          .kmv-department-image-card:hover
          .kmv-department-image-circle {
            transform: scale(1.045);
            box-shadow:
              0 16px 38px rgba(49, 91, 181, 0.22),
              0 0 0 5px #eaf1ff;
          }

          .kmv-department-image-circle img {
            width: 100%;
            height: 100%;
            display: block;
            object-fit: cover;
            transition: transform 0.45s ease;
          }

          .kmv-department-image-card:hover
          .kmv-department-image-circle img {
            transform: scale(1.08);
          }

          .kmv-department-image-card h3 {
            margin: 18px auto 0;
            max-width: 250px;
            color: #253858;
            font-size: 17px;
            line-height: 1.4;
            font-weight: 700;
          }

          .kmv-custom-department-box {
            margin-top: 25px;
            padding: 22px;
            border-radius: 18px;
            background: #f5efe7;
            border: 1px solid #eadfce;
          }

          .kmv-custom-department-box label {
            display: block;
            font-size: 13px;
            font-weight: 700;
            color: #315bb5;
            margin-bottom: 8px;
          }

          .kmv-custom-department-box input {
            width: 100%;
            box-sizing: border-box;
            padding: 12px 14px;
            border: 1px solid #d9dee8;
            border-radius: 10px;
            outline: none;
            font-size: 14px;
            background: white;
          }

          .kmv-custom-department-box input:focus {
            border-color: #315bb5;
            box-shadow: 0 0 0 3px rgba(49,91,181,0.10);
          }

          /* PRINCIPAL SIGNATURE */

          .principal-signature-section {
            width: 100%;
            max-width: 1500px;
            margin: 30px auto;
            padding: 28px;
            box-sizing: border-box;
            display: grid;
            grid-template-columns: 1.5fr 1fr;
            gap: 30px;
            align-items: center;
            background: #f5ede3;
            border: 1px solid #e5d5c3;
            border-radius: 20px;
            box-shadow: 0 8px 25px rgba(73,55,46,0.07);
          }

          .principal-signature-info h2 {
            margin: 8px 0;
            color: #49372e;
            font-size: 25px;
          }

          .principal-signature-info p {
            color: #766458;
            line-height: 1.6;
          }

          .signature-upload-controls {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            margin: 18px 0 12px;
          }

          .signature-upload-controls input {
            max-width: 100%;
            padding: 10px;
            background: #fff;
            border: 1px solid #d8bfa6;
            border-radius: 9px;
          }

          .signature-upload-controls button {
            padding: 11px 20px;
            border: none;
            border-radius: 9px;
            background: #49372e;
            color: #fff;
            font-weight: 700;
            cursor: pointer;
          }

          .signature-upload-controls button:disabled {
            opacity: 0.55;
            cursor: not-allowed;
          }

          .principal-signature-info small {
            color: #766458;
          }

          .principal-signature-preview {
            min-height: 150px;
            padding: 20px;
            border: 1px dashed #b78a62;
            border-radius: 15px;
            background: #fff;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
          }

          .principal-signature-preview img {
            width: 100%;
            max-width: 230px;
            height: 85px;
            object-fit: contain;
          }

          .principal-signature-preview span {
            color: #49372e;
            font-weight: 700;
          }

          .signature-empty {
            text-align: center;
            color: #927c6b;
          }

          .signature-empty span {
            font-size: 35px;
          }

          .department-report-panel {
            margin: 26px 0;
            padding: 25px;
            border: 1px solid #e5d5c3;
            border-radius: 20px;
            background: linear-gradient(135deg, #fffaf4, #f5ede3);
            box-shadow: 0 8px 24px rgba(73,55,46,0.06);
          }
          .department-report-top { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; }
          .department-report-top h3 { margin:5px 0; color:#49372e; font-size:22px; }
          .department-report-top p { margin:5px 0 0; color:#766458; }
          .department-report-actions { display:flex; gap:10px; flex-wrap:wrap; }
          .department-report-actions button { border:0; border-radius:9px; padding:11px 16px; background:#49372e; color:#fff; font-weight:700; cursor:pointer; }
          .department-report-actions button.secondary { background:#b78a62; }
          .department-report-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:13px; margin-top:22px; }
          .department-report-metric { background:#fff; border:1px solid #eadfce; border-radius:13px; padding:16px; }
          .department-report-metric span { display:block; color:#806e60; font-size:12px; font-weight:700; }
          .department-report-metric strong { display:block; margin-top:7px; color:#49372e; font-size:27px; }
          .department-report-note { margin:16px 0 0; color:#806e60; font-size:12px; line-height:1.6; }
          @media (max-width: 800px) { .department-report-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
          @media (max-width: 480px) { .department-report-grid { grid-template-columns:1fr 1fr; } .department-report-panel { padding:17px; } }

          @media (max-width: 1100px) {
            .kmv-department-image-grid {
              grid-template-columns: repeat(3, minmax(0, 1fr));
            }
          }

          @media (max-width: 800px) {
            .kmv-department-image-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 28px 18px;
            }

            .kmv-department-image-circle {
              width: 165px;
              height: 165px;
            }

            .kmv-department-heading {
              align-items: flex-start;
              flex-direction: column;
            }
          }

          @media (max-width: 700px) {
            .principal-signature-section {
              grid-template-columns: 1fr;
              padding: 20px;
            }
          }

          @media (max-width: 520px) {
            .kmv-department-image-grid {
              grid-template-columns: 1fr;
            }

            .kmv-department-image-circle {
              width: 185px;
              height: 185px;
            }

            .kmv-department-heading h2 {
              font-size: 26px;
            }
          }

        `}
      </style>

      {/* HEADER */}

      <div className="superadmin-header">
        <div>
          <p className="superadmin-eyebrow">
            EVENTHUB • KMV
          </p>

          <h1>Super Admin Dashboard</h1>

          <p className="superadmin-subtitle">
            Monitor departments, HODs, teachers, students
            and events from one place.
          </p>
        </div>

        <div className="superadmin-header-actions">
          <button
            type="button"
            className="refresh-dashboard-btn"
            onClick={() => fetchDashboardData(true)}
            disabled={loading}
          >
            ↻ Refresh
          </button>

          <button
            type="button"
            className="create-hod-dashboard-btn"
            onClick={handleCreateHOD}
          >
            + Create HOD
          </button>
        </div>
      </div>

      {/* PRINCIPAL DIGITAL SIGNATURE */}

      <section className="principal-signature-section">
        <div className="principal-signature-info">
          <span className="section-label">
            CERTIFICATE AUTHENTICATION
          </span>

          <h2>Principal Digital Signature</h2>

          <p>
            Upload the Principal's official signature.
            It will be displayed on eligible EVENTHUB
            certificates.
          </p>

          <div className="signature-upload-controls">
            <input
              id="principal-signature-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) =>
                setSignatureFile(e.target.files?.[0] || null)
              }
            />

            <button
              type="button"
              onClick={handlePrincipalSignatureUpload}
              disabled={signatureUploading || !signatureFile}
            >
              {signatureUploading
                ? "Uploading..."
                : "Upload Signature"}
            </button>
          </div>

          <small>
            Accepted formats: PNG, JPG, JPEG and WEBP.
            Maximum file size: 2 MB.
          </small>
        </div>

        <div className="principal-signature-preview">
          {principalSignature ? (
            <>
              <img
                src={principalSignature}
                alt="Principal Signature"
              />
              <span>Principal Signature</span>
            </>
          ) : (
            <div className="signature-empty">
              <span><FaSignature /></span>
              <p>No signature uploaded yet</p>
            </div>
          )}
        </div>
      </section>

      {/* MAIN STATISTICS */}

      <div className="superadmin-stats">
        <div className="superadmin-stat-card">
          <div className="stat-icon department-icon"><FaBuilding /></div>
          <div className="stat-content">
            <span>Departments</span>
            <strong>{stats.departments}</strong>
            <small>KMV Departments</small>
          </div>
        </div>

        <div className="superadmin-stat-card">
          <div className="stat-icon hod-icon"><FaUser /></div>
          <div className="stat-content">
            <span>HODs</span>
            <strong>{stats.hods}</strong>
            <small>Department Heads</small>
          </div>
        </div>

        <div className="superadmin-stat-card">
          <div className="stat-icon teacher-icon"><FaChalkboardUser /></div>
          <div className="stat-content">
            <span>Teachers</span>
            <strong>{stats.teachers}</strong>
            <small>Faculty Members</small>
          </div>
        </div>

        <div className="superadmin-stat-card">
          <div className="stat-icon student-icon"><FaGraduationCap /></div>
          <div className="stat-content">
            <span>Students</span>
            <strong>{stats.students}</strong>
            <small>Registered Students</small>
          </div>
        </div>

        <div className="superadmin-stat-card">
          <div className="stat-icon event-icon"><FaCalendarDays /></div>
          <div className="stat-content">
            <span>Events</span>
            <strong>{stats.events}</strong>
            <small>Department Events</small>
          </div>
        </div>
      </div>

      {/* DEPARTMENT FILTER */}

      <div className="department-filter-card">
        <div>
          <span className="section-label">
            DEPARTMENT VIEW
          </span>

          <h2>Explore Department</h2>

          <p>
            Click any department image below to see its
            HOD, teachers, students and events.
          </p>
        </div>

        <div className="department-select-wrapper">
          <label htmlFor="department">
            Quick Select
          </label>

          <select
            id="department"
            value={selectedDepartment}
            onChange={handleDepartmentChange}
          >
            <option value="All Departments">
              All Departments
            </option>

            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>
                {getDepartmentShortName(department)}
              </option>
            ))}

            <option value="Other">Other</option>
          </select>

          {selectedDepartment === "Other" && (
            <div className="kmv-custom-department-box">
              <label htmlFor="customDepartment">
                Enter Department Name
              </label>

              <input
                id="customDepartment"
                type="text"
                value={customDepartment}
                onChange={(e) =>
                  setCustomDepartment(e.target.value)
                }
                placeholder="e.g. PG Department of IT"
              />
            </div>
          )}
        </div>
      </div>

      {/* ALL DEPARTMENTS */}

      {selectedDepartment === "All Departments" && (
        <section className="departments-section kmv-departments-wrapper">
          <div className="kmv-department-heading">
            <div className="kmv-department-heading-left">
              <span className="kmv-section-label">
                KMV ACADEMICS
              </span>

              <h2>All Departments</h2>

              <p>
                Explore every department and click its
                image to view complete department activity.
              </p>
            </div>

            <span className="kmv-department-count">
              {DEPARTMENTS.length} Departments
            </span>
          </div>

          {loading ? (
            <div className="dashboard-loading">
              <div className="dashboard-spinner"></div>
              <p>Loading departments...</p>
            </div>
          ) : (
            <div className="kmv-department-image-grid">
              {DEPARTMENTS.map((department) => (
                <div
                  key={department}
                  className="kmv-department-image-card"
                  onClick={() =>
                    handleDepartmentClick(department)
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleDepartmentClick(department);
                    }
                  }}
                >
                  <div className="kmv-department-image-circle">
                    <img
                      src={getDepartmentImage(department)}
                      alt={department}
                      onError={handleImageError}
                    />
                  </div>

                  <h3>
                    {getDepartmentShortName(department)}
                  </h3>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* OTHER DEPARTMENT MESSAGE */}

      {selectedDepartment === "Other" &&
        !customDepartment.trim() && (
          <section className="selected-department-section">
            <div className="no-data">
              <span><FaBuilding /></span>
              <p>
                Enter a department name above to view
                its HODs, teachers, students and events.
              </p>
            </div>
          </section>
        )}

      {/* SELECTED DEPARTMENT DETAILS */}

      {selectedDepartment !== "All Departments" &&
        activeDepartment && (
          <section
            id="selected-department"
            className="selected-department-section"
          >
            {/* DEPARTMENT HEADER */}

            <div className="selected-department-header">
              <div>
                <span className="section-label">
                  DEPARTMENT DETAILS
                </span>

                <h2>{activeDepartment}</h2>

                <p>Complete department overview</p>
              </div>

              <button
                type="button"
                className="back-departments-btn"
                onClick={() => {
                  setSelectedDepartment("All Departments");
                  setCustomDepartment("");
                }}
              >
                ← All Departments
              </button>
            </div>

            {/* DEPARTMENT STATISTICS */}

            <div className="department-detail-stats">
              <div className="detail-stat-card">
                <span><FaUser /></span>
                <small>HOD</small>
                <strong>{filteredData.hods.length}</strong>
              </div>

              <div className="detail-stat-card">
                <span><FaChalkboardUser /></span>
                <small>Teachers</small>
                <strong>{filteredData.teachers.length}</strong>
              </div>

              <div className="detail-stat-card">
                <span><FaGraduationCap /></span>
                <small>Students</small>
                <strong>{filteredData.students.length}</strong>
              </div>

              <div className="detail-stat-card">
                <span><FaCalendarDays /></span>
                <small>Events</small>
                <strong>{filteredData.events.length}</strong>
              </div>
            </div>

            {/* DEPARTMENT REPORT & ANALYTICS */}
            <section className="department-report-panel">
              <div className="department-report-top">
                <div>
                  <span className="section-label">DEPARTMENT ANALYTICS</span>
                  <h3>Complete Department Activity Report</h3>
                  <p>Summary of department members and event activity.</p>
                </div>
                <div className="department-report-actions">
                  <button type="button" onClick={handleExportDepartmentReport}>Export Excel / CSV</button>
                  <button type="button" className="secondary" onClick={handlePrintDepartmentReport}>Print / Save PDF</button>
                </div>
              </div>

              <div className="department-report-grid">
                <div className="department-report-metric"><span>TOTAL EVENTS</span><strong>{departmentReport.total}</strong></div>
                <div className="department-report-metric"><span>APPROVED</span><strong>{departmentReport.approved}</strong></div>
                <div className="department-report-metric"><span>COMPLETED</span><strong>{departmentReport.completed}</strong></div>
                <div className="department-report-metric"><span>UPCOMING</span><strong>{departmentReport.upcoming}</strong></div>
                <div className="department-report-metric"><span>PENDING</span><strong>{departmentReport.pending}</strong></div>
                <div className="department-report-metric"><span>REJECTED</span><strong>{departmentReport.rejected}</strong></div>
                <div className="department-report-metric"><span>TEACHERS</span><strong>{filteredData.teachers.length}</strong></div>
                <div className="department-report-metric"><span>STUDENTS</span><strong>{filteredData.students.length}</strong></div>
              </div>
              <p className="department-report-note">
                Report data is calculated from the information currently returned by the existing Super Admin dashboard API.
                Registration, attendance, result, certificate and feedback analytics are not included yet because this dashboard
                endpoint does not currently provide those records.
              </p>
            </section>

            {/* HOD */}

            <div className="department-data-card">
              <div className="data-card-header">
                <div>
                  <span className="data-card-icon"><FaUser /></span>
                  <div>
                    <h3>Department HOD</h3>
                    <p>Head of this department</p>
                  </div>
                </div>

                <span className="data-count">
                  {filteredData.hods.length}
                </span>
              </div>

              {filteredData.hods.length === 0 ? (
                <div className="no-data">
                  <span><FaUser /></span>
                  <p>No HOD assigned to this department.</p>
                </div>
              ) : (
                <div className="people-grid">
                  {filteredData.hods.map((hod) => (
                    <div className="person-card" key={hod._id}>
                      <div className="person-avatar">
                        {hod.name?.charAt(0)?.toUpperCase()}
                      </div>

                      <div>
                        <strong>{hod.name || "HOD"}</strong>
                        <span>{hod.email || "—"}</span>
                        <small>HOD</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TEACHERS */}

            <div className="department-data-card">
              <div className="data-card-header">
                <div>
                  <span className="data-card-icon"><FaChalkboardUser /></span>
                  <div>
                    <h3>Department Teachers</h3>
                    <p>Teachers assigned to this department</p>
                  </div>
                </div>

                <span className="data-count">
                  {filteredData.teachers.length}
                </span>
              </div>

              {filteredData.teachers.length === 0 ? (
                <div className="no-data">
                  <span><FaChalkboardUser /></span>
                  <p>No teachers found.</p>
                </div>
              ) : (
                <div className="people-grid">
                  {filteredData.teachers.map((teacher) => (
                    <div
                      className="person-card"
                      key={teacher._id}
                    >
                      <div className="person-avatar teacher-avatar">
                        {teacher.name?.charAt(0)?.toUpperCase()}
                      </div>

                      <div>
                        <strong>{teacher.name || "Teacher"}</strong>
                        <span>{teacher.email || "—"}</span>
                        <small>
                          {teacher.teacherId || "Teacher"}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* STUDENTS */}

            <div className="department-data-card">
              <div className="data-card-header">
                <div>
                  <span className="data-card-icon"><FaGraduationCap /></span>
                  <div>
                    <h3>Department Students</h3>
                    <p>Students belonging to this department</p>
                  </div>
                </div>

                <span className="data-count">
                  {filteredData.students.length}
                </span>
              </div>

              {filteredData.students.length === 0 ? (
                <div className="no-data">
                  <span><FaGraduationCap /></span>
                  <p>No students found.</p>
                </div>
              ) : (
                <div className="student-table-wrapper">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Student ID</th>
                        <th>Email</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredData.students.map((student) => (
                        <tr key={student._id}>
                          <td>
                            <div className="table-person">
                              <div className="table-avatar">
                                {student.name?.charAt(0)?.toUpperCase()}
                              </div>

                              <strong>
                                {student.name || "Student"}
                              </strong>
                            </div>
                          </td>

                          <td>{student.studentId || "—"}</td>
                          <td>{student.email || "—"}</td>

                          <td>
                            <span className="status-badge approved">
                              {student.status || "Approved"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* EVENTS */}

            <div className="department-data-card">
              <div className="data-card-header">
                <div>
                  <span className="data-card-icon"><FaChampagneGlasses /></span>
                  <div>
                    <h3>Department Events</h3>
                    <p>Events organized by this department</p>
                  </div>
                </div>

                <span className="data-count">
                  {filteredData.events.length}
                </span>
              </div>

              {filteredData.events.length === 0 ? (
                <div className="no-data">
                  <span><FaChampagneGlasses /></span>
                  <p>No events found for this department.</p>
                </div>
              ) : (
                <div className="events-grid">
                  {filteredData.events.map((event) => (
                    <div
                      className="admin-event-card"
                      key={event._id}
                    >
                      {event.banner ? (
                        <img
                          src={event.banner}
                          alt={event.title || "Event"}
                          className="admin-event-banner"
                        />
                      ) : (
                        <div className="admin-event-placeholder">
                          <FaChampagneGlasses />
                        </div>
                      )}

                      <div className="admin-event-content">
                        <div className="event-category">
                          {event.category || "EVENT"}
                        </div>

                        <h3>
                          {event.title || "Untitled Event"}
                        </h3>

                        <p>
                          {typeof event.description === "string" &&
                          event.description
                            ? event.description.slice(0, 100)
                            : "No description available."}
                        </p>

                        <div className="event-meta">
                          <span><FaCalendarDays /> {event.date || "—"}</span>
                          <span>⏰ {event.time || "—"}</span>
                          <span><FaLocationDot /> {event.location || "—"}</span>
                        </div>

                        <div className="event-footer">
                          <span
                            className={`status-badge ${
                              event.status === "approved"
                                ? "approved"
                                : event.status === "rejected"
                                  ? "rejected"
                                  : "pending"
                            }`}
                          >
                            {event.status || "pending"}
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              if (!event?._id) {
                                toast.error("Event details are unavailable because the event ID is missing.");
                                return;
                              }

                              navigate(`/user/events/${event._id}`);
                            }}
                          >
                            View →
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
    </div>
  );
};

export default SuperAdminDashboard;
