import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";

const getPasswordStrength = (value) => {
    if (!value) return { score: 0, label: "", color: "transparent", barBg: "transparent" };
    let score = 0;
    if (value.length >= 6) score += 1;
    if (value.length >= 10) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;

    if (score <= 1) return { score: 25, label: "Weak", color: "#ef4444", barBg: "#ef4444" };
    if (score === 2) return { score: 50, label: "Fair", color: "#f59e0b", barBg: "#f59e0b" };
    if (score === 3) return { score: 75, label: "Good", color: "var(--brand-2)", barBg: "var(--brand-2)" };
    return { score: 100, label: "Strong", color: "var(--brand)", barBg: "var(--brand-gradient)" };
};

export const PasswordInput = ({
    value,
    onChange,
    placeholder = "Enter password",
    required = false,
    showStrength = false,
    className = "form-control",
    id,
    name,
    autoComplete
}) => {
    const [visible, setVisible] = useState(false);
    const strength = showStrength ? getPasswordStrength(value) : null;

    return (
        <div>
            <div className="theme-password-wrap">
                <input
                    id={id}
                    name={name}
                    type={visible ? "text" : "password"}
                    className={`${className} theme-password-input`}
                    placeholder={placeholder}
                    value={value}
                    required={required}
                    autoComplete={autoComplete}
                    onChange={onChange}
                />
                <button
                    type="button"
                    className="theme-password-toggle"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    title={visible ? "Hide password" : "Show password"}
                    tabIndex={-1}
                >
                    {visible ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                </button>
            </div>
            {showStrength && value && (
                <div className="mt-2">
                    <div className="theme-password-meter">
                        <div
                            role="progressbar"
                            style={{
                                height: "100%",
                                width: `${strength.score}%`,
                                background: strength.barBg,
                                borderRadius: "999px",
                                transition: "width 0.25s ease"
                            }}
                            aria-valuenow={strength.score}
                            aria-valuemin="0"
                            aria-valuemax="100"
                        />
                    </div>
                    <small className="d-block mt-1 fw-semibold" style={{ color: strength.color, fontSize: "0.75rem" }}>
                        Password strength: {strength.label}
                    </small>
                </div>
            )}
        </div>
    );
};
