import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { Rating } from "react-simple-star-rating"
import AOS from "aos"
import { FaSearch, FaWifi, FaGamepad, FaUsers, FaTimes } from "react-icons/fa"
import { MapView } from "./mapview"
import { getApiUrl } from "./apiConfig"

const useTypewriter = (words, speed = 120, delay = 1500) => {
    const [index, setIndex] = useState(0);
    const [subIndex, setSubIndex] = useState(0);
    const [reverse, setReverse] = useState(false);

    useEffect(() => {
        if (subIndex === words[index].length + 1 && !reverse) {
            const timeout = setTimeout(() => setReverse(true), delay);
            return () => clearTimeout(timeout);
        }

        if (subIndex === 0 && reverse) {
            setReverse(false);
            setIndex((prev) => (prev + 1) % words.length);
            return;
        }

        const timeout = setTimeout(() => {
            setSubIndex((prev) => prev + (reverse ? -1 : 1));
        }, speed + (reverse ? -60 : 0));

        return () => clearTimeout(timeout);
    }, [subIndex, index, reverse, words, speed, delay]);

    return words[index].substring(0, subIndex);
};

export const Main = () => {
    const typedText = useTypewriter(["Work", "Meetings", "Breaks", "Focus"], 120, 1500);
    const [data, setd] = useState([])
    const [allPlaces, setAllPlaces] = useState([])
    const [d3, setd3] = useState([])
    const [d4, setd4] = useState([])
    const [loadingPlaces, setLoadingPlaces] = useState(true)
    const [loadingCategories, setLoadingCategories] = useState(true)
    const [heroSearch, setHeroSearch] = useState("")
    const [selectedCategory, setSelectedCategory] = useState("")
    const [activeAmenities, setActiveAmenities] = useState([])
    const carouselRef = useRef(null)

    useEffect(() => {
        show()
        showAll()
        show3()
        show4()
    }, [])

    useEffect(() => {
        if (window.bootstrap && carouselRef.current) {
            const carousel = window.bootstrap.Carousel.getOrCreateInstance(carouselRef.current, {
                interval: 3000,
                ride: "carousel"
            })

            carousel.cycle()
        }
    }, [])

    useEffect(() => {
        AOS.refresh()
    }, [data, d3, d4])


    const show = async () => {
        setLoadingPlaces(true)
        try {
            const result = await fetch(getApiUrl("/api/showplace"), {
                method: "get"
            })
            if (result) {
                const res = await result.json()
                if (res.statuscode === 1) {
                    setd(res.data || [])
                }
            }
        } catch (e) {
            console.error(e)
        } finally {
            setLoadingPlaces(false)
        }
    }

    const showAll = async () => {
        try {
            const result = await fetch(getApiUrl("/api/allplaces"), {
                method: "get"
            })
            if (result) {
                const res = await result.json()
                if (res.statuscode === 1) {
                    setAllPlaces(res.data || [])
                }
            }
        } catch (e) {
            console.error(e)
        }
    }

    const toggleAmenityFilter = (key) => {
        setActiveAmenities((prev) =>
            prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
        )
    }

    const handleHeroSearchSubmit = (e) => {
        e.preventDefault()
        const el = document.getElementById("popular-cafes")
        if (el) el.scrollIntoView({ behavior: "smooth" })
    }

    const isFilteringPlaces =
        Boolean(heroSearch.trim()) ||
        Boolean(selectedCategory) ||
        activeAmenities.length > 0

    const displayedPlaces = useMemo(() => {
        const source = isFilteringPlaces ? (allPlaces.length > 0 ? allPlaces : data) : data
        const q = heroSearch.trim().toLowerCase()
        return source.filter((a) => {
            if (selectedCategory && String(a.Type) !== String(selectedCategory)) {
                return false
            }
            if (q) {
                const matchesText =
                    (a.Placename || "").toLowerCase().includes(q) ||
                    (a.City || "").toLowerCase().includes(q) ||
                    (a.Address || "").toLowerCase().includes(q)
                if (!matchesText) return false
            }
            if (activeAmenities.length > 0) {
                return activeAmenities.every((key) => a[key] === true || a[key] === "true")
            }
            return true
        })
    }, [allPlaces, data, heroSearch, selectedCategory, activeAmenities, isFilteringPlaces])

    const show3 = async () => {
        try {
            const result = await fetch(getApiUrl("/api/gamingandcafe"), {
                method: "get"
            })
            if (result) {
                const res = await result.json()
                if (res.statuscode === 1) {
                    setd3(res.data || [])
                }
            }
        } catch (e) {
            console.error(e)
        }
    }

    const show4 = async () => {
        setLoadingCategories(true)
        try {
            const result = await fetch(getApiUrl("/api/getcat"), {
                method: "get"
            })
            if (result) {
                const res = await result.json()
                if (res.statuscode === 1) {
                    setd4(res.data || [])
                }
            }
        } catch (e) {
            console.error(e)
        } finally {
            setLoadingCategories(false)
        }
    }
    const renderPlaceCard = (a, index) => (
        <div className="col-12 col-sm-6 col-lg-4" key={a._id} data-aos="fade-up" data-aos-delay={(index % 3) * 90}>
            <article className="place-card h-100">
                <img src={a.Image[0]} className="place-card-img" alt={a.Placename} />
                <div className="place-card-body">
                    <div className="mb-2">
                        <Rating
                            initialValue={parseFloat(a.Rating)}
                            allowFraction
                            readonly
                            size={20}
                        />
                    </div>
                    <h3 className="place-card-title">{a.Placename}</h3>
                    <p className="text-muted mb-2">{a.City}</p>
                    <p className="title">{a.Address}</p>
                    <div className="d-flex flex-row gap-2 mt-3">
                        <a
                            href={`https://www.google.com/maps?q=${a.Location.lat},${a.Location.lng}`}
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

    const experienceHighlights = [
        {
            title: "Cafe Workspaces",
            text: "Settle into comfortable cafes with WiFi, ratings, locations, and table booking details in one place.",
            value: loadingPlaces ? "—" : (allPlaces.length || data.length),
            label: "Places listed"
        },
        {
            title: "Gaming Cafes",
            text: "Find cafes that support focused work and a quick gaming break when the day needs more energy.",
            value: loadingPlaces ? "—" : d3.length,
            label: "Gaming picks"
        },
        {
            title: "Easy Discovery",
            text: "Browse by category, compare addresses, and open directions before you choose where to go.",
            value: loadingCategories ? "—" : d4.length,
            label: "Categories"
        }
    ]

    const steps = [
        {
            title: "Choose your vibe",
            text: "Start with categories that match the plan, from cafes to meeting-friendly rooms."
        },
        {
            title: "Check the details",
            text: "Review photos, ratings, address, WiFi, gaming, and meeting options before visiting."
        },
        {
            title: "Book or navigate",
            text: "Reserve a table, book a room, or open the exact map location in a tap."
        }
    ]

    return (<>
        <section className="hero-section" data-aos="fade-in">
            <div className="hero-bg-glow-1"></div>
            <div className="hero-bg-glow-2"></div>
            
            <div className="container position-relative z-2">
                <div className="row g-5 align-items-center">
                    <div className="col-lg-6" data-aos="fade-right">
                        <span className="badge bg-primary-soft text-primary px-3 py-2 rounded-pill mb-3 fw-bold">
                            ✨ Work from anywhere, seamlessly
                        </span>
                        <h1 className="hero-title mb-3">
                            Find a better place for <br />
                            <span className="text-gradient">{typedText}</span>
                            <span className="typewriter-cursor">|</span>
                        </h1>
                        <p className="hero-subtitle mb-4">
                            WorkWave helps you discover premium cafes, high-speed coworking desks, and meeting rooms that fit your lifestyle. Calm seating, verified WiFi, and table bookings are just a tap away.
                        </p>
                        <form onSubmit={handleHeroSearchSubmit} className="mb-3">
                            <div className="hero-search-shell">
                                <FaSearch className="hero-search-icon" aria-hidden="true" />
                                <input
                                    type="text"
                                    className="form-control hero-search-input"
                                    placeholder="Search cafe, city, or area..."
                                    value={heroSearch}
                                    onChange={(e) => setHeroSearch(e.target.value)}
                                    aria-label="Search cafes by name, city, or area"
                                />
                                <span className="hero-search-divider" aria-hidden="true"></span>
                                <select
                                    className="form-select hero-search-select"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    aria-label="Filter by category"
                                >
                                    <option value="">All Categories</option>
                                    {d4.map((cat) => (
                                        <option key={cat._id} value={cat._id}>
                                            {cat.Type}
                                        </option>
                                    ))}
                                </select>
                                <button className="btn btn-primary hero-search-btn" type="submit">
                                    Search
                                </button>
                            </div>
                        </form>
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                            {[
                                { key: "WiFi", label: "WiFi", icon: <FaWifi /> },
                                { key: "Gaming", label: "Gaming", icon: <FaGamepad /> },
                                { key: "Meeting", label: "Meeting Rooms", icon: <FaUsers /> }
                            ].map((item) => {
                                const active = activeAmenities.includes(item.key)
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => toggleAmenityFilter(item.key)}
                                        className={`theme-chip ${active ? "active" : ""}`}
                                    >
                                        {item.icon} {item.label}
                                    </button>
                                )
                            })}
                            {isFilteringPlaces && (
                                <button
                                    type="button"
                                    className="theme-chip theme-chip-clear"
                                    onClick={() => {
                                        setHeroSearch("")
                                        setSelectedCategory("")
                                        setActiveAmenities([])
                                    }}
                                >
                                    <FaTimes /> Clear
                                </button>
                            )}
                        </div>
                        <div className="d-flex flex-column flex-sm-row gap-3">
                            <a href="#popular-cafes" className="btn btn-primary px-4 py-3 shadow">
                                Explore Cafes
                            </a>
                            <a href="#categories" className="btn btn-outline-primary px-4 py-3">
                                Browse Categories
                            </a>
                        </div>
                    </div>
                    
                    <div className="col-lg-6" data-aos="fade-left">
                        <div className="hero-dashboard-preview">
                            <div className="preview-header">
                                <div className="preview-dots">
                                    <span></span><span></span><span></span>
                                </div>
                                <div className="preview-search-bar">workwave.com/explore</div>
                            </div>
                            <div className="preview-body position-relative">
                                <div ref={carouselRef} id="heroPreviewCarousel" className="carousel slide" data-bs-ride="carousel">
                                    <div className="carousel-inner">
                                        <div className="carousel-item active">
                                            <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80" className="d-block w-100" alt="Workspace 1" />
                                            <div className="glass-card position-absolute bottom-0 start-0 m-3 p-3 text-start d-none d-md-block">
                                                <div className="d-flex align-items-center gap-2 mb-1">
                                                    <span className="dot dot-success"></span>
                                                    <strong className="text-white">Active Coworking</strong>
                                                </div>
                                                <small className="text-white-50">Ergonomic desks & dual monitors</small>
                                            </div>
                                        </div>
                                        <div className="carousel-item">
                                            <img src="https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80" className="d-block w-100" alt="Workspace 2" />
                                            <div className="glass-card position-absolute bottom-0 start-0 m-3 p-3 text-start d-none d-md-block">
                                                <div className="d-flex align-items-center gap-2 mb-1">
                                                    <span className="dot dot-success"></span>
                                                    <strong className="text-white">Private Study Pods</strong>
                                                </div>
                                                <small className="text-white-50">Sound-isolated for focus blocks</small>
                                            </div>
                                        </div>
                                        <div className="carousel-item">
                                            <img src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80" className="d-block w-100" alt="Workspace 3" />
                                            <div className="glass-card position-absolute bottom-0 start-0 m-3 p-3 text-start d-none d-md-block">
                                                <div className="d-flex align-items-center gap-2 mb-1">
                                                    <span className="dot dot-success"></span>
                                                    <strong className="text-white">Workspace Cafes</strong>
                                                </div>
                                                <small className="text-white-50">Aesthetic rooms with cozy lighting</small>
                                            </div>
                                        </div>
                                    </div>
                                    <button className="carousel-control-prev" type="button" data-bs-target="#heroPreviewCarousel" data-bs-slide="prev">
                                        <span className="carousel-control-prev-icon" aria-hidden="true"></span>
                                        <span className="visually-hidden">Previous</span>
                                    </button>
                                    <button className="carousel-control-next" type="button" data-bs-target="#heroPreviewCarousel" data-bs-slide="next">
                                        <span className="carousel-control-next-icon" aria-hidden="true"></span>
                                        <span className="visually-hidden">Next</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section className="content-section py-5">
            <div className="container">
                <div className="row g-4 justify-content-center">
                    {experienceHighlights.map((item, index) => (
                        <div className="col-lg-4 col-md-6" key={item.title} data-aos="fade-up" data-aos-delay={index * 90}>
                            <article className="highlight-card h-100">
                                <div className="highlight-value">{item.value}</div>
                                <p className="highlight-label">{item.label}</p>
                                <h3>{item.title}</h3>
                                <p>{item.text}</p>
                            </article>
                        </div>
                    ))}
                </div>
            </div>
        </section>

        <section className="content-section section-muted" id="categories">
            <div className="container">
                <div className="section-heading" data-aos="fade-up">
                    <p className="section-kicker">Browse categories</p>
                    <h1>Find by Choice</h1>
                </div>
                <div className="row g-4">
                    {loadingCategories ? (
                        Array.from({ length: 3 }).map((_, idx) => (
                            <div className="col-sm-6 col-6 col-lg-4" key={`cat-skel-${idx}`}>
                                <div className="skeleton-card h-100">
                                    <div className="skeleton-box mb-3" style={{ height: "160px" }}></div>
                                    <div className="skeleton-box mx-auto" style={{ height: "20px", width: "60%" }}></div>
                                </div>
                            </div>
                        ))
                    ) : d4.length > 0 ? (
                        d4.map((a, index) =>
                            <div className=" col-sm-6 col-6 col-lg-4" key={a._id} data-aos="zoom-in-up" data-aos-delay={(index % 3) * 90}>
                                <Link className="category-card" to={`/category?id=${a._id}`}>
                                    <img src={a.Img} alt={a.Type} />
                                    <h3>{a.Type}</h3>
                                </Link>
                            </div>
                        )
                    ) : (
                        <div className="col-12">
                            <div className="text-center text-muted py-4">
                                Categories will appear here once they are added.
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </section>

        <section className="content-section" id="popular-cafes">
            <div className="container">
                <div className="section-heading d-flex flex-wrap justify-content-between align-items-end gap-2" data-aos="fade-up">
                    <div className="text-start">
                        <p className="section-kicker">{isFilteringPlaces ? "Filtered results" : "Popular places"}</p>
                        <h1 className="mb-0">{isFilteringPlaces ? `Matching Places (${displayedPlaces.length})` : "Newly Added Places"}</h1>
                    </div>
                    {isFilteringPlaces && (
                        <button
                            type="button"
                            className="theme-chip theme-chip-clear"
                            onClick={() => {
                                setHeroSearch("")
                                setSelectedCategory("")
                                setActiveAmenities([])
                            }}
                        >
                            <FaTimes /> Clear Filters
                        </button>
                    )}
                </div>
                <div className="row g-4">
                    {loadingPlaces ? (
                        Array.from({ length: 6 }).map((_, idx) => (
                            <div className="col-12 col-sm-6 col-lg-4" key={`place-skel-${idx}`}>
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
                        ))
                    ) : displayedPlaces.length > 0 ? (
                        displayedPlaces.map(renderPlaceCard)
                    ) : (
                        <div className="col-12">
                            <div className="text-center text-muted py-4">
                                {isFilteringPlaces
                                    ? "No places match your search or selected amenities."
                                    : "No places listed yet. Check back soon!"}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>

        {/* INTERACTIVE MAP & CAFES NEAR ME (Feature #1) */}
        <MapView />

        <section className="content-section section-muted process-section">
            <div className="container">
                <div className="section-heading" data-aos="fade-up">
                    <p className="section-kicker">How it works</p>
                    <h1>Plan your visit in minutes</h1>
                </div>
                <div className="row g-4">
                    {steps.map((item, index) => (
                        <div className="col-md-4 col-6" key={item.title} data-aos="fade-up" data-aos-delay={index * 90}>
                            <article className="step-card h-100">
                                <span>{String(index + 1).padStart(2, "0")}</span>
                                <h3>{item.title}</h3>
                                <p>{item.text}</p>
                            </article>
                        </div>
                    ))}
                </div>
            </div>
        </section>

        <section className="content-section booking-cta-section">
            <div className="container">
                <div className="booking-cta" data-aos="fade-up">
                    <div className="mb-4 content2">
                        <p className="section-kicker">Ready when you are</p>
                        <h1>Book the right space for your next plan.</h1>
                        <p>
                            Choose a cozy table for coffee and work, or reserve a room when your group needs privacy and focus.
                        </p>
                    </div>
                    <div className="d-flex flex-column flex-sm-row gap-2">
                        <Link to="/reserve" className="btn btn-primary px-4">
                            Book A Table
                        </Link>
                        <Link to="/bookroom" className="btn btn-outline-primary px-4">
                            Book Room
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    </>)
}
