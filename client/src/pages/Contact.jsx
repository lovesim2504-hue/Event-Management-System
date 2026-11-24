import { FaEnvelope, FaFacebookF, FaInstagram, FaLocationDot, FaPhone, FaXTwitter, FaYoutube } from "react-icons/fa6";

const Contact = () => {

    // =========================================
    // CHECK LOGIN
    // =========================================
    const isUserLoggedIn = () => {
        return !!localStorage.getItem("user");
    };

    return (
        <main className="contact-page">

            {/* =====================================
                    CONTACT HEADER
             ===================================== */}
            <section className="contact-header">

                <span className="contact-label">
                    CONTACT EVENTHUB
                </span>

                <h1>
                    Get in <span>Touch</span>
                </h1>

                <p>
                    Have a question, suggestion, or need help with an event?
                    We would love to hear from you.
                </p>

            </section>


            {/* =====================================
                    CONTACT CONTENT
             ===================================== */}
            <section className="contact-content">

                <div className="contact-wrapper">

                    {/* =================================
                            CONTACT INFORMATION
                         ================================= */}
                    <div className="contact-information">

                        <h2>
                            Let's Connect
                        </h2>

                        <p className="contact-intro">
                            Reach out to the EventHub team for any event-related
                            queries, registration assistance, or general information.
                        </p>


                        {/* EMAIL */}
                        <div className="contact-item">

                            <div className="contact-item-icon">
                                <FaEnvelope />
                            </div>

                            <div>
                                <h3>Email</h3>

                                <p>
                                    kmvjalandhar@yahoo.com
                                </p>
                            </div>

                        </div>


                        {/* PHONE */}
                        <div className="contact-item">

                            <div className="contact-item-icon">
                                <FaPhone />
                            </div>

                            <div>
                                <h3>Phone</h3>

                                <p>
                                    0181-2296605
                                </p>
                            </div>

                        </div>


                        {/* ADDRESS */}
                        <div className="contact-item">

                            <div className="contact-item-icon">
                                <FaLocationDot />
                            </div>

                            <div>
                                <h3>Address</h3>

                                <p>
                                    Kanya Maha Vidyalaya,
                                    Jalandhar, Punjab, India
                                </p>
                            </div>

                        </div>


                        {/* SOCIAL MEDIA */}
                        <div className="contact-social">

                            <h3>
                                Follow Us
                            </h3>

                            <div className="social-icons">

                                <a
                                    href="https://www.instagram.com/kanyamahavidyalaya/?hl=en"
                                    aria-label="Instagram"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <FaInstagram />
                                </a>

                                <a
                                    href="https://www.facebook.com/kanyamahavidyalaya"
                                    aria-label="Facebook"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <FaFacebookF />
                                </a>

                                <a
                                    href="https://www.youtube.com/@kanyamahavidyalayajalandha4178"
                                    aria-label="YouTube"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <FaYoutube />
                                </a>

                                <a
                                    href="https://x.com/Kmvjal/status/1597617347296391170?s=48&t=EmBsFjZUlYfd-8czwDecEw"
                                    aria-label="Twitter"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <FaXTwitter />
                                </a>

                            </div>

                        </div>

                    </div>


                    {/* =================================
                            CONTACT FORM
                         ================================= */}
                    <div className="contact-form">

                        <h2>
                            Send a Message
                        </h2>

                        <p>
                            Fill in the details below and our team will get back
                            to you soon.
                        </p>


                        <form>

                            <div className="input-row">

                                <div className="input-group">

                                    <label>
                                        Name
                                    </label>

                                    <input
                                        type="text"
                                        placeholder="Your name"
                                    />

                                </div>


                                <div className="input-group">

                                    <label>
                                        Email
                                    </label>

                                    <input
                                        type="email"
                                        placeholder="Your email"
                                    />

                                </div>

                            </div>


                            <div className="input-group">

                                <label>
                                    Subject
                                </label>

                                <input
                                    type="text"
                                    placeholder="Subject"
                                />

                            </div>


                            <div className="input-group">

                                <label>
                                    Message
                                </label>

                                <textarea
                                    rows="6"
                                    placeholder="Write your message..."
                                ></textarea>

                            </div>


                            <button type="submit">
                                Send Message
                                <span>→</span>
                            </button>

                        </form>

                    </div>

                </div>

            </section>


            {/* =====================================
                    FULL WIDTH KMV MAP
             ===================================== */}
            <section className="contact-map">

                <div className="map-title">

                    <span>
                        FIND US
                    </span>

                    <h2>
                        Kanya Maha <strong>Vidyalaya</strong>
                    </h2>

                    <p>
                        Vidyalaya Marg, Tanda Road, Jalandhar, Punjab
                    </p>

                </div>

                <iframe
                    title="Kanya Maha Vidyalaya Jalandhar Location"
                    src="https://www.google.com/maps?q=Kanya+Maha+Vidyalaya,+Pathankot+Chowk,+Tanda+Road,+Jalandhar,+Punjab+144008&output=embed"
                    loading="lazy"
                    allowFullScreen
                ></iframe>

            </section>


        

        </main>
    );
};

export default Contact;