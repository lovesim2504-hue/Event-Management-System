
import { Toaster } from "react-hot-toast";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import FloatingChatbot from "./components/FloatingChatbot";

import Home from "./pages/Home";
import Signup from "./pages/Signup";
import Signin from "./pages/Signin";

import UserEvents from "./pages/UserEvents";
import UserEventDetails from "./pages/UserEventDetails";

import TeacherDashboard from "./pages/TeacherDashboard";
import CreateEvent from "./pages/CreateEvent";
import UpdateEvent from "./pages/UpdateEvent";
import ViewParticipants from "./pages/ViewParticipants";
import EventResults from "./pages/EventResults";

import About from "./pages/About";
import Contact from "./pages/Contact";
import HodDashboard from "./pages/HodDashboard";
import Profile from "./pages/Profile";

import HodTeachers from "./pages/HodTeachers";
import HodEvents from "./pages/HodEvents";
import MarkAttendance from "./pages/MarkAttendance";
import SuperHod from "./pages/SuperHod";
import SuperHods from "./pages/SuperHods";
import EditHOD from "./pages/EditHOD";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import SuperCollegeEvent from "./pages/SuperCollegeEvent";
import ResetPassword from "./pages/ResetPassword";

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: "10px",
            padding: "12px 16px",
            fontSize: "14px",
          },
        }}
      />

      <Navbar />

      <Routes>
        {/* GENERAL PAGES */}
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/signin" element={<Signin />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />

        {/* USER / STUDENT EVENTS */}
        <Route path="/userevents" element={<UserEvents />} />
        <Route
          path="/user/events/:id"
          element={<UserEventDetails />}
        />

        {/* TEACHER */}
        <Route
          path="/teacher/dashboard"
          element={<TeacherDashboard />}
        />
        <Route path="/events/create" element={<CreateEvent />} />
        <Route
          path="/events/update/:id"
          element={<UpdateEvent />}
        />
        <Route
          path="/viewparticipants/:eventId"
          element={<ViewParticipants />}
        />
        <Route
          path="/teacher/event-results/:eventId"
          element={<EventResults />}
        />
        <Route
          path="/teacher/markattendance"
          element={<MarkAttendance />}
        />

        {/* HOD */}
        <Route path="/hod/dashboard" element={<HodDashboard />} />
        <Route path="/hod/teachers" element={<HodTeachers />} />
        <Route path="/hod/events" element={<HodEvents />} />

        {/* SUPER ADMIN */}
        <Route
          path="/superadmin/dashboard"
          element={<SuperAdminDashboard />}
        />
        <Route
          path="/superadmin/hod/create"
          element={<SuperHod />}
        />
        <Route
          path="/superadmin/hods"
          element={<SuperHods />}
        />
        <Route
          path="/superadmin/hod/edit/:id"
          element={<EditHOD />}
        />
        <Route
          path="/superadmin/events/create"
          element={<SuperCollegeEvent />}
        />

        {/* PROFILE */}
        <Route path="/profile" element={<Profile />} />

        {/* RESET PASSWORD */}
        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />
      </Routes>

      <Footer />

      {/* GLOBAL AI CHATBOT */}
      <FloatingChatbot />
    </BrowserRouter>
  );
}

export default App;
