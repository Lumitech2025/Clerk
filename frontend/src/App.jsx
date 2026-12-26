import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Login from "./pages/Login";
import Landingpage from "./pages/Landingpage";
import Dashboard from "./pages/Dashboard";
import WhoWeAre from "./pages/WhoWeAre";
import Leadership from "./pages/Leadership";
import Bulletins from "./pages/Bulletins";
import Events from "./pages/Events";
import PrayerCells from "./pages/PrayerCells";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Landingpage />} />
          <Route path="/who-we-are" element={<WhoWeAre />} />
          <Route path="/leadership" element={<Leadership />} />
          <Route path="/bulletins" element={<Bulletins />} />
          <Route path="/events" element={<Events />} />
          <Route path="/prayer-cells" element={<PrayerCells />} />

          {/* Protected Desk Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;