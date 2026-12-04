import { useContext } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Login } from "./login";
import { Register } from "./register";
import { Main } from "./main";
import { Place } from "./addplace";
import { PlaceView } from "./placeview";
import { Related } from "./related";
import { Reserve } from "./reservation";
import { BookRoom } from "./bookroom";
import { CoworkingSpaces } from "./cowork";
import { Account } from "./account";
import { Wishlist } from "./wishlist";
import { Admin } from "./admin";
import { MapView } from "./mapview";
import { OwnerPortal } from "./owner";
import { ForgotPassword } from "./forgotpassword";
import { NotFound } from "./notfound";
import { Context } from "./usecontext";

const ProtectedRoute = ({ allowedRoles, children }) => {
    const { id, utype, authReady } = useContext(Context);

    if (!authReady) {
        return null;
    }

    if (!id) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(utype)) {
        return <Navigate to="/" replace />;
    }

    return children;
};

export const Routee = () => {
    return (
        <Routes>
            <Route path="/" element={<Main></Main>} />
            <Route path="/register" element={<Register></Register>} />
            <Route path="/login" element={<Login></Login>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
                path="/place"
                element={
                    <ProtectedRoute allowedRoles={["Owner", "Admin"]}>
                        <Place></Place>
                    </ProtectedRoute>
                }
            />
            <Route path="/place/:id" element={<PlaceView></PlaceView>} />
            <Route path="/view" element={<PlaceView></PlaceView>} />
            <Route path="/category" element={<Related></Related>} />
            <Route path="/reserve" element={<Reserve></Reserve>} />
            <Route path="/bookroom" element={<BookRoom></BookRoom>} />
            <Route path="/cowork" element={<CoworkingSpaces />} />
            <Route
                path="/account"
                element={
                    <ProtectedRoute>
                        <Account />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/wish"
                element={
                    <ProtectedRoute>
                        <Wishlist></Wishlist>
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin"
                element={
                    <ProtectedRoute allowedRoles={["Admin"]}>
                        <Admin></Admin>
                    </ProtectedRoute>
                }
            />
            <Route path="/map" element={<MapView />} />
            <Route
                path="/owner"
                element={
                    <ProtectedRoute allowedRoles={["Owner", "Admin"]}>
                        <OwnerPortal />
                    </ProtectedRoute>
                }
            />
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};
