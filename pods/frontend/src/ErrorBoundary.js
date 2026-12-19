import React from "react";

export class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        console.error("UI ErrorBoundary caught:", error, info);
    }

    handleReload = () => {
        this.setState({ hasError: false });
        window.location.assign("/");
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="container py-5 text-center" style={{ minHeight: "60vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                    <h1 className="h3 fw-bold mb-2">Something went wrong</h1>
                    <p className="text-muted mb-4">
                        An unexpected error occurred while rendering this page.
                    </p>
                    <button type="button" className="btn btn-primary px-4" onClick={this.handleReload}>
                        Return Home
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
