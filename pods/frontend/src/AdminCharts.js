import { useEffect, useMemo, useState } from "react";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from "chart.js";
import { Bar, Doughnut, Line, Pie } from "react-chartjs-2";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const classifyStatus = (raw) => {
    const s = String(raw || "Pending").toLowerCase();
    if (s === "confirmed") return "confirmed";
    if (s === "declined" || s === "cancelled" || s === "rejected") return "declined";
    return "pending";
};

const extractDateKey = (value) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
        const match = String(value).match(/\d{4}-\d{2}-\d{2}/);
        return match ? match[0] : null;
    }
    return d.toISOString().slice(0, 7); // YYYY-MM for clean trend buckets
};

const useDarkMode = () => {
    const [dark, setDark] = useState(() =>
        typeof document !== "undefined" && document.body.classList.contains("dark-mode")
    );

    useEffect(() => {
        if (typeof document === "undefined") return;
        const sync = () => setDark(document.body.classList.contains("dark-mode"));
        const observer = new MutationObserver(sync);
        observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
        return () => observer.disconnect();
    }, []);

    return dark;
};

export const AdminCharts = ({
    owners = [],
    users = [],
    places = [],
    reservations = [],
    hotelBookings = [],
    reviews = []
}) => {
    const isDark = useDarkMode();

    const palette = useMemo(
        () => ({
            brand: isDark ? "#818cf8" : "#4f46e5",
            brandSoft: isDark ? "rgba(129, 140, 248, 0.22)" : "rgba(79, 70, 229, 0.16)",
            cyan: isDark ? "#22d3ee" : "#06b6d4",
            cyanSoft: isDark ? "rgba(34, 211, 238, 0.2)" : "rgba(6, 182, 212, 0.16)",
            emerald: "#10b981",
            amber: "#f59e0b",
            rose: "#ef4444",
            text: isDark ? "#e2e8f0" : "#334155",
            muted: isDark ? "#94a3b8" : "#64748b",
            grid: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)",
            surface: isDark ? "#0f172a" : "#ffffff"
        }),
        [isDark]
    );

    const baseScaleOptions = useMemo(
        () => ({
            ticks: { color: palette.muted, font: { size: 11 } },
            grid: { color: palette.grid }
        }),
        [palette]
    );

    // 1. Line Chart — Bookings Trend Over Time (table vs hotel bookings)
    const bookingsTrendData = useMemo(() => {
        const buckets = new Map();
        const touch = (key) => {
            if (!buckets.has(key)) buckets.set(key, { table: 0, hotel: 0 });
            return buckets.get(key);
        };

        reservations.forEach((r) => {
            const key = extractDateKey(r.CreatedAt || r.Date);
            if (key) touch(key).table += 1;
        });
        hotelBookings.forEach((h) => {
            const key = extractDateKey(h.CreatedAt || h.CheckIn);
            if (key) touch(key).hotel += 1;
        });

        const sortedKeys = Array.from(buckets.keys()).sort();
        const labels = sortedKeys.length > 0 ? sortedKeys : ["No Data"];

        return {
            labels,
            datasets: [
                {
                    label: "Table Reservations",
                    data: sortedKeys.length > 0 ? sortedKeys.map((k) => buckets.get(k).table) : [0],
                    borderColor: palette.brand,
                    backgroundColor: palette.brandSoft,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: "Room Bookings",
                    data: sortedKeys.length > 0 ? sortedKeys.map((k) => buckets.get(k).hotel) : [0],
                    borderColor: palette.cyan,
                    backgroundColor: palette.cyanSoft,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        };
    }, [reservations, hotelBookings, palette]);

    // 2. Doughnut Chart — Booking Status Breakdown (part-to-whole)
    const statusData = useMemo(() => {
        const counts = { confirmed: 0, pending: 0, declined: 0 };
        [...reservations, ...hotelBookings].forEach((b) => {
            counts[classifyStatus(b.Status)] += 1;
        });
        return {
            labels: ["Confirmed", "Pending", "Declined / Cancelled"],
            datasets: [
                {
                    data: [counts.confirmed, counts.pending, counts.declined],
                    backgroundColor: [palette.emerald, palette.amber, palette.rose],
                    borderColor: palette.surface,
                    borderWidth: 3,
                    hoverOffset: 6
                }
            ]
        };
    }, [reservations, hotelBookings, palette]);

    const totalBookingsCount = reservations.length + hotelBookings.length;

    // 3. Grouped Bar Chart — Owner Performance Comparison
    const ownerComparisonData = useMemo(() => {
        const topOwners = owners.slice(0, 6);
        const labels = topOwners.map((o) => {
            const label = o.Name || o.Email || "Owner";
            return label.length > 16 ? `${label.slice(0, 15)}…` : label;
        });
        return {
            labels: labels.length > 0 ? labels : ["No Owners"],
            datasets: [
                {
                    label: "Places",
                    data: topOwners.length > 0 ? topOwners.map((o) => o.placesCount) : [0],
                    backgroundColor: palette.brand,
                    borderRadius: 6
                },
                {
                    label: "Table Bookings",
                    data: topOwners.length > 0 ? topOwners.map((o) => o.tableBookings.total) : [0],
                    backgroundColor: palette.cyan,
                    borderRadius: 6
                },
                {
                    label: "Room Bookings",
                    data: topOwners.length > 0 ? topOwners.map((o) => o.hotelBookings.total) : [0],
                    backgroundColor: palette.amber,
                    borderRadius: 6
                }
            ]
        };
    }, [owners, palette]);

    // 4. Horizontal Bar Chart — Places by City
    const cityDistributionData = useMemo(() => {
        const cityMap = new Map();
        places.forEach((p) => {
            const city = (p.City && String(p.City).trim()) || "Unspecified";
            cityMap.set(city, (cityMap.get(city) || 0) + 1);
        });
        const sorted = Array.from(cityMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8);

        return {
            labels: sorted.length > 0 ? sorted.map(([c]) => c) : ["No Places"],
            datasets: [
                {
                    label: "Listed Places",
                    data: sorted.length > 0 ? sorted.map(([, n]) => n) : [0],
                    backgroundColor: palette.cyan,
                    borderRadius: 6,
                    barThickness: 18
                }
            ]
        };
    }, [places, palette]);

    // 5. Pie Chart — User Role Distribution
    const roleData = useMemo(() => {
        const counts = { User: 0, Owner: 0, Admin: 0 };
        users.forEach((u) => {
            if (u.UserType === "Admin") counts.Admin += 1;
            else if (u.UserType === "Owner") counts.Owner += 1;
            else counts.User += 1;
        });
        return {
            labels: ["Customers", "Owners", "Admins"],
            datasets: [
                {
                    data: [counts.User, counts.Owner, counts.Admin],
                    backgroundColor: [palette.brand, palette.cyan, palette.emerald],
                    borderColor: palette.surface,
                    borderWidth: 3,
                    hoverOffset: 6
                }
            ]
        };
    }, [users, palette]);

    // 6. Bar Histogram — Customer Review Ratings (1★ to 5★)
    const ratingsData = useMemo(() => {
        const bins = [0, 0, 0, 0, 0];
        reviews.forEach((r) => {
            const rounded = Math.min(5, Math.max(1, Math.round(Number(r.Rating) || 5)));
            bins[rounded - 1] += 1;
        });
        return {
            labels: ["1 ★", "2 ★", "3 ★", "4 ★", "5 ★"],
            datasets: [
                {
                    label: "Reviews",
                    data: bins,
                    backgroundColor: [palette.rose, "#f97316", palette.amber, palette.cyan, palette.emerald],
                    borderRadius: 6
                }
            ]
        };
    }, [reviews, palette]);

    const commonPlugins = useMemo(
        () => ({
            legend: {
                position: "bottom",
                labels: { color: palette.text, usePointStyle: true, padding: 14, font: { size: 12 } }
            },
            tooltip: {
                backgroundColor: isDark ? "#1e293b" : "#0f172a",
                titleColor: "#f8fafc",
                bodyColor: "#e2e8f0",
                padding: 10,
                cornerRadius: 8
            }
        }),
        [palette, isDark]
    );

    return (
        <div className="row g-4 mb-4">
            {/* Row 1: Trend Line (8 cols) + Status Doughnut (4 cols) */}
            <div className="col-lg-8">
                <div className="admin-chart-card h-100">
                    <div className="admin-chart-head">
                        <div>
                            <h3 className="h6 fw-bold mb-0">Bookings Trend Over Time</h3>
                            <small className="text-muted">Monthly table reservations vs room bookings (Area Line)</small>
                        </div>
                    </div>
                    <div className="admin-chart-body">
                        <Line
                            data={bookingsTrendData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                interaction: { mode: "index", intersect: false },
                                plugins: commonPlugins,
                                scales: {
                                    x: baseScaleOptions,
                                    y: { ...baseScaleOptions, beginAtZero: true, ticks: { ...baseScaleOptions.ticks, precision: 0 } }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="col-lg-4">
                <div className="admin-chart-card h-100">
                    <div className="admin-chart-head">
                        <div>
                            <h3 className="h6 fw-bold mb-0">Booking Status Split</h3>
                            <small className="text-muted">{totalBookingsCount} total bookings (Doughnut)</small>
                        </div>
                    </div>
                    <div className="admin-chart-body">
                        <Doughnut
                            data={statusData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                cutout: "64%",
                                plugins: commonPlugins
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Row 2: Owner Performance Grouped Bar (7 cols) + Places by City Horizontal Bar (5 cols) */}
            <div className="col-lg-7">
                <div className="admin-chart-card h-100">
                    <div className="admin-chart-head">
                        <div>
                            <h3 className="h6 fw-bold mb-0">Owner Performance Comparison</h3>
                            <small className="text-muted">Top partners by places, table &amp; room bookings (Grouped Bar)</small>
                        </div>
                    </div>
                    <div className="admin-chart-body">
                        <Bar
                            data={ownerComparisonData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: commonPlugins,
                                scales: {
                                    x: { ...baseScaleOptions, grid: { display: false } },
                                    y: { ...baseScaleOptions, beginAtZero: true, ticks: { ...baseScaleOptions.ticks, precision: 0 } }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="col-lg-5">
                <div className="admin-chart-card h-100">
                    <div className="admin-chart-head">
                        <div>
                            <h3 className="h6 fw-bold mb-0">Places by City</h3>
                            <small className="text-muted">Geographic supply distribution (Horizontal Bar)</small>
                        </div>
                    </div>
                    <div className="admin-chart-body">
                        <Bar
                            data={cityDistributionData}
                            options={{
                                indexAxis: "y",
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { ...commonPlugins, legend: { display: false } },
                                scales: {
                                    x: { ...baseScaleOptions, beginAtZero: true, ticks: { ...baseScaleOptions.ticks, precision: 0 } },
                                    y: { ...baseScaleOptions, grid: { display: false } }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Row 3: User Roles Pie (5 cols) + Review Ratings Histogram (7 cols) */}
            <div className="col-lg-5">
                <div className="admin-chart-card h-100">
                    <div className="admin-chart-head">
                        <div>
                            <h3 className="h6 fw-bold mb-0">User Role Breakdown</h3>
                            <small className="text-muted">Customers vs Owners vs Admins (Pie)</small>
                        </div>
                    </div>
                    <div className="admin-chart-body">
                        <Pie
                            data={roleData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: commonPlugins
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="col-lg-7">
                <div className="admin-chart-card h-100">
                    <div className="admin-chart-head">
                        <div>
                            <h3 className="h6 fw-bold mb-0">Rating Distribution</h3>
                            <small className="text-muted">Review sentiment from 1★ to 5★ (Histogram Bar)</small>
                        </div>
                    </div>
                    <div className="admin-chart-body">
                        <Bar
                            data={ratingsData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { ...commonPlugins, legend: { display: false } },
                                scales: {
                                    x: { ...baseScaleOptions, grid: { display: false } },
                                    y: { ...baseScaleOptions, beginAtZero: true, ticks: { ...baseScaleOptions.ticks, precision: 0 } }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
