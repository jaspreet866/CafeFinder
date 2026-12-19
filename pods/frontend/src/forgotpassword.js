import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { showError, showSuccess } from "./alerts";
import { getApiUrl } from "./apiConfig";
import { PasswordInput } from "./PasswordInput";

export const ForgotPassword = () => {
    const [searchParams] = useSearchParams();
    const initialToken = searchParams.get("token") || "";
    const [step, setStep] = useState(initialToken ? "reset" : "request"); // "request" | "reset"
    const [email, setEmail] = useState("");
    const [token, setToken] = useState(initialToken);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [devTokenNotice, setDevTokenNotice] = useState("");
    const navigate = useNavigate();

    const handleRequestReset = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch(getApiUrl("/api/forgot-password"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            if (data.statuscode === 1) {
                if (data.resetToken) {
                    setToken(data.resetToken);
                    setDevTokenNotice(`Demo/Dev Reset Token: ${data.resetToken}`);
                }
                showSuccess("Reset Requested", data.message || "Check your email for a reset token.");
                setStep("reset");
            } else {
                showError("Request Failed", data.message || "Unable to process request.");
            }
        } catch {
            showError("Network Error", "Unable to reach the server right now.");
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            showError("Mismatch", "Passwords do not match.");
            return;
        }
        if (newPassword.length < 6) {
            showError("Weak Password", "Password must be at least 6 characters.");
            return;
        }
        setLoading(true);
        try {
            const res = await fetch(getApiUrl("/api/reset-password"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, newPassword })
            });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Password Updated", data.message || "You can now sign in with your new password.");
                navigate("/login");
            } else {
                showError("Reset Failed", data.message || "Invalid or expired reset token.");
            }
        } catch {
            showError("Network Error", "Unable to reset password right now.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="auth-page py-5">
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-md-8 col-lg-5">
                        {step === "request" ? (
                            <form className="form-panel shadow p-4 rounded-4 bg-card" onSubmit={handleRequestReset}>
                                <p className="section-kicker">Account Recovery</p>
                                <h1 className="mb-2 h3 fw-bold">Forgot Password</h1>
                                <p className="text-muted small mb-4">
                                    Enter your registered email address to generate a password reset token.
                                </p>
                                <div className="mb-4">
                                    <label className="form-label fw-semibold">Email Address</label>
                                    <input
                                        className="form-control"
                                        type="email"
                                        placeholder="Enter email"
                                        value={email}
                                        required
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                                <button className="btn btn-primary w-100 py-2 fw-semibold" type="submit" disabled={loading}>
                                    {loading ? "Sending..." : "Send Reset Token"}
                                </button>
                                <div className="text-center mt-3 pt-3 border-top d-flex justify-content-between small">
                                    <button
                                        type="button"
                                        className="btn btn-link p-0 text-decoration-none"
                                        onClick={() => setStep("reset")}
                                    >
                                        Already have a token?
                                    </button>
                                    <Link to="/login" className="text-primary fw-semibold">Back to Sign In</Link>
                                </div>
                            </form>
                        ) : (
                            <form className="form-panel shadow p-4 rounded-4 bg-card" onSubmit={handleResetPassword}>
                                <p className="section-kicker">Account Recovery</p>
                                <h1 className="mb-3 h3 fw-bold">Reset Password</h1>
                                {devTokenNotice && (
                                    <div className="alert alert-info py-2 px-3 small" role="alert">
                                        {devTokenNotice}
                                    </div>
                                )}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Reset Token</label>
                                    <input
                                        className="form-control"
                                        type="text"
                                        placeholder="Paste reset token"
                                        value={token}
                                        required
                                        onChange={(e) => setToken(e.target.value)}
                                    />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">New Password</label>
                                    <PasswordInput
                                        placeholder="At least 6 characters"
                                        value={newPassword}
                                        required
                                        showStrength
                                        autoComplete="new-password"
                                        onChange={(e) => setNewPassword(e.target.value)}
                                    />
                                </div>
                                <div className="mb-4">
                                    <label className="form-label fw-semibold">Confirm Password</label>
                                    <PasswordInput
                                        placeholder="Re-enter new password"
                                        value={confirmPassword}
                                        required
                                        autoComplete="new-password"
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </div>
                                <button className="btn btn-primary w-100 py-2 fw-semibold" type="submit" disabled={loading}>
                                    {loading ? "Updating..." : "Update Password"}
                                </button>
                                <div className="text-center mt-3 pt-3 border-top">
                                    <Link to="/login" className="text-primary fw-semibold small">Back to Sign In</Link>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};
