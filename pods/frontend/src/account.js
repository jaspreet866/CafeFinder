import { Link, useNavigate } from "react-router-dom"
import { useContext, useEffect, useState } from "react"
import { FaHeart, FaRegCommentDots, FaUserCircle, FaCalendarCheck } from "react-icons/fa"
import { Rating } from "react-simple-star-rating"
import { showConfirm, showError, showSuccess } from "./alerts"
import { authFetch } from "./apiConfig"
import { Context } from "./usecontext"
import { PasswordInput } from "./PasswordInput"

export const Account = () => {
    const navigate = useNavigate()
    const { id: userId, mail: userMail } = useContext(Context)
    const [wishlist, setWishlist] = useState([])
    const [reviews, setReviews] = useState([])
    const [reservations, setReservations] = useState([])
    const [hotelBookings, setHotelBookings] = useState([])
    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [changingPassword, setChangingPassword] = useState(false)

    const userEmail = userMail || "Guest user"
    const avatarLetter = userEmail.charAt(0).toUpperCase()
    const user = userId ? { id: userId, mail: userMail } : null

    const fetchUserReservations = async (uid) => {
        try {
            const result = await authFetch(`/api/userreservations/${uid}`)
            const res = await result.json()

            if (res.statuscode === 1) {
                setReservations(res.data || [])
            }
        } catch (e) {
            console.error(e)
        }
    }

    const fetchUserHotels = async (uid) => {
        try {
            const result = await authFetch(`/api/userhotels/${uid}`)
            const res = await result.json()

            if (res.statuscode === 1) {
                setHotelBookings(res.data || [])
            }
        } catch (e) {
            console.error(e)
        }
    }

    const handleChangePassword = async (e) => {
        e.preventDefault()
        if (newPassword.length < 6) {
            showError("Weak Password", "New password must be at least 6 characters.")
            return
        }
        if (newPassword !== confirmPassword) {
            showError("Password Mismatch", "New password and confirm password do not match.")
            return
        }

        setChangingPassword(true)
        try {
            const result = await authFetch("/api/change-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currentPassword, newPassword })
            })
            const res = await result.json()
            if (res.statuscode === 1) {
                showSuccess("Password Updated", res.message || "Your password has been changed.")
                setCurrentPassword("")
                setNewPassword("")
                setConfirmPassword("")
            } else {
                showError("Update Failed", res.message || "Could not change password.")
            }
        } catch (err) {
            showError("Network Error", "Unable to change password right now.")
        } finally {
            setChangingPassword(false)
        }
    }

    useEffect(() => {
        if (!userId) {
            return
        }

        const showWishlist = async () => {
            try {
                const result = await authFetch(`/api/favourite/${userId}`)
                const res = await result.json()

                if (res.statuscode === 1) {
                    setWishlist(res.data)
                }
            } catch (e) {
                console.error(e)
            }
        }

        const showReviews = async () => {
            try {
                const result = await authFetch(`/api/userreviews/${userId}`)
                const res = await result.json()

                if (res.statuscode === 1) {
                    setReviews(res.data)
                }
            } catch (e) {
                console.error(e)
            }
        }

        showWishlist()
        showReviews()
        fetchUserReservations(userId)
        fetchUserHotels(userId)
    }, [userId])

    const handleCancelReservation = async (resId) => {
        const confirmed = await showConfirm({
            title: "Cancel Reservation?",
            text: "Are you sure you want to cancel this table reservation?",
            confirmButtonText: "Yes, cancel",
            confirmButtonColor: "#e63946"
        })
        if (!confirmed.isConfirmed) return

        try {
            const result = await authFetch(`/api/cancelreservation/${resId}`, {
                method: "delete"
            })

            if (result.ok) {
                const res = await result.json()
                if (res.statuscode === 1) {
                    showSuccess("Reservation Cancelled", "Your table reservation has been cancelled.")
                    if (userId) {
                        fetchUserReservations(userId)
                    }
                } else {
                    showError("Error", "Could not cancel reservation. Please try again.")
                }
            }
        } catch (err) {
            showError("Network Error", "Could not cancel reservation.")
        }
    }

    const handleCancelHotel = async (bookingId) => {
        const confirmed = await showConfirm({
            title: "Cancel Room Booking?",
            text: "Are you sure you want to cancel this room booking request?",
            confirmButtonText: "Yes, cancel",
            confirmButtonColor: "#e63946"
        })
        if (!confirmed.isConfirmed) return

        try {
            const result = await authFetch(`/api/cancelhotel/${bookingId}`, {
                method: "delete"
            })
            if (result.ok) {
                const res = await result.json()
                if (res.statuscode === 1) {
                    showSuccess("Booking Cancelled", "Your room booking request has been cancelled.")
                    if (userId) {
                        fetchUserHotels(userId)
                    }
                } else {
                    showError("Error", "Could not cancel booking.")
                }
            }
        } catch (err) {
            showError("Network Error", "Could not cancel room booking.")
        }
    }


    const quickActions = [
        {
            title: "Book a Table",
            text: "Reserve a cafe table for your next work session.",
            link: "/reserve"
        },
        {
            title: "Book a Space",
            text: "Request a desk, meeting room, or private office.",
            link: "/cowork"
        },
        {
            title: "Add Place",
            text: "List a cafe, room, or coworking spot on WorkWave.",
            link: "/place"
        }
    ]

    const logout = () => {
        localStorage.removeItem("data")
        navigate("/login")
    }

    return (
        <>
            <section className="account-page">
                <div className="container">
                    <div className="account-hero animate-fade-up">
                        <div className="account-avatar">
                            {user ? avatarLetter : <FaUserCircle />}
                        </div>
                        <div>
                            <p className="section-kicker">My account</p>
                            <h1>{user ? "Welcome back" : "Guest Account"}</h1>
                            <p>{userEmail}</p>
                        </div>
                        <div className="account-actions">
                            {user ? (
                                <button className="btn btn-outline-primary" type="button" onClick={logout}>
                                    Logout
                                </button>
                            ) : (
                                <Link className="btn btn-primary" to="/login">
                                    Login
                                </Link>
                            )}
                        </div>
                    </div>

                    <div className="row g-4 mt-1">
                        <div className="col-md-4">
                            <div className="account-stat">
                                <span><FaCalendarCheck /></span>
                                <div>
                                    <h2>{reservations.length}</h2>
                                    <p>Active Reservations</p>
                                </div>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="account-stat">
                                <span><FaHeart /></span>
                                <div>
                                    <h2>{wishlist.length}</h2>
                                    <p>Wishlist places</p>
                                </div>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="account-stat">
                                <span><FaRegCommentDots /></span>
                                <div>
                                    <h2>{reviews.length}</h2>
                                    <p>Reviews written</p>
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-8">
                            <div className="account-panel h-100">
                                <div className="d-flex align-items-center justify-content-between gap-3 mb-4">
                                    <div>
                                        <p className="section-kicker">Next steps</p>
                                        <h2>Quick Actions</h2>
                                    </div>
                                </div>

                                <div className="account-action-list">
                                    {quickActions.map((item) => (
                                        <Link className="account-action-card" to={item.link} key={item.title}>
                                            <div>
                                                <h3>{item.title}</h3>
                                                <p>{item.text}</p>
                                            </div>
                                            <span>Open</span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-4">
                            <div className="account-panel h-100">
                                <p className="section-kicker">Profile</p>
                                <h2>Account Details</h2>
                                <div className="account-detail-row">
                                    <span>Email</span>
                                    <strong>{userEmail}</strong>
                                </div>
                                <div className="account-detail-row">
                                    <span>Status</span>
                                    <strong>{user ? "Logged in" : "Not logged in"}</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RESERVATIONS SECTION */}
                    <div className="row g-4 mt-1">
                        <div className="col-12">
                            <div className="account-panel">
                                <div className="account-section-head">
                                    <div>
                                        <p className="section-kicker">Bookings</p>
                                        <h2>My Table Reservations</h2>
                                    </div>
                                    <Link to="/reserve" className="btn btn-primary btn-sm">+ New Reservation</Link>
                                </div>

                                {reservations.length > 0 ? (
                                    <div className="table-responsive mt-3">
                                        <table className="table table-hover align-middle">
                                            <thead>
                                                <tr>
                                                    <th>Place</th>
                                                    <th>Date</th>
                                                    <th>Time Slot</th>
                                                    <th>Guests</th>
                                                    <th>Status</th>
                                                    <th className="text-end">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {reservations.map((res) => {
                                                    const status = res.Status || "Pending";
                                                    const isConfirmed = status === "Confirmed";
                                                    const isDeclined = status === "Declined" || status === "Cancelled";
                                                    const badgeClass = isConfirmed
                                                        ? "text-bg-success"
                                                        : isDeclined
                                                        ? "text-bg-danger"
                                                        : "text-bg-warning";

                                                    return (
                                                        <tr key={res._id}>
                                                            <td><strong>{res.Placename || "General Table"}</strong></td>
                                                            <td>{res.Date}</td>
                                                            <td>{res.TimeSlot || "12:00 PM - 02:00 PM"}</td>
                                                            <td>{res.Guests} Guests</td>
                                                            <td>
                                                                <span className={`badge ${badgeClass}`}>
                                                                    {status}
                                                                </span>
                                                                <div className="d-flex align-items-center gap-1 mt-1" style={{ fontSize: "0.72rem" }}>
                                                                    <span className="text-success fw-semibold">Requested</span>
                                                                    <span className="text-muted">→</span>
                                                                    <span className={
                                                                        isConfirmed
                                                                            ? "text-success fw-semibold"
                                                                            : isDeclined
                                                                            ? "text-danger fw-semibold"
                                                                            : "text-warning fw-semibold"
                                                                    }>
                                                                        {isConfirmed ? "Confirmed" : isDeclined ? status : "Awaiting Owner"}
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="text-end">
                                                                <button
                                                                    className="btn btn-outline-danger btn-sm"
                                                                    onClick={() => handleCancelReservation(res._id)}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="account-empty">
                                        <p>No table reservations yet.</p>
                                        <Link to="/reserve" className="btn btn-primary btn-sm">Reserve a Table</Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* HOTEL / ROOM BOOKINGS SECTION */}
                    <div className="row g-4 mt-1">
                        <div className="col-12">
                            <div className="account-panel">
                                <div className="account-section-head">
                                    <div>
                                        <p className="section-kicker">Stays</p>
                                        <h2>My Room Bookings</h2>
                                    </div>
                                    <Link to="/bookroom" className="btn btn-primary btn-sm">+ Book Room</Link>
                                </div>

                                {hotelBookings.length > 0 ? (
                                    <div className="table-responsive mt-3">
                                        <table className="table table-hover align-middle">
                                            <thead>
                                                <tr>
                                                    <th>Place</th>
                                                    <th>Room Type</th>
                                                    <th>Check In</th>
                                                    <th>Check Out</th>
                                                    <th>Status</th>
                                                    <th className="text-end">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {hotelBookings.map((booking) => {
                                                    const status = booking.Status || "Pending";
                                                    const isConfirmed = status === "Confirmed";
                                                    const isDeclined = status === "Declined" || status === "Cancelled";
                                                    const badgeClass = isConfirmed
                                                        ? "text-bg-success"
                                                        : isDeclined
                                                        ? "text-bg-danger"
                                                        : "text-bg-warning";

                                                    return (
                                                        <tr key={booking._id}>
                                                            <td><strong>{booking.Placename || "Hotel Room"}</strong></td>
                                                            <td>{booking.RoomType} ({booking.Rooms || 1})</td>
                                                            <td>{booking.CheckIn}</td>
                                                            <td>{booking.CheckOut}</td>
                                                            <td>
                                                                <span className={`badge ${badgeClass}`}>{status}</span>
                                                                <div className="d-flex align-items-center gap-1 mt-1" style={{ fontSize: "0.72rem" }}>
                                                                    <span className="text-success fw-semibold">Requested</span>
                                                                    <span className="text-muted">→</span>
                                                                    <span className={
                                                                        isConfirmed
                                                                            ? "text-success fw-semibold"
                                                                            : isDeclined
                                                                            ? "text-danger fw-semibold"
                                                                            : "text-warning fw-semibold"
                                                                    }>
                                                                        {isConfirmed ? "Confirmed" : isDeclined ? status : "Awaiting Owner"}
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="text-end">
                                                                <button
                                                                    className="btn btn-outline-danger btn-sm"
                                                                    onClick={() => handleCancelHotel(booking._id)}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="account-empty">
                                        <p>No room bookings yet.</p>
                                        <Link to="/bookroom" className="btn btn-primary btn-sm">Book a Room</Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="row g-4 mt-1">
                        <div className="col-lg-6">
                            <div className="account-panel h-100">
                                <div className="account-section-head">
                                    <div>
                                        <p className="section-kicker">Wishlist</p>
                                        <h2>Saved Places</h2>
                                    </div>
                                    <Link to="/wish">View all</Link>
                                </div>

                                {wishlist.length > 0 ? (
                                    <div className="account-mini-list">
                                        {wishlist.slice(0, 3).map((item) => {
                                            const placeId = item.PlaceID || item.PlaceId || item._id

                                            return (
                                                <Link className="account-mini-card" to={`/view?id=${placeId}`} key={item._id}>
                                                    <img src={item.Image} alt={item.Placename} />
                                                    <div>
                                                        <h3>{item.Placename}</h3>
                                                        <p>Saved for later</p>
                                                    </div>
                                                </Link>
                                            )
                                        })}
                                    </div>
                                ) : (
                                    <div className="account-empty">
                                        <p>No wishlist places yet.</p>
                                        <Link to="/" className="btn btn-primary btn-sm">Explore Places</Link>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="col-lg-6">
                            <div className="account-panel h-100">
                                <div className="account-section-head">
                                    <div>
                                        <p className="section-kicker">Reviews</p>
                                        <h2>Your Reviews</h2>
                                    </div>
                                </div>

                                {reviews.length > 0 ? (
                                    <div className="account-review-list">
                                        {reviews.slice(0, 3).map((item) => (
                                            <Link className="account-review-card" to={`/view?id=${item.ID}`} key={item._id}>
                                                <div className="d-flex align-items-center justify-content-between gap-3">
                                                    <Rating
                                                        initialValue={parseFloat(item.Rating)}
                                                        allowFraction
                                                        readonly
                                                        size={18}
                                                    />
                                                    <small>{item.Date?.split("T")[0]}</small>
                                                </div>
                                                <p>{item.Msg}</p>
                                            </Link>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="account-empty">
                                        <p>No reviews written yet.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="row g-4 mt-1">
                        <div className="col-12">
                            <div className="account-panel">
                                <div className="account-section-head">
                                    <div>
                                        <p className="section-kicker">Security</p>
                                        <h2>Change Password</h2>
                                    </div>
                                </div>
                                <form onSubmit={handleChangePassword} className="row g-3">
                                    <div className="col-md-4">
                                        <label className="form-label fw-semibold">Current Password</label>
                                        <PasswordInput
                                            placeholder="Enter current password"
                                            value={currentPassword}
                                            required
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label fw-semibold">New Password</label>
                                        <PasswordInput
                                            placeholder="At least 6 characters"
                                            value={newPassword}
                                            required
                                            showStrength
                                            onChange={(e) => setNewPassword(e.target.value)}
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label fw-semibold">Confirm New Password</label>
                                        <PasswordInput
                                            placeholder="Re-enter new password"
                                            value={confirmPassword}
                                            required
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                        />
                                    </div>
                                    <div className="col-12">
                                        <button
                                            type="submit"
                                            className="btn btn-primary px-4"
                                            disabled={changingPassword}
                                        >
                                            {changingPassword ? "Updating..." : "Update Password"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}
