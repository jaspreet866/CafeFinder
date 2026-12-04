// Centralized API Base URL configuration
const hostname = typeof window !== "undefined" && window.location ? window.location.hostname : "localhost";

const isLocalhost = Boolean(
    hostname === "localhost" ||
    hostname === "[::1]" ||
    hostname.match(/^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/)
);

export const API_BASE = process.env.REACT_APP_API_URL
    ? process.env.REACT_APP_API_URL
    : (isLocalhost ? `http://${hostname}:9000` : "https://cafefinder-u2me.onrender.com");

export const getApiUrl = (endpoint) => {
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    return `${API_BASE}${cleanEndpoint}`;
};

export const getAuthToken = () => {
    try {
        const raw = localStorage.getItem("data");
        if (!raw) return "";
        const parsed = JSON.parse(raw);
        return typeof parsed === "string" ? parsed : "";
    } catch {
        return "";
    }
};

export const parseJwtPayload = (token) => {
    try {
        if (!token) return null;
        const parts = token.split(".");
        if (parts.length !== 3) return null;
        const enc = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const str = atob(enc);
        return JSON.parse(str);
    } catch {
        return null;
    }
};

export const isTokenExpired = (token) => {
    const payload = parseJwtPayload(token);
    if (!payload) return true;
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
};

export const clearAuthSession = () => {
    localStorage.removeItem("data");
};

export const authFetch = async (endpoint, options = {}) => {
    const token = getAuthToken();
    const headers = new Headers(options.headers || {});

    if (token && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(getApiUrl(endpoint), {
        ...options,
        headers
    });

    if (response.status === 401 && typeof window !== "undefined") {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent("workwave:unauthorized"));
    }

    return response;
};
