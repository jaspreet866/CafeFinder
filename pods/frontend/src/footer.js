import { useState } from "react";
import { Link } from "react-router-dom";
import { showError, showSuccess } from "./alerts";

export const Footer = () => {
    const [helpEmail, setHelpEmail] = useState("");

    const handleHelpSubmit = (e) => {
        e.preventDefault();
        const trimmed = helpEmail.trim();
        if (!trimmed || !trimmed.includes("@")) {
            showError("Invalid Email", "Please enter a valid email address.");
            return;
        }
        showSuccess("Thanks for reaching out!", "Our team will follow up at your email soon.");
        setHelpEmail("");
    };

    return (
        <footer className="site-footer mt-5 pt-5">
            <div className="container">
                <div className="row gy-4">
                    <div className="col-lg-3 col-6 col-md-6">
                        <Link to="/" className="text-decoration-none d-inline-flex align-items-center gap-2">
                            <svg className="logo-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
                                <defs>
                                    <linearGradient id="footerWaveGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                                        <stop offset="0%" stopColor="#e8ecf2ff" />
                                        <stop offset="100%" stopColor="#eff3f4ff" />
                                    </linearGradient>
                                </defs>
                                <path d="M15,65 Q30,25 45,55 T75,35 T90,20" fill="none" stroke="url(#footerWaveGradient)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M25,75 Q40,40 55,65 T85,45" fill="none" stroke="#e8edf3ff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
                            </svg>
                            <span className="logo-text">Work<span className="logo-accent">Wave</span></span>
                        </Link>
                        <p className="text-muted small mt-3 mb-0">
                            Discover quiet cafes, coworking desks, gaming lounges, and workspace-friendly rooms.
                        </p>
                    </div>

                    <div className="col-lg-3 col-6 col-md-6">
                        <h5 className="fw-semibold mb-3">Services</h5>
                        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                            <li><Link to="/bookroom" className="footer-link text-muted text-decoration-none">Rooms &amp; Stays</Link></li>
                            <li><Link to="/reserve" className="footer-link text-muted text-decoration-none">Table Reservations</Link></li>
                            <li><Link to="/cowork" className="footer-link text-muted text-decoration-none">Co-working Spaces</Link></li>
                            <li><Link to="/map" className="footer-link text-muted text-decoration-none">Explore on Map</Link></li>
                        </ul>
                    </div>

                    <div className="col-lg-3 col-6 col-md-6">
                        <h5 className="fw-semibold mb-3">Quick Links</h5>
                        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                            <li><Link to="/" className="footer-link text-muted text-decoration-none">Home</Link></li>
                            <li><Link to="/account" className="footer-link text-muted text-decoration-none">My Account</Link></li>
                            <li><Link to="/wish" className="footer-link text-muted text-decoration-none">Wishlist</Link></li>
                            <li><Link to="/register" className="footer-link text-muted text-decoration-none">Partner With Us</Link></li>
                        </ul>
                    </div>

                    <div className="col-lg-3 col-12 col-md-6">
                        <h5 className="fw-semibold mb-2">We are here to help you</h5>
                        <p className="text-muted small mb-3">
                            Have a question or need support? Leave your email below.
                        </p>
                        <form onSubmit={handleHelpSubmit}>
                            <input
                                type="email"
                                className="form-control mb-2"
                                placeholder="Your email"
                                value={helpEmail}
                                onChange={(e) => setHelpEmail(e.target.value)}
                                aria-label="Support email address"
                                required
                            />
                            <button className="btn btn-primary w-100" type="submit">
                                Send
                            </button>
                        </form>
                    </div>
                </div>

                <hr className="my-4" />

                <div className="row align-items-center gy-3 pb-4">
                    <div className="col-md-6 text-center text-md-start">
                        <p className="mb-0 text-muted small">
                            &copy; WorkWave 2026. All Rights Reserved
                        </p>
                    </div>

                    <div className="col-md-6 text-center text-md-end">
                        <div className="d-flex justify-content-center justify-content-md-end gap-3 fs-5">
                            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="text-muted" aria-label="Facebook">
                                <i className="fa-brands fa-facebook"></i>
                            </a>
                            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="text-muted" aria-label="Instagram">
                                <i className="fa-brands fa-instagram"></i>
                            </a>
                            <a href="https://x.com" target="_blank" rel="noreferrer" className="text-muted" aria-label="X">
                                <i className="fa-brands fa-x-twitter"></i>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
};
