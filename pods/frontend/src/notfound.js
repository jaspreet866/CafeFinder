import { Link } from "react-router-dom";

export const NotFound = () => {
    return (
        <section className="py-5">
            <div className="container py-5 text-center">
                <p className="section-kicker mb-2">404 Error</p>
                <h1 className="display-5 fw-bold mb-3">Page Not Found</h1>
                <p className="text-muted mb-4">
                    The page you are looking for does not exist or may have been moved.
                </p>
                <div className="d-flex justify-content-center gap-3">
                    <Link to="/" className="btn btn-primary px-4 py-2 fw-semibold">
                        Go Home
                    </Link>
                    <Link to="/map" className="btn btn-outline-secondary px-4 py-2 fw-semibold">
                        Explore Map
                    </Link>
                </div>
            </div>
        </section>
    );
};
