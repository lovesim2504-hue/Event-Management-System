import { Link, useNavigate } from "react-router-dom";
import { FaBullseye, FaChampagneGlasses, FaGraduationCap, FaHandshake, FaMagnifyingGlass, FaStar, FaTicket, FaWandMagicSparkles } from "react-icons/fa6";

const About = () => {
  const navigate = useNavigate();

  // =========================================
  // CHECK LOGIN
  // =========================================
  const isUserLoggedIn = () => {
    return !!localStorage.getItem("user");
  };

  // =========================================
  // HANDLE EXPLORE EVENTS
  // =========================================
  const handleExploreEvents = () => {
    const user = localStorage.getItem("user");

    if (user) {
      // User is already logged in
      navigate("/userevents");
    } else {
      // User is not logged in
      navigate("/signin");
    }
  };

  return (
    <main className="about-page">

      {/* =========================
          HERO
      ========================= */}
      <section className="about-hero">

        <div className="about-hero-overlay"></div>

        <div className="about-hero-content">

          <span className="about-hero-badge">
            <FaWandMagicSparkles /> WELCOME TO EVENTHUB
          </span>

          <h1>
            Where <span>KMV</span> Comes Alive
          </h1>

          <p>
            Discover, participate and celebrate the events,
            experiences and opportunities that make campus life
            unforgettable at Kanya Maha Vidyalaya, Jalandhar.
          </p>

          <div className="about-hero-buttons">

            {/* LOGIN CHECK BUTTON */}
            <button
              onClick={handleExploreEvents}
              className="about-primary-btn"
            >
              Explore Events <span>→</span>
            </button>

            {/* ALWAYS GOES TO SIGNUP */}
            <Link
              to="/signup"
              className="about-secondary-btn"
            >
              Join EventHub
            </Link>

          </div>

        </div>

        <div className="about-hero-scroll">
          <span></span>
          <p>Scroll to explore</p>
        </div>

      </section>


      {/* =========================
          INTRODUCTION
      ========================= */}
      <section className="about-intro">

        <div className="about-container">

          <div className="about-intro-grid">

            <div className="about-intro-content">

              <span className="about-section-label">
                ABOUT EVENTHUB
              </span>

              <h2>
                More Than Events.
                <br />
                <span>It's Your Campus Experience.</span>
              </h2>

              <p>
                EVENTHUB is a dedicated digital platform created
                to bring the vibrant event culture of Kanya Maha
                Vidyalaya, Jalandhar, closer to every student.
              </p>

              <p>
                From technical competitions and workshops to
                cultural celebrations, academic activities and
                student-led initiatives, EVENTHUB makes it easier
                for students to discover what's happening around
                campus and become a part of it.
              </p>

              <p>
                Our goal is simple — connect students with
                opportunities, encourage participation and make
                every campus moment more meaningful.
              </p>

            </div>


            <div className="about-intro-visual">

              <div className="about-floating-card card-one">

                <div className="about-card-icon">
                  <FaGraduationCap />
                </div>

                <strong>
                  KMV Community
                </strong>

                <span>
                  Learn • Connect • Grow
                </span>

              </div>


              <div className="about-main-circle">

                <div className="about-circle-inner">

                  <span>
                    EVENT
                  </span>

                  <strong>
                    HUB
                  </strong>

                  <small>
                    KMV JALANDHAR
                  </small>

                </div>

              </div>


              <div className="about-floating-card card-two">

                <div className="about-card-icon">
                  <FaChampagneGlasses />
                </div>

                <strong>
                  Amazing Events
                </strong>

                <span>
                  Discover • Participate
                </span>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          KMV CONNECTION
      ========================= */}
      <section className="about-kmv">

        <div className="about-container">

          <div className="about-kmv-grid">

            {/* KMV IMAGE */}
            <div className="about-kmv-visual">

              <div className="about-kmv-image-card">

                <div className="about-kmv-image-wrapper">

                  <img
                    src="/kmv.png"
                    alt="Kanya Maha Vidyalaya Jalandhar"
                    className="about-kmv-image"
                  />

                </div>

              </div>

            </div>


            {/* KMV CONTENT */}
            <div className="about-kmv-content">

              <span className="about-section-label">
                OUR CAMPUS • OUR COMMUNITY
              </span>

              <h2>
                Proudly Connected
                <br />
                <span>With KMV Jalandhar</span>
              </h2>

              <p>
                Kanya Maha Vidyalaya has a rich educational
                legacy and a vibrant campus culture where
                students are encouraged to explore their
                talents beyond the classroom.
              </p>

              <p>
                EVENTHUB complements that environment by
                creating a central space where students can
                discover the activities, competitions,
                workshops and celebrations happening at KMV.
              </p>

              <div className="about-kmv-points">

                <div>
                  <span>01</span>
                  <p>
                    Discover opportunities across campus.
                  </p>
                </div>

                <div>
                  <span>02</span>
                  <p>
                    Participate and showcase your talents.
                  </p>
                </div>

                <div>
                  <span>03</span>
                  <p>
                    Create memories with the KMV community.
                  </p>
                </div>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          FEATURES
      ========================= */}
      <section className="about-features">

        <div className="about-container">

          <div className="about-section-heading">

            <span className="about-section-label">
              WHAT WE OFFER
            </span>

            <h2>
              Everything You Need
              <br />
              <span>To Experience Campus Life</span>
            </h2>

            <p>
              EVENTHUB brings the complete event experience
              into one simple and beautiful platform.
            </p>

          </div>


          <div className="about-feature-grid">

            <div className="about-feature-card">

              <div className="about-feature-number">
                01
              </div>

              <div className="about-feature-icon">
                <FaMagnifyingGlass />
              </div>

              <h3>
                Discover Events
              </h3>

              <p>
                Find upcoming workshops, competitions,
                cultural programs and exciting activities
                happening at KMV.
              </p>

            </div>


            <div className="about-feature-card">

              <div className="about-feature-number">
                02
              </div>

              <div className="about-feature-icon">
                <FaTicket />
              </div>

              <h3>
                Participate
              </h3>

              <p>
                Explore opportunities and take part in
                activities that match your interests,
                skills and passions.
              </p>

            </div>


            <div className="about-feature-card">

              <div className="about-feature-number">
                03
              </div>

              <div className="about-feature-icon">
                <FaStar />
              </div>

              <h3>
                Showcase Yourself
              </h3>

              <p>
                Step beyond the classroom, showcase your
                abilities and become an active part of
                campus life.
              </p>

            </div>


            <div className="about-feature-card">

              <div className="about-feature-number">
                04
              </div>

              <div className="about-feature-icon">
                <FaHandshake />
              </div>

              <h3>
                Connect
              </h3>

              <p>
                Meet fellow students, collaborate with
                others and build meaningful connections
                through shared experiences.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          EXPERIENCE
      ========================= */}
      <section className="about-experience">

        <div className="about-container">

          <div className="about-experience-box">

            <div className="about-experience-content">

              <span className="about-section-label">
                THE EVENTHUB EXPERIENCE
              </span>

              <h2>
                Learn.
                <span> Participate.</span>
                <br />
                <strong>Grow.</strong>
              </h2>

              <p>
                College is more than lectures, assignments
                and examinations. It is about discovering
                yourself, meeting people, trying something
                new and creating stories you will remember.
              </p>

              <p>
                EVENTHUB is designed to make sure you never
                miss an opportunity to be part of that
                experience.
              </p>

              <button
                onClick={handleExploreEvents}
                className="about-experience-btn"
              >
                Discover What's Happening
                <span>→</span>
              </button>

            </div>


            <div className="about-experience-stats">

              <div className="about-stat">

                <strong>
                  01
                </strong>

                <span>
                  Discover
                </span>

                <p>
                  Find something exciting.
                </p>

              </div>


              <div className="about-stat">

                <strong>
                  02
                </strong>

                <span>
                  Participate
                </span>

                <p>
                  Be a part of the experience.
                </p>

              </div>


              <div className="about-stat">

                <strong>
                  03
                </strong>

                <span>
                  Remember
                </span>

                <p>
                  Create moments that last.
                </p>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          MISSION & VISION
      ========================= */}
      <section className="about-mission">

        <div className="about-container">

          <div className="about-mission-grid">

            <div className="about-mission-card">

              <div className="about-mission-icon">
                <FaBullseye />
              </div>

              <span>
                OUR MISSION
              </span>

              <h3>
                Connecting Students
                With Opportunities
              </h3>

              <p>
                To create a simple, accessible and engaging
                digital platform that helps KMV students
                discover events, participate actively and
                make the most of their college experience.
              </p>

            </div>


            <div className="about-mission-card mission-highlight">

              <div className="about-mission-icon">
                <FaStar />
              </div>

              <span>
                OUR VISION
              </span>

              <h3>
                A More Connected
                Campus Community
              </h3>

              <p>
                To build a vibrant digital ecosystem where
                every student can discover opportunities,
                express creativity, participate confidently
                and feel connected to the KMV community.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          WHY EVENTHUB
      ========================= */}
      <section className="about-why">

        <div className="about-container">

          <div className="about-section-heading">

            <span className="about-section-label">
              WHY EVENTHUB?
            </span>

            <h2>
              Because Every
              <br />
              <span>Moment Matters.</span>
            </h2>

          </div>


          <div className="about-why-list">

            <div className="about-why-item">

              <span>
                01
              </span>

              <div>

                <h3>
                  One Place for Everything
                </h3>

                <p>
                  Discover your campus events in one
                  convenient place instead of searching
                  through scattered announcements.
                </p>

              </div>

            </div>


            <div className="about-why-item">

              <span>
                02
              </span>

              <div>

                <h3>
                  Built Around Students
                </h3>

                <p>
                  EVENTHUB puts the student experience
                  at the center of everything.
                </p>

              </div>

            </div>


            <div className="about-why-item">

              <span>
                03
              </span>

              <div>

                <h3>
                  Celebrate Campus Life
                </h3>

                <p>
                  From academic activities to cultural
                  celebrations, every event contributes
                  to the KMV experience.
                </p>

              </div>

            </div>


            <div className="about-why-item">

              <span>
                04
              </span>

              <div>

                <h3>
                  Make Every Opportunity Count
                </h3>

                <p>
                  The next opportunity to learn, lead,
                  compete or create could be just one
                  event away.
                </p>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          FINAL CTA
      ========================= */}
      <section className="about-final">

        <div className="about-final-overlay"></div>

        <div className="about-final-content">

          <span>
            YOUR KMV. YOUR MOMENTS. YOUR EVENTHUB.
          </span>

          <h2>
            Don't Just Hear
            <br />
            About It.
            <br />
            <strong>Be Part Of It.</strong>
          </h2>

          <p>
            Explore upcoming events and discover
            your next campus experience.
          </p>

          <div className="about-final-buttons">

            <button
              onClick={handleExploreEvents}
              className="about-final-primary"
            >
              Explore Events
              <span>→</span>
            </button>

            <Link
              to="/signup"
              className="about-final-secondary"
            >
              Create Your Account
            </Link>

          </div>

        </div>

      </section>

    </main>
  );
};

export default About;