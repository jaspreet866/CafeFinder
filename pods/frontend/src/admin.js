import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Rating } from "react-simple-star-rating";
import { showConfirm, showError, showSuccess } from "./alerts";
import { authFetch } from "./apiConfig";
import { Context } from "./usecontext";
import { AdminCharts } from "./AdminCharts";
import {
    FaUsers,
    FaStore,
    FaCalendarCheck,
    FaStar,
    FaTrash,
    FaSearch,
    FaTimes,
    FaFilter,
    FaUserShield,
    FaTag,
    FaChartLine,
    FaSyncAlt,
    FaChevronLeft,
    FaChevronRight,
    FaUserTie,
    FaHotel,
    FaUtensils,
    FaBuilding,
    FaRupeeSign,
    FaClock,
    FaBell,
    FaPaperPlane
} from "react-icons/fa";

const ITEMS_PER_PAGE = 8;

const getStatusBadgeClass = (status) => {
    const s = String(status || "Pending").toLowerCase();
    if (s === "confirmed") return "text-bg-success";
    if (s === "declined" || s === "cancelled" || s === "rejected") return "text-bg-danger";
    return "text-bg-warning";
};

export const Admin = () => {
    const { utype, authReady } = useContext(Context);

    const [summary, setSummary] = useState({
        totalUsers: 0,
        totalOwners: 0,
        totalPlaces: 0,
        totalCategories: 0,
        totalReservations: 0,
        totalHotelBookings: 0,
        totalReviews: 0,
        totalCoworkRequests: 0,
        totalMenuItems: 0,
        totalWishlists: 0,
        totalPreOrderRevenue: 0,
        pendingRequests: 0,
        pendingTables: 0,
        pendingHotels: 0,
        avgPlatformRating: 0
    });

    const [owners, setOwners] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [allPlaces, setAllPlaces] = useState([]);
    const [allCats, setAllCats] = useState([]);
    const [allReservations, setAllReservations] = useState([]);
    const [allHotels, setAllHotels] = useState([]);
    const [allReviews, setAllReviews] = useState([]);
    const [allMenuItems, setAllMenuItems] = useState([]);
    const [allCowork, setAllCowork] = useState([]);
    const [allNotifications, setAllNotifications] = useState([]);

    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [activeSection, setActiveSection] = useState("dashboard");
    const [selectedOwnerId, setSelectedOwnerId] = useState(null);

    // Notify Owner modal state
    const [notifyModalOpen, setNotifyModalOpen] = useState(false);
    const [notifyOwnerId, setNotifyOwnerId] = useState("");
    const [notifyOwnerEmail, setNotifyOwnerEmail] = useState("");
    const [notifyPlaceName, setNotifyPlaceName] = useState("");
    const [notifyBookingType, setNotifyBookingType] = useState("");
    const [notifyBookingId, setNotifyBookingId] = useState("");
    const [notifyTitle, setNotifyTitle] = useState("");
    const [notifyMessage, setNotifyMessage] = useState("");
    const [notifyType, setNotifyType] = useState("reminder");
    const [sendingNotif, setSendingNotif] = useState(false);

    // Pagination states
    const [placesPage, setPlacesPage] = useState(1);
    const [usersPage, setUsersPage] = useState(1);
    const [reservationsPage, setReservationsPage] = useState(1);
    const [hotelsPage, setHotelsPage] = useState(1);
    const [menuPage, setMenuPage] = useState(1);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedQuery(searchQuery.trim().toLowerCase()), 250);
        return () => clearTimeout(handler);
    }, [searchQuery]);

    useEffect(() => {
        setPlacesPage(1);
        setUsersPage(1);
        setReservationsPage(1);
        setHotelsPage(1);
        setMenuPage(1);
    }, [debouncedQuery]);

    const fetchOverview = useCallback(async () => {
        setLoading(true);
        try {
            const res = await authFetch("/api/admin/overview");
            if (!res.ok) {
                showError("Access Error", "Could not load admin dashboard data.");
                return;
            }
            const data = await res.json();
            if (data.statuscode === 1) {
                setSummary(data.summary || {});
                setOwners(data.owners || []);
                setAllUsers(data.users || []);
                setAllPlaces(data.places || []);
                setAllCats(data.categories || []);
                setAllReservations(data.reservations || []);
                setAllHotels(data.hotelBookings || []);
                setAllReviews(data.reviews || []);
                setAllMenuItems(data.menuItems || []);
                setAllCowork(data.coworkRequests || []);
                setAllNotifications(data.notifications || []);
            }
        } catch (err) {
            console.error("Admin overview fetch error:", err);
            showError("Network Error", "Unable to fetch admin overview.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (authReady && utype === "Admin") {
            fetchOverview();
        }
    }, [authReady, utype, fetchOverview]);

    const placeNameById = useMemo(() => {
        const map = {};
        allPlaces.forEach((p) => {
            map[String(p._id)] = p.Placename;
        });
        return map;
    }, [allPlaces]);

    // Notification actions (Admin notifies owners — Admin cannot approve/decline bookings)
    const openNotifyModal = ({
        ownerId = "",
        ownerEmail = "",
        placeName = "",
        bookingType = "",
        bookingId = "",
        title = "",
        message = "",
        type = "reminder"
    } = {}) => {
        setNotifyOwnerId(ownerId ? String(ownerId) : "");
        setNotifyOwnerEmail(ownerEmail || "");
        setNotifyPlaceName(placeName || "");
        setNotifyBookingType(bookingType || "");
        setNotifyBookingId(bookingId ? String(bookingId) : "");
        setNotifyTitle(title);
        setNotifyMessage(message);
        setNotifyType(type);
        setNotifyModalOpen(true);
    };

    const handleSendNotification = async (e) => {
        e.preventDefault();
        if (!notifyTitle.trim() || !notifyMessage.trim()) {
            showError("Missing Fields", "Please enter both a title and a message.");
            return;
        }
        setSendingNotif(true);
        try {
            const res = await authFetch("/api/admin/notifications", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ownerId: notifyOwnerId,
                    ownerEmail: notifyOwnerEmail,
                    placeName: notifyPlaceName,
                    bookingType: notifyBookingType,
                    bookingId: notifyBookingId,
                    title: notifyTitle.trim(),
                    message: notifyMessage.trim(),
                    type: notifyType
                })
            });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Notification Sent", "The owner will see this alert on their dashboard.");
                setNotifyModalOpen(false);
                fetchOverview();
            } else {
                showError("Could Not Send", data.message || "Unable to send notification to this owner.");
            }
        } catch {
            showError("Network Error", "Failed to send notification.");
        } finally {
            setSendingNotif(false);
        }
    };

    const deleteNotification = async (id) => {
        const confirm = await showConfirm({
            title: "Delete Notification?",
            text: "Remove this notification from the owner's dashboard?",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/admin/notifications/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Notification removed.");
                fetchOverview();
            }
        } catch {
            showError("Network Error", "Failed to delete notification.");
        }
    };

    const deleteReservation = async (id) => {
        const confirm = await showConfirm({
            title: "Delete Reservation?",
            text: "This will permanently remove the table reservation.",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/cancelreservation/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Reservation removed.");
                fetchOverview();
            } else {
                showError("Error", "Could not remove reservation.");
            }
        } catch {
            showError("Network Error", "Failed to delete reservation.");
        }
    };

    const deleteHotelBooking = async (id) => {
        const confirm = await showConfirm({
            title: "Delete Room Booking?",
            text: "This will permanently remove the room booking request.",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/cancelhotel/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Room booking removed.");
                fetchOverview();
            } else {
                showError("Error", "Could not remove booking.");
            }
        } catch {
            showError("Network Error", "Failed to delete room booking.");
        }
    };

    const deleteUser = async (id, name) => {
        const confirm = await showConfirm({
            title: `Remove "${name || "User"}"?`,
            text: "This will permanently delete the account.",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/removeuser/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "User account removed.");
                fetchOverview();
            } else {
                showError("Error", "Could not remove user.");
            }
        } catch {
            showError("Network Error", "Failed to delete user.");
        }
    };

    const deletePlace = async (id, name) => {
        const confirm = await showConfirm({
            title: `Delete "${name || "Place"}"?`,
            text: "This will permanently remove this listing.",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/removeplace/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Place removed.");
                fetchOverview();
            } else {
                showError("Error", "Could not remove place.");
            }
        } catch {
            showError("Network Error", "Failed to delete place.");
        }
    };

    const deleteCategory = async (id, name) => {
        const confirm = await showConfirm({
            title: `Delete Category "${name || ""}"?`,
            text: "This action cannot be undone.",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/removecategory/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Category removed.");
                fetchOverview();
            } else {
                showError("Error", "Could not remove category.");
            }
        } catch {
            showError("Network Error", "Failed to delete category.");
        }
    };

    const deleteReview = async (id) => {
        const confirm = await showConfirm({
            title: "Delete Review?",
            text: "This will permanently remove the customer review.",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/removereview/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Review removed.");
                fetchOverview();
            } else {
                showError("Error", "Could not remove review.");
            }
        } catch {
            showError("Network Error", "Failed to delete review.");
        }
    };

    const toggleMenuItemStock = async (id) => {
        try {
            const res = await authFetch(`/api/menu/${id}/toggle`, { method: "put" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Stock Updated", data.inStock ? "Marked In Stock." : "Marked Out of Stock.");
                fetchOverview();
            }
        } catch {
            showError("Network Error", "Failed to toggle menu item stock.");
        }
    };

    const deleteMenuItem = async (id, name) => {
        const confirm = await showConfirm({
            title: `Delete "${name || "Item"}"?`,
            text: "Remove this item from the owner's menu?",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/menu/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Menu item removed.");
                fetchOverview();
            }
        } catch {
            showError("Network Error", "Failed to delete menu item.");
        }
    };

    const deleteCoworkRequest = async (id) => {
        const confirm = await showConfirm({
            title: "Remove Coworking Inquiry?",
            text: "Delete this coworking inquiry record?",
            confirmButtonText: "Delete",
            confirmButtonColor: "#e63946"
        });
        if (!confirm.isConfirmed) return;
        try {
            const res = await authFetch(`/api/cowork/${id}`, { method: "delete" });
            const data = await res.json();
            if (data.statuscode === 1) {
                showSuccess("Deleted", "Coworking inquiry removed.");
                fetchOverview();
            }
        } catch {
            showError("Network Error", "Failed to remove coworking inquiry.");
        }
    };

    // Filtering
    const q = debouncedQuery;
    const filteredOwners = useMemo(
        () =>
            owners.filter(
                (o) =>
                    !q ||
                    (o.Name || "").toLowerCase().includes(q) ||
                    (o.Email || "").toLowerCase().includes(q) ||
                    o.places.some((p) => (p.Placename || "").toLowerCase().includes(q))
            ),
        [owners, q]
    );

    const filteredPlaces = useMemo(
        () =>
            allPlaces.filter(
                (p) =>
                    !q ||
                    (p.Placename || "").toLowerCase().includes(q) ||
                    (p.City || "").toLowerCase().includes(q) ||
                    (p.Address || "").toLowerCase().includes(q) ||
                    (p.OwnerEmail || "").toLowerCase().includes(q)
            ),
        [allPlaces, q]
    );

    const filteredUsers = useMemo(
        () =>
            allUsers.filter(
                (u) =>
                    !q ||
                    (u.Name || "").toLowerCase().includes(q) ||
                    (u.Email || "").toLowerCase().includes(q) ||
                    (u.UserType || "").toLowerCase().includes(q)
            ),
        [allUsers, q]
    );

    const filteredReservations = useMemo(
        () =>
            allReservations.filter(
                (r) =>
                    !q ||
                    (r.Name || "").toLowerCase().includes(q) ||
                    (r.Email || "").toLowerCase().includes(q) ||
                    (r.Placename || "").toLowerCase().includes(q) ||
                    (r.Status || "").toLowerCase().includes(q)
            ),
        [allReservations, q]
    );

    const filteredHotels = useMemo(
        () =>
            allHotels.filter(
                (h) =>
                    !q ||
                    (h.Name || "").toLowerCase().includes(q) ||
                    (h.Email || "").toLowerCase().includes(q) ||
                    (h.Placename || "").toLowerCase().includes(q) ||
                    (h.RoomType || "").toLowerCase().includes(q) ||
                    (h.Status || "").toLowerCase().includes(q)
            ),
        [allHotels, q]
    );

    const filteredReviews = useMemo(
        () =>
            allReviews.filter(
                (r) =>
                    !q ||
                    (r.Name || "").toLowerCase().includes(q) ||
                    (r.Msg || "").toLowerCase().includes(q) ||
                    (placeNameById[String(r.ID)] || "").toLowerCase().includes(q)
            ),
        [allReviews, q, placeNameById]
    );

    const filteredMenu = useMemo(
        () =>
            allMenuItems.filter(
                (m) =>
                    !q ||
                    (m.Name || "").toLowerCase().includes(q) ||
                    (m.Category || "").toLowerCase().includes(q) ||
                    (placeNameById[String(m.PlaceID)] || "").toLowerCase().includes(q)
            ),
        [allMenuItems, q, placeNameById]
    );

    const filteredCowork = useMemo(
        () =>
            allCowork.filter(
                (c) =>
                    !q ||
                    (c.Name || "").toLowerCase().includes(q) ||
                    (c.Email || "").toLowerCase().includes(q) ||
                    (c.SpaceType || "").toLowerCase().includes(q)
            ),
        [allCowork, q]
    );

    // Defense-in-depth Admin-only check
    if (!authReady) return null;
    if (utype !== "Admin") {
        return <Navigate to="/" replace />;
    }

    const paginate = (arr, page) => arr.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

    const navItems = [
        { key: "dashboard", label: "Analytics & Charts", icon: <FaChartLine />, count: null },
        { key: "owners", label: "Owners & Partners", icon: <FaUserTie />, count: owners.length },
        { key: "places", label: "All Places", icon: <FaStore />, count: allPlaces.length },
        { key: "reservations", label: "Table Bookings", icon: <FaCalendarCheck />, count: allReservations.length },
        { key: "hotels", label: "Room Bookings", icon: <FaHotel />, count: allHotels.length },
        { key: "menus", label: "Owner Menus", icon: <FaUtensils />, count: allMenuItems.length },
        { key: "cowork", label: "Coworking Leads", icon: <FaBuilding />, count: allCowork.length },
        { key: "notifications", label: "Notifications", icon: <FaBell />, count: allNotifications.length },
        { key: "reviews", label: "Reviews", icon: <FaStar />, count: allReviews.length },
        { key: "users", label: "All Users", icon: <FaUsers />, count: allUsers.length },
        { key: "categories", label: "Categories", icon: <FaTag />, count: allCats.length }
    ];

    const selectedOwner = owners.find((o) => o._id === selectedOwnerId) || null;

    return (
        <main className="admin-shell">
            <div className="container-fluid px-lg-4">
                <div className="admin-layout">
                    {/* Sidebar */}
                    <aside className="admin-sidebar">
                        <div className="admin-brand">
                            <span className="admin-brand-icon">
                                <FaUserShield />
                            </span>
                            <div className="admin-brand-text">
                                <h2>Admin Control</h2>
                                <span>Full Platform &amp; Owner Data</span>
                            </div>
                        </div>

                        <nav className="admin-nav">
                            {navItems.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    className={`admin-nav-item ${activeSection === item.key ? "active" : ""}`}
                                    onClick={() => setActiveSection(item.key)}
                                >
                                    <span className="nav-icon">{item.icon}</span>
                                    <span>{item.label}</span>
                                    {item.count !== null && (
                                        <span className="admin-nav-count">{item.count}</span>
                                    )}
                                </button>
                            ))}
                        </nav>

                        <div className="admin-sidebar-footer">
                            <button className="btn-refresh-data" onClick={fetchOverview} disabled={loading}>
                                <FaSyncAlt className={loading ? "spin-icon" : ""} /> {loading ? "Refreshing..." : "Refresh All Data"}
                            </button>
                        </div>
                    </aside>

                    {/* Main Area */}
                    <section className="admin-content">
                        <div className="admin-top-bar">
                            <div className="admin-hero-text">
                                <span className="admin-pill-status">
                                    <span className="pulse-dot"></span> Admin Only
                                </span>
                                <h1>Admin Command Center</h1>
                                <p>Complete oversight of every owner, listing, booking, menu, inquiry &amp; review</p>
                            </div>

                            <div className="admin-search-wrapper">
                                <div className="admin-search-input-group">
                                    <FaSearch className="search-icon" />
                                    <input
                                        type="text"
                                        className="form-control admin-search-field"
                                        placeholder="Search owners, places, bookings, menus..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    {searchQuery && (
                                        <button className="clear-search-btn" onClick={() => setSearchQuery("")}>
                                            <FaTimes />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Top KPI Cards */}
                        <div className="row g-3 mb-4">
                            {[
                                { label: "Total Users", value: summary.totalUsers || 0, icon: <FaUsers />, sub: `${summary.totalOwners || 0} owners`, target: "users" },
                                { label: "Listed Places", value: summary.totalPlaces || 0, icon: <FaStore />, sub: `${summary.totalCategories || 0} categories`, target: "places" },
                                { label: "Table Bookings", value: summary.totalReservations || 0, icon: <FaCalendarCheck />, sub: `${summary.pendingTables || 0} pending`, target: "reservations" },
                                { label: "Room Bookings", value: summary.totalHotelBookings || 0, icon: <FaHotel />, sub: `${summary.pendingHotels || 0} pending`, target: "hotels" },
                                { label: "Pre-Order Revenue", value: `₹${(summary.totalPreOrderRevenue || 0).toLocaleString()}`, icon: <FaRupeeSign />, sub: "Across all owners", target: "reservations" },
                                { label: "Avg Rating", value: summary.avgPlatformRating ? `${summary.avgPlatformRating} ★` : "—", icon: <FaStar />, sub: `${summary.totalReviews || 0} reviews`, target: "reviews" },
                                { label: "Menu Items", value: summary.totalMenuItems || 0, icon: <FaUtensils />, sub: "All owner menus", target: "menus" },
                                { label: "Pending Actions", value: summary.pendingRequests || 0, icon: <FaClock />, sub: `${summary.totalCoworkRequests || 0} cowork leads`, target: "owners" }
                            ].map((kpi) => (
                                <div className="col-6 col-md-4 col-xl-3" key={kpi.label}>
                                    <div
                                        className="admin-kpi-mini h-100"
                                        onClick={() => setActiveSection(kpi.target)}
                                        style={{ cursor: "pointer" }}
                                    >
                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                            <span className="text-muted small fw-semibold">{kpi.label}</span>
                                            <span style={{ color: "var(--brand)" }}>{kpi.icon}</span>
                                        </div>
                                        <div className="h4 fw-bold mb-1">{loading ? "—" : kpi.value}</div>
                                        <small className="text-muted">{kpi.sub}</small>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Quick Pills Navigation (mobile friendly) */}
                        <div className="d-flex flex-wrap gap-2 mb-4">
                            {navItems.map((item) => (
                                <button
                                    key={`chip-${item.key}`}
                                    type="button"
                                    className={`theme-chip ${activeSection === item.key ? "active" : ""}`}
                                    onClick={() => setActiveSection(item.key)}
                                >
                                    {item.icon} {item.label}
                                    {item.count !== null ? ` (${item.count})` : ""}
                                </button>
                            ))}
                        </div>

                        {/* ANALYTICS & CHARTS SECTION */}
                        {activeSection === "dashboard" && (
                            <>
                                <AdminSectionHead
                                    title="Platform & Owner Analytics (Chart.js)"
                                    count={6}
                                    icon={<FaChartLine />}
                                />
                                <AdminCharts
                                    owners={owners}
                                    users={allUsers}
                                    places={allPlaces}
                                    reservations={allReservations}
                                    hotelBookings={allHotels}
                                    reviews={allReviews}
                                />
                            </>
                        )}

                        {/* OWNERS & PARTNERS FULL DATA */}
                        {(activeSection === "dashboard" || activeSection === "owners") && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead
                                    title="All Owners & Partner Performance"
                                    count={filteredOwners.length}
                                    icon={<FaUserTie />}
                                />
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Owner / Partner</th>
                                                    <th>Places</th>
                                                    <th>Table Bookings</th>
                                                    <th>Room Bookings</th>
                                                    <th>Menu Items</th>
                                                    <th>Reviews / Avg</th>
                                                    <th>Pre-Order Rev</th>
                                                    <th className="text-end">Inspect</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredOwners.length > 0 ? (
                                                    filteredOwners.map((o) => (
                                                        <tr key={o._id}>
                                                            <td>
                                                                <div className="fw-bold">{o.Name}</div>
                                                                <small className="text-muted">{o.Email || "No email"}</small>
                                                            </td>
                                                            <td>
                                                                <span className="theme-chip-badge">{o.placesCount}</span>
                                                            </td>
                                                            <td>
                                                                <div className="fw-semibold">{o.tableBookings.total} total</div>
                                                                <small className="text-muted">
                                                                    {o.tableBookings.pending}P • {o.tableBookings.confirmed}C • {o.tableBookings.declined}D
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="fw-semibold">{o.hotelBookings.total} total</div>
                                                                <small className="text-muted">
                                                                    {o.hotelBookings.pending}P • {o.hotelBookings.confirmed}C • {o.hotelBookings.declined}D
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="fw-semibold">{o.menuItemsCount}</div>
                                                                {o.outOfStockCount > 0 && (
                                                                    <small className="text-danger">{o.outOfStockCount} out of stock</small>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <div className="fw-semibold">{o.reviewsCount} reviews</div>
                                                                <small className="text-muted">
                                                                    {o.avgRating > 0 ? `${o.avgRating} ★ avg` : "No ratings"}
                                                                </small>
                                                            </td>
                                                            <td className="fw-bold">
                                                                ₹{(o.tableBookings.preOrderRevenue || 0).toLocaleString()}
                                                            </td>
                                                            <td className="text-end">
                                                                <div className="d-inline-flex gap-1">
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                                                                        title="Send notification to owner"
                                                                        onClick={() =>
                                                                            openNotifyModal({
                                                                                ownerId: o._id === "unassigned" ? "" : o._id,
                                                                                ownerEmail: o.Email,
                                                                                title: "Admin Update",
                                                                                message: `Hello ${o.Name}, please review your pending bookings and listings on your Partner Portal.`,
                                                                                type: o.tableBookings.pending + o.hotelBookings.pending > 0 ? "reminder" : "info"
                                                                            })
                                                                        }
                                                                    >
                                                                        <FaBell /> Notify
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-sm btn-outline-primary"
                                                                        onClick={() =>
                                                                            setSelectedOwnerId(selectedOwnerId === o._id ? null : o._id)
                                                                        }
                                                                    >
                                                                        {selectedOwnerId === o._id ? "Hide" : "Places"}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={8} text="No matching owners found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {selectedOwner && (
                                    <div className="admin-chart-card mt-3">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div>
                                                <h4 className="h6 fw-bold mb-0">{selectedOwner.Name} — Listed Places ({selectedOwner.places.length})</h4>
                                                <small className="text-muted">{selectedOwner.Email}</small>
                                            </div>
                                            <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedOwnerId(null)}>
                                                Close
                                            </button>
                                        </div>
                                        {selectedOwner.places.length > 0 ? (
                                            <div className="row g-2">
                                                {selectedOwner.places.map((p) => (
                                                    <div className="col-md-4" key={p._id}>
                                                        <div className="p-3 rounded-3 border">
                                                            <div className="fw-bold">{p.Placename}</div>
                                                            <small className="text-muted d-block">{p.City} • {p.Rating} ★</small>
                                                            <div className="d-flex gap-1 mt-2 flex-wrap">
                                                                {p.WiFi && <span className="badge text-bg-primary">WiFi</span>}
                                                                {p.Gaming && <span className="badge text-bg-info">Gaming</span>}
                                                                {p.Meeting && <span className="badge text-bg-success">Meeting</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-muted mb-0 small">This owner has not listed any places yet.</p>
                                        )}
                                    </div>
                                )}
                            </section>
                        )}

                        {/* ALL PLACES */}
                        {activeSection === "places" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="All Listed Places" count={filteredPlaces.length} icon={<FaStore />} />
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Place Name</th>
                                                    <th>City / Address</th>
                                                    <th>Owner Email</th>
                                                    <th>Rating</th>
                                                    <th className="text-end">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginate(filteredPlaces, placesPage).length > 0 ? (
                                                    paginate(filteredPlaces, placesPage).map((p) => (
                                                        <tr key={p._id}>
                                                            <td className="fw-bold">{p.Placename}</td>
                                                            <td>
                                                                <div>{p.City || "—"}</div>
                                                                <small className="text-muted">{p.Address || ""}</small>
                                                            </td>
                                                            <td>{p.OwnerEmail || "Unassigned"}</td>
                                                            <td>{p.Rating || "—"} ★</td>
                                                            <td className="text-end">
                                                                <button
                                                                    className="btn btn-sm btn-outline-danger"
                                                                    onClick={() => deletePlace(p._id, p.Placename)}
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={5} text="No matching places found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <PaginationControls
                                        currentPage={placesPage}
                                        totalItems={filteredPlaces.length}
                                        itemsPerPage={ITEMS_PER_PAGE}
                                        onPageChange={setPlacesPage}
                                    />
                                </div>
                            </section>
                        )}

                        {/* TABLE RESERVATIONS */}
                        {activeSection === "reservations" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="All Table Reservations" count={filteredReservations.length} icon={<FaCalendarCheck />} />
                                <div className="alert alert-info py-2 px-3 small mb-3 rounded-3 d-flex align-items-center gap-2">
                                    <FaBell />
                                    <span>Only the <strong>place owner</strong> can approve or decline bookings. Use <strong>Notify Owner</strong> to send a reminder to their dashboard.</span>
                                </div>
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Customer</th>
                                                    <th>Place</th>
                                                    <th>Date &amp; Slot</th>
                                                    <th>Guests</th>
                                                    <th>Pre-Order</th>
                                                    <th>Status</th>
                                                    <th className="text-end">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginate(filteredReservations, reservationsPage).length > 0 ? (
                                                    paginate(filteredReservations, reservationsPage).map((r) => (
                                                        <tr key={r._id}>
                                                            <td>
                                                                <div className="fw-semibold">{r.Name}</div>
                                                                <small className="text-muted">{r.Email}</small>
                                                            </td>
                                                            <td>{r.Placename || "General Table"}</td>
                                                            <td>
                                                                <div>{r.Date}</div>
                                                                <small className="text-muted">{r.TimeSlot}</small>
                                                            </td>
                                                            <td>{r.Guests}</td>
                                                            <td>₹{Number(r.PreOrderTotal) || 0}</td>
                                                            <td>
                                                                <span className={`badge ${getStatusBadgeClass(r.Status)}`}>
                                                                    {r.Status || "Pending"}
                                                                </span>
                                                            </td>
                                                            <td className="text-end">
                                                                <div className="d-inline-flex gap-1">
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                                                                        title="Notify owner to review this reservation"
                                                                        onClick={() =>
                                                                            openNotifyModal({
                                                                                ownerId: r.OwnerId || "",
                                                                                ownerEmail: r.OwnerEmail || "",
                                                                                placeName: r.Placename || "",
                                                                                bookingType: "table",
                                                                                bookingId: r._id,
                                                                                title: `Action Needed: Table Reservation at ${r.Placename || "your cafe"}`,
                                                                                message: `Customer ${r.Name} has a ${(r.Status || "Pending").toLowerCase()} table reservation for ${r.Guests} guest(s) on ${r.Date} (${r.TimeSlot}). Please review and approve or decline it in your Partner Portal.`,
                                                                                type: (r.Status || "Pending") === "Pending" ? "urgent" : "reminder"
                                                                            })
                                                                        }
                                                                    >
                                                                        <FaBell /> Notify Owner
                                                                    </button>
                                                                    <button
                                                                        className="btn btn-sm btn-outline-danger"
                                                                        title="Delete"
                                                                        onClick={() => deleteReservation(r._id)}
                                                                    >
                                                                        <FaTrash />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={7} text="No matching table reservations found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <PaginationControls
                                        currentPage={reservationsPage}
                                        totalItems={filteredReservations.length}
                                        itemsPerPage={ITEMS_PER_PAGE}
                                        onPageChange={setReservationsPage}
                                    />
                                </div>
                            </section>
                        )}

                        {/* HOTEL / ROOM BOOKINGS */}
                        {activeSection === "hotels" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="All Room / Hotel Bookings" count={filteredHotels.length} icon={<FaHotel />} />
                                <div className="alert alert-info py-2 px-3 small mb-3 rounded-3 d-flex align-items-center gap-2">
                                    <FaBell />
                                    <span>Only the <strong>place owner</strong> can approve or decline room bookings. Use <strong>Notify Owner</strong> to alert them on their dashboard.</span>
                                </div>
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Guest</th>
                                                    <th>Place / Owner</th>
                                                    <th>Room Type</th>
                                                    <th>Check-In / Out</th>
                                                    <th>Status</th>
                                                    <th className="text-end">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginate(filteredHotels, hotelsPage).length > 0 ? (
                                                    paginate(filteredHotels, hotelsPage).map((h) => (
                                                        <tr key={h._id}>
                                                            <td>
                                                                <div className="fw-semibold">{h.Name}</div>
                                                                <small className="text-muted">{h.Email}</small>
                                                            </td>
                                                            <td>
                                                                <div>{h.Placename || "Hotel Room"}</div>
                                                                <small className="text-muted">{h.OwnerEmail || "—"}</small>
                                                            </td>
                                                            <td>{h.RoomType} ({h.Rooms || 1})</td>
                                                            <td>
                                                                <div>{h.CheckIn} → {h.CheckOut}</div>
                                                            </td>
                                                            <td>
                                                                <span className={`badge ${getStatusBadgeClass(h.Status)}`}>
                                                                    {h.Status || "Pending"}
                                                                </span>
                                                            </td>
                                                            <td className="text-end">
                                                                <div className="d-inline-flex gap-1">
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                                                                        title="Notify owner to review this room booking"
                                                                        onClick={() =>
                                                                            openNotifyModal({
                                                                                ownerId: h.OwnerId || "",
                                                                                ownerEmail: h.OwnerEmail || "",
                                                                                placeName: h.Placename || "",
                                                                                bookingType: "hotel",
                                                                                bookingId: h._id,
                                                                                title: `Action Needed: Room Booking at ${h.Placename || "your property"}`,
                                                                                message: `Guest ${h.Name} requested ${h.Rooms || 1} × ${h.RoomType} (${h.CheckIn} to ${h.CheckOut}). Please approve or decline it in your Partner Portal.`,
                                                                                type: (h.Status || "Pending") === "Pending" ? "urgent" : "reminder"
                                                                            })
                                                                        }
                                                                    >
                                                                        <FaBell /> Notify Owner
                                                                    </button>
                                                                    <button
                                                                        className="btn btn-sm btn-outline-danger"
                                                                        title="Delete"
                                                                        onClick={() => deleteHotelBooking(h._id)}
                                                                    >
                                                                        <FaTrash />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={6} text="No matching room bookings found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <PaginationControls
                                        currentPage={hotelsPage}
                                        totalItems={filteredHotels.length}
                                        itemsPerPage={ITEMS_PER_PAGE}
                                        onPageChange={setHotelsPage}
                                    />
                                </div>
                            </section>
                        )}

                        {/* ALL OWNER MENUS */}
                        {activeSection === "menus" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="All Owner Digital Menus" count={filteredMenu.length} icon={<FaUtensils />} />
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Item</th>
                                                    <th>Place</th>
                                                    <th>Category</th>
                                                    <th>Price</th>
                                                    <th>Stock</th>
                                                    <th className="text-end">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginate(filteredMenu, menuPage).length > 0 ? (
                                                    paginate(filteredMenu, menuPage).map((m) => (
                                                        <tr key={m._id}>
                                                            <td>
                                                                <div className="fw-semibold">{m.Name}</div>
                                                                <small className="text-muted">{m.IsVeg ? "Veg" : "Non-Veg"}</small>
                                                            </td>
                                                            <td>{placeNameById[String(m.PlaceID)] || m.PlaceID}</td>
                                                            <td>{m.Category}</td>
                                                            <td>₹{m.Price}</td>
                                                            <td>
                                                                <button
                                                                    type="button"
                                                                    className={`badge border-0 ${m.InStock ? "text-bg-success" : "text-bg-danger"}`}
                                                                    style={{ cursor: "pointer" }}
                                                                    onClick={() => toggleMenuItemStock(m._id)}
                                                                >
                                                                    {m.InStock ? "In Stock" : "Out of Stock"}
                                                                </button>
                                                            </td>
                                                            <td className="text-end">
                                                                <button
                                                                    className="btn btn-sm btn-outline-danger"
                                                                    onClick={() => deleteMenuItem(m._id, m.Name)}
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={6} text="No matching menu items found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <PaginationControls
                                        currentPage={menuPage}
                                        totalItems={filteredMenu.length}
                                        itemsPerPage={ITEMS_PER_PAGE}
                                        onPageChange={setMenuPage}
                                    />
                                </div>
                            </section>
                        )}

                        {/* COWORKING INQUIRIES */}
                        {activeSection === "cowork" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="Coworking Space Inquiries" count={filteredCowork.length} icon={<FaBuilding />} />
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Name</th>
                                                    <th>Email</th>
                                                    <th>Phone</th>
                                                    <th>Space Type</th>
                                                    <th className="text-end">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredCowork.length > 0 ? (
                                                    filteredCowork.map((c) => (
                                                        <tr key={c._id}>
                                                            <td className="fw-semibold">{c.Name}</td>
                                                            <td>{c.Email}</td>
                                                            <td>{c.Phone}</td>
                                                            <td><span className="theme-chip-badge">{c.SpaceType}</span></td>
                                                            <td className="text-end">
                                                                <button
                                                                    className="btn btn-sm btn-outline-danger"
                                                                    onClick={() => deleteCoworkRequest(c._id)}
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={5} text="No coworking inquiries found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* REVIEWS */}
                        {activeSection === "reviews" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="All Customer Reviews & Replies" count={filteredReviews.length} icon={<FaStar />} />
                                <div className="row g-3">
                                    {filteredReviews.length > 0 ? (
                                        filteredReviews.map((rev) => (
                                            <div className="col-md-6" key={rev._id}>
                                                <div className="admin-chart-card h-100">
                                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                                        <div>
                                                            <div className="fw-bold">{rev.Name || "Customer"}</div>
                                                            <small className="text-muted">
                                                                {placeNameById[String(rev.ID)] || "Workspace"} • {rev.Date?.split("T")[0]}
                                                            </small>
                                                        </div>
                                                        <button
                                                            className="btn btn-sm btn-outline-danger"
                                                            onClick={() => deleteReview(rev._id)}
                                                        >
                                                            <FaTrash />
                                                        </button>
                                                    </div>
                                                    <Rating initialValue={parseFloat(rev.Rating) || 0} readonly allowFraction size={16} />
                                                    <p className="mt-2 mb-2 small">{rev.Msg}</p>
                                                    {rev.OwnerReply?.text ? (
                                                        <div className="p-2 rounded-3 border small text-muted">
                                                            <strong>Owner Reply:</strong> {rev.OwnerReply.text}
                                                        </div>
                                                    ) : (
                                                        <small className="text-muted">No owner reply yet</small>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="col-12 text-center py-4 text-muted">No matching reviews found.</div>
                                    )}
                                </div>
                            </section>
                        )}

                        {/* ALL USERS */}
                        {activeSection === "users" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="All User Accounts" count={filteredUsers.length} icon={<FaUsers />} />
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Name</th>
                                                    <th>Email</th>
                                                    <th>Role</th>
                                                    <th className="text-end">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginate(filteredUsers, usersPage).length > 0 ? (
                                                    paginate(filteredUsers, usersPage).map((u) => (
                                                        <tr key={u._id}>
                                                            <td className="fw-semibold">{u.Name}</td>
                                                            <td>{u.Email}</td>
                                                            <td>
                                                                <span
                                                                    className={`badge ${
                                                                        u.UserType === "Admin"
                                                                            ? "text-bg-danger"
                                                                            : u.UserType === "Owner"
                                                                            ? "text-bg-primary"
                                                                            : "text-bg-secondary"
                                                                    }`}
                                                                >
                                                                    {u.UserType || "User"}
                                                                </span>
                                                            </td>
                                                            <td className="text-end">
                                                                {u.UserType !== "Admin" && (
                                                                    <button
                                                                        className="btn btn-sm btn-outline-danger"
                                                                        onClick={() => deleteUser(u._id, u.Name)}
                                                                    >
                                                                        <FaTrash />
                                                                    </button>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={4} text="No matching user accounts found." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <PaginationControls
                                        currentPage={usersPage}
                                        totalItems={filteredUsers.length}
                                        itemsPerPage={ITEMS_PER_PAGE}
                                        onPageChange={setUsersPage}
                                    />
                                </div>
                            </section>
                        )}

                        {/* SENT NOTIFICATIONS */}
                        {activeSection === "notifications" && (
                            <section className="admin-card-section mb-4">
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                    <AdminSectionHead title="Owner Notifications Sent" count={allNotifications.length} icon={<FaBell />} />
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2"
                                        onClick={() =>
                                            openNotifyModal({
                                                ownerId: owners[0]?._id !== "unassigned" ? (owners[0]?._id || "") : "",
                                                ownerEmail: owners[0]?.Email || "",
                                                type: "info"
                                            })
                                        }
                                    >
                                        <FaPaperPlane /> New Notification
                                    </button>
                                </div>
                                <div className="admin-table-card">
                                    <div className="table-responsive">
                                        <table className="table admin-custom-table align-middle mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Title / Message</th>
                                                    <th>Owner</th>
                                                    <th>Priority</th>
                                                    <th>Place / Type</th>
                                                    <th>Status</th>
                                                    <th className="text-end">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {allNotifications.length > 0 ? (
                                                    allNotifications.map((n) => (
                                                        <tr key={n._id}>
                                                            <td style={{ maxWidth: "340px" }}>
                                                                <div className="fw-bold">{n.Title}</div>
                                                                <small className="text-muted">{n.Message}</small>
                                                            </td>
                                                            <td>
                                                                <div>{n.OwnerEmail || n.OwnerId || "—"}</div>
                                                                <small className="text-muted">
                                                                    {n.CreatedAt ? new Date(n.CreatedAt).toLocaleString() : ""}
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <span
                                                                    className={`badge ${
                                                                        n.Type === "urgent"
                                                                            ? "text-bg-danger"
                                                                            : n.Type === "reminder"
                                                                            ? "text-bg-warning"
                                                                            : "text-bg-info"
                                                                    }`}
                                                                >
                                                                    {n.Type}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <div>{n.PlaceName || "General"}</div>
                                                                {n.BookingType && (
                                                                    <small className="text-muted text-capitalize">{n.BookingType} booking</small>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <span className={`badge ${n.IsRead ? "text-bg-success" : "text-bg-secondary"}`}>
                                                                    {n.IsRead ? "Read" : "Unread"}
                                                                </span>
                                                            </td>
                                                            <td className="text-end">
                                                                <button
                                                                    className="btn btn-sm btn-outline-danger"
                                                                    onClick={() => deleteNotification(n._id)}
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <EmptyTableRow colSpan={6} text="No notifications sent to owners yet." />
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* CATEGORIES */}
                        {activeSection === "categories" && (
                            <section className="admin-card-section mb-4">
                                <AdminSectionHead title="Platform Categories" count={allCats.length} icon={<FaTag />} />
                                <div className="row g-3">
                                    {allCats.length > 0 ? (
                                        allCats.map((c) => (
                                            <div className="col-6 col-md-4 col-lg-3" key={c._id}>
                                                <div className="admin-chart-card h-100 text-center">
                                                    <img
                                                        src={c.Img}
                                                        alt={c.Type}
                                                        className="rounded-3 mb-2 object-fit-cover"
                                                        style={{ width: "100%", height: "120px" }}
                                                    />
                                                    <div className="fw-bold mb-2">{c.Type}</div>
                                                    <button
                                                        className="btn btn-sm btn-outline-danger w-100"
                                                        onClick={() => deleteCategory(c._id, c.Type)}
                                                    >
                                                        <FaTrash /> Delete
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="col-12 text-center py-4 text-muted">No categories configured.</div>
                                    )}
                                </div>
                            </section>
                        )}
                    </section>
                </div>
            </div>

            {/* NOTIFY OWNER MODAL */}
            {notifyModalOpen && (
                <div
                    className="modal show d-block"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.72)", zIndex: 1060 }}
                    onClick={() => setNotifyModalOpen(false)}
                >
                    <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content rounded-4 border-0 shadow-lg" style={{ background: "var(--surface)", color: "var(--ink)" }}>
                            <form onSubmit={handleSendNotification}>
                                <div className="modal-header border-bottom">
                                    <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                                        <FaBell style={{ color: "var(--brand)" }} /> Notify Owner
                                    </h5>
                                    <button type="button" className="btn-close" onClick={() => setNotifyModalOpen(false)}></button>
                                </div>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Recipient Owner</label>
                                        <select
                                            className="form-select"
                                            value={notifyOwnerEmail || notifyOwnerId}
                                            onChange={(e) => {
                                                const match = owners.find(
                                                    (o) => o.Email === e.target.value || o._id === e.target.value
                                                );
                                                if (match) {
                                                    setNotifyOwnerId(match._id === "unassigned" ? "" : match._id);
                                                    setNotifyOwnerEmail(match.Email || "");
                                                }
                                            }}
                                            required={!notifyBookingId}
                                        >
                                            <option value="">Select owner...</option>
                                            {owners.map((o) => (
                                                <option key={o._id} value={o.Email || o._id}>
                                                    {o.Name} {o.Email ? `(${o.Email})` : ""}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Priority</label>
                                        <div className="d-flex gap-2">
                                            {[
                                                { key: "info", label: "Info" },
                                                { key: "reminder", label: "Reminder" },
                                                { key: "urgent", label: "Urgent" }
                                            ].map((opt) => (
                                                <button
                                                    key={opt.key}
                                                    type="button"
                                                    className={`theme-chip ${notifyType === opt.key ? "active" : ""}`}
                                                    onClick={() => setNotifyType(opt.key)}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Title</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="e.g. Action needed on pending booking"
                                            value={notifyTitle}
                                            onChange={(e) => setNotifyTitle(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="mb-2">
                                        <label className="form-label small fw-semibold">Message</label>
                                        <textarea
                                            className="form-control"
                                            rows={4}
                                            placeholder="Write a clear message for the owner..."
                                            value={notifyMessage}
                                            onChange={(e) => setNotifyMessage(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer border-top">
                                    <button type="button" className="btn btn-outline-secondary" onClick={() => setNotifyModalOpen(false)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary d-inline-flex align-items-center gap-2" disabled={sendingNotif}>
                                        <FaPaperPlane /> {sendingNotif ? "Sending..." : "Send Notification"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
};

const AdminSectionHead = ({ title, count, icon }) => (
    <div className="admin-section-header mb-3">
        <div className="d-flex align-items-center gap-3">
            <span className="section-head-icon">{icon}</span>
            <div>
                <h3 className="section-title mb-0">{title}</h3>
                <span className="section-subtitle">{count} entries</span>
            </div>
        </div>
    </div>
);

const EmptyTableRow = ({ colSpan, text }) => (
    <tr>
        <td colSpan={colSpan} className="text-center py-4 text-muted">
            <div className="empty-table-state">
                <FaFilter className="mb-2 text-secondary" style={{ fontSize: "1.5rem" }} />
                <p className="mb-0">{text}</p>
            </div>
        </td>
    </tr>
);

const PaginationControls = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    if (totalPages <= 1) return null;

    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

    return (
        <div className="admin-pagination-wrapper">
            <span className="pagination-info">
                Showing <strong>{startItem}</strong> - <strong>{endItem}</strong> of <strong>{totalItems}</strong> entries
            </span>
            <div className="pagination-buttons">
                <button
                    className="btn-pagination-nav"
                    disabled={currentPage === 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    title="Previous Page"
                >
                    <FaChevronLeft />
                </button>
                {pages.map((num) => (
                    <button
                        key={num}
                        className={`btn-pagination-page ${currentPage === num ? "active" : ""}`}
                        onClick={() => onPageChange(num)}
                    >
                        {num}
                    </button>
                ))}
                <button
                    className="btn-pagination-nav"
                    disabled={currentPage === totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                    title="Next Page"
                >
                    <FaChevronRight />
                </button>
            </div>
        </div>
    );
};
