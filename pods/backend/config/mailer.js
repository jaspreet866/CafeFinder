const nodemailer = require("nodemailer");

const getMailTransporter = () => {
    const user = process.env.SMTP_USER || process.env.MAILERSEND_SMTP_USER;
    const pass = process.env.SMTP_PASS || process.env.MAILERSEND_SMTP_PASS;
    if (!user || !pass) return null;

    const defaultHost = process.env.MAILERSEND_SMTP_USER && !process.env.SMTP_USER
        ? "smtp.mailersend.net"
        : "smtp.gmail.com";
    const host = process.env.SMTP_HOST || defaultHost;
    const port = Number(process.env.SMTP_PORT) || (host === "smtp.gmail.com" ? 465 : 587);

    return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
    });
};

const isEmailConfigured = () => {
    return Boolean(
        (process.env.BREVO_API_KEY && (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_FROM)) ||
        ((process.env.SMTP_USER || process.env.MAILERSEND_SMTP_USER) &&
            (process.env.SMTP_PASS || process.env.MAILERSEND_SMTP_PASS))
    );
};

async function sendEmail({ to, subject, text, html }) {
    if (process.env.BREVO_API_KEY) {
        const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.SMTP_FROM;
        const senderName = process.env.BREVO_SENDER_NAME || "CafeFinder Support";
        if (!senderEmail) {
            throw new Error("BREVO_SENDER_EMAIL is required when using BREVO_API_KEY");
        }

        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "accept": "application/json",
                "api-key": process.env.BREVO_API_KEY,
                "content-type": "application/json"
            },
            body: JSON.stringify({
                sender: { name: senderName, email: senderEmail },
                to: [{ email: to }],
                subject,
                textContent: text,
                htmlContent: html
            })
        });

        if (!res.ok) {
            const errBody = await res.text().catch(() => "");
            throw new Error(`Brevo API error (${res.status}): ${errBody}`);
        }
        return true;
    }

    const transporter = getMailTransporter();
    if (!transporter) {
        return false;
    }

    const fromAddress =
        process.env.SMTP_FROM ||
        process.env.BREVO_SENDER_EMAIL ||
        process.env.SMTP_USER ||
        process.env.MAILERSEND_SMTP_USER;

    await transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        text,
        html
    });
    return true;
}

module.exports = { getMailTransporter, isEmailConfigured, sendEmail };
