import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Rating } from "react-simple-star-rating";
import { FaWifi, FaGamepad, FaUsers, FaTimes } from "react-icons/fa";
import { getApiUrl } from "./apiConfig";

export const Related = () => {
    const [d, setd] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterbycity, setfilterbycity] = useState("");
    const [filterbyrating, setfiltebyrating] = useState("");
    const [filterbyamenities, setFilterbyamenities] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [prr] = useSearchParams();
    const pr = prr.get("id");

    useEffect(() => {
        const show = async () => {
            setLoading(true);
            try {
                const result = await fetch(getApiUrl(`/api/related/${pr}`), {
                    method: "get"
                });
                if (result) {
                    const res = await result.json();
                    if (res.statuscode === 1) {
                        setd(res.data || []);
                    } else {
                        setd([]);
                    }
                }
            } catch (e) {
                console.error(e);
                setd([]);
            } finally {
                setLoading(false);
            }
        };

        if (pr) {
            show();
        } else {
            setLoading(false);
        }
    }, [pr]);

    const availableCities = useMemo(() => {
        const set = new Set();
        d.forEach((place) => {
            if (place.City && String(place.City).trim()) {
                set.add(String(place.City).trim());
            }
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [d]);

    const toggleAmenity = (key) => {
        setFilterbyamenities((prev) =>
            prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
        );
    };

    const clearFilters = () => {
        setfilterbycity("");
        setfiltebyrating("");
        setFilterbyamenities([]);
        setSearchQuery("");
    };

    const filter = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return d
            .filter((a) => {
                if (!q) return true;
                return (
                    (a.Placename || "").toLowerCase().includes(q) ||
                    (a.City || "").toLowerCase().includes(q) ||
                    (a.Address || "").toLowerCase().includes(q)
                );
            })
            .filter((a) => {
                if (!filterbycity) return true;
                return a.City && a.City.toLowerCase() === filterbycity.toLowerCase();
            })
            .filter((a) => {
                if (!filterbyrating) return true;
                return parseFloat(a.Rating || 0) >= Number(filterbyrating);
            })
            .filter((a) => {
                if (filterbyamenities.length === 0) return true;
                return filterbyamenities.every((amenity) => {
                    const lower = amenity.toLowerCase();
                    return (
                        a[amenity] === true ||
                        a[amenity] === "true" ||
                        a[lower] === true ||
                        a[lower] === "true"
                    );
                });
            })
            .sort((a, b) => parseFloat(b.Rating || 0) - parseFloat(a.Rating || 0));
    }, [d, searchQuery, filterbycity, filterbyrating, filterbyamenities]);

    const activeFilterCount =
        (filterbycity ? 1 : 0) +
        (filterbyrating ? 1 : 0) +
        filterbyamenities.length +
        (searchQuery.trim() ? 1 : 0);

    const amenityOptions = [
        { key: "WiFi", label: "WiFi", icon: <FaWifi /> },
        { key: "Gaming", label: "Gaming", icon: <FaGamepad /> },
        { key: "Meeting", label: "Meeting", icon: <FaUsers /> }
    ];

    const filterControls = (
        <div className="row g-3 align-items-end">
            <div className="col-md-3 col-sm-6">
                <label className="form-label small fw-semibold">Search</label>
                <input
                    type="text"
                    className="form-control"
                    placeholder="Name or address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <div className="col-md-3 col-sm-6">
                <label className="form-label small fw-semibold">City</label>
                <select className="form-select" value={filterbycity} onChange={(e) => setfilterbycity(e.target.value)}>
                    <option value="">All cities</option>
                    {availableCities.map((city) => (
                        <option key={city} value={city}>{city}</option>
                    ))}
                </select>
            </div>

            <div className="col-md-2 col-sm-6">
                <label className="form-label small fw-semibold">Rating</label>
                <select className="form-select" value={filterbyrating} onChange={(e) => setfiltebyrating(e.target.value)}>
                    <option value="">Any rating</option>
                    <option value="4.5">4.5+ stars</option>
                    <option value="4">4+ stars</option>
                    <option value="3">3+ stars</option>
                </select>
            </div>

            <div className="col-md-4 col-sm-12">
                <label className="form-label small fw-semibold d-block">Amenities</label>
                <div className="d-flex flex-wrap gap-2">
                    {amenityOptions.map((opt) => {
                        const active = filterbyamenities.includes(opt.key);
                        return (
                            <button
                                key={opt.key}
                                type="button"
                                className={`theme-chip ${active ? "active" : ""}`}
                                onClick={() => toggleAmenity(opt.key)}
                            >
                                {opt.icon} {opt.label}
                            </button>
                        );
                    })}
                    {activeFilterCount > 0 && (
                        <button
                            className="theme-chip theme-chip-clear"
                            type="button"
                            onClick={clearFilters}
                        >
                            <FaTimes /> Clear ({activeFilterCount})
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <section className="content-section">
            <div className="container">
                <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
                    <div className="section-heading mb-0 text-start">
                        <p className="section-kicker">Matching places</p>
                        <h1 className="mb-0">Find By Choice</h1>
                    </div>
                    {!loading && (
                        <span className="theme-chip-badge">
                            {filter.length} {filter.length === 1 ? "Place" : "Places"}
                        </span>
                    )}
                </div>

                <div className="related-mobile-filter mb-4 d-md-none">
                    <button
                        className="btn btn-primary w-100"
                        type="button"
                        data-bs-toggle="offcanvas"
                        data-bs-target="#relatedFilterCanvas"
                        aria-controls="relatedFilterCanvas"
                    >
                        Open Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
                    </button>
                </div>

                <div
                    className="offcanvas offcanvas-bottom related-filter-offcanvas d-md-none"
                    tabIndex="-1"
                    id="relatedFilterCanvas"
                    aria-labelledby="relatedFilterCanvasLabel"
                >
                    <div className="offcanvas-header">
                        <div>
                            <p className="section-kicker mb-1">Filters</p>
                            <h2 className="offcanvas-title" id="relatedFilterCanvasLabel">Refine Results</h2>
                        </div>
                        <button type="button" className="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
                    </div>
                    <div className="offcanvas-body">{filterControls}</div>
                </div>

                <div className="related-filter-panel mb-4 d-none d-md-block">
                    <div className="mb-3">
                        <p className="section-kicker mb-1">Filters</p>
                        <h2 className="h5 mb-0">Refine Results</h2>
                    </div>
                    {filterControls}
                </div>

                {loading ? (
                    <div className="row g-4">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div className="col-12 col-sm-6 col-lg-4" key={`rel-skel-${idx}`}>
                                <div className="skeleton-card h-100">
                                    <div className="skeleton-box mb-3" style={{ height: "190px" }}></div>
                                    <div className="skeleton-box mb-2" style={{ height: "16px", width: "45%" }}></div>
                                    <div className="skeleton-box mb-2" style={{ height: "22px", width: "75%" }}></div>
                                    <div className="skeleton-box mb-3" style={{ height: "14px", width: "90%" }}></div>
                                    <div className="d-flex gap-2">
                                        <div className="skeleton-box flex-fill" style={{ height: "32px" }}></div>
                                        <div className="skeleton-box flex-fill" style={{ height: "32px" }}></div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filter.length === 0 ? (
                    <div className="text-center py-5">
                        <h3 className="h4 text-muted mb-2">No matching places found</h3>
                        <p className="text-muted mb-3">Try adjusting your filters or explore all spaces on the map.</p>
                        <div className="d-flex justify-content-center gap-2">
                            {activeFilterCount > 0 && (
                                <button className="btn btn-primary" onClick={clearFilters}>Reset Filters</button>
                            )}
                            <Link to="/map" className="btn btn-outline-primary">Explore Map</Link>
                        </div>
                    </div>
                ) : (
                    <div className="row g-4">
                        {filter.map((a) => {
                            const placeImg =
                                Array.isArray(a.Image) && a.Image.length > 0
                                    ? a.Image[0]
                                    : typeof a.Image === "string" && a.Image
                                    ? a.Image
                                    : "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800";
                            const mapUrl =
                                a.Location && a.Location.lat && a.Location.lng
                                    ? `https://www.google.com/maps?q=${a.Location.lat},${a.Location.lng}`
                                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.Placename} ${a.City || ""}`)}`;

                            return (
                                <div className="col-12 col-sm-6 col-lg-4" key={a._id}>
                                    <article className="place-card h-100">
                                        <img src={placeImg} className="place-card-img" alt={a.Placename} />
                                        <div className="place-card-body">
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <Rating
                                                    initialValue={parseFloat(a.Rating) || 0}
                                                    allowFraction
                                                    readonly
                                                    size={20}
                                                />
                                                <div className="d-flex gap-1 text-primary small">
                                                    {a.WiFi && <FaWifi title="WiFi" />}
                                                    {a.Gaming && <FaGamepad title="Gaming" />}
                                                    {a.Meeting && <FaUsers title="Meeting Room" />}
                                                </div>
                                            </div>
                                            <h3 className="place-card-title">{a.Placename}</h3>
                                            <p className="text-muted mb-2">{a.City}</p>
                                            <p className="title">{a.Address}</p>
                                            <div className="d-flex flex-row gap-2 mt-3">
                                                <a
                                                    href={mapUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="btn btn-outline-primary btn-sm flex-fill"
                                                >
                                                    View on Map
                                                </a>
                                                <Link
                                                    to={`/view?id=${a._id}`}
                                                    className="btn btn-primary btn-sm flex-fill"
                                                >
                                                    See Location
                                                </Link>
                                            </div>
                                        </div>
                                    </article>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
};
