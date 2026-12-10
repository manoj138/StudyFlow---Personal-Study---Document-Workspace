import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { Navbar } from "./components/layout/Navbar";
import { Sidebar } from "./components/layout/Sidebar";
import { CommandPalette } from "./components/common/CommandPalette";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LibraryPage } from "./pages/LibraryPage";
import { ReaderPage } from "./pages/ReaderPage";
import { RevisionPage } from "./pages/RevisionPage";
import { InterviewHubPage } from "./pages/InterviewHubPage";
import { InterviewRoomPage } from "./pages/InterviewRoomPage";
import { ChallengeHubPage } from "./pages/ChallengeHubPage";
import { ChallengeViewPage } from "./pages/ChallengeViewPage";
import { SelfIntroPage } from "./pages/SelfIntroPage";
import { EnglishPolisherPage } from "./pages/EnglishPolisherPage";
import { CalmInterviewPage } from "./pages/CalmInterviewPage";
import { ApplyKitPage } from "./pages/ApplyKitPage";
import { ResumeBuilderPage } from "./pages/ResumeBuilderPage";
import { WarRoomPage } from "./pages/WarRoomPage";
import { CodingLabHubPage } from "./pages/CodingLabHubPage";
import { CodingArenaPage } from "./pages/CodingArenaPage";
import { ProfilePage } from "./pages/ProfilePage";
import { HelpGuidePage } from "./pages/HelpGuidePage";
import { DocumentScannerLoader } from "./components/common/DocumentScannerLoader";

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <DocumentScannerLoader message="Loading StudyFlow Workspace..." fullScreen={true} />
    );
  }

  return user ? children : <Navigate to="/login" replace />;
};

const AppShell = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);

  const isFocusRoute =
    /^\/interview\/[^/]+$/.test(location.pathname) ||
    /^\/document\/[^/]+$/.test(location.pathname) ||
    /^\/coding-lab\/[^/]+$/.test(location.pathname);

  const isPublicPage = ["/", "/login", "/register"].includes(location.pathname);

  // Global "/" and Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!user) return;
      const tag = e.target?.tagName;
      const isEditable = ["INPUT", "TEXTAREA", "SELECT"].includes(tag) || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "/" && !isEditable && !isFocusRoute) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [user, isFocusRoute]);

  return (
    <div className="min-h-[100dvh] bg-[#08090C] bg-luxury-mesh text-zinc-100 flex flex-col font-sans antialiased selection:bg-indigo-500/25 selection:text-white">
      {!isFocusRoute && <Navbar onOpenCommandPalette={() => setPaletteOpen(true)} />}

      <div className="flex-1 flex min-w-0 w-full">
        {user && !isFocusRoute && !isPublicPage && (
          <Sidebar onOpenCommandPalette={() => setPaletteOpen(true)} />
        )}

        <main className="flex-1 min-w-0 w-full">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated Workspace Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/library"
              element={
                <ProtectedRoute>
                  <LibraryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/document/:id"
              element={
                <ProtectedRoute>
                  <ReaderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/revision"
              element={
                <ProtectedRoute>
                  <RevisionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/interview"
              element={
                <ProtectedRoute>
                  <InterviewHubPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/interview/:id"
              element={
                <ProtectedRoute>
                  <InterviewRoomPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/challenge"
              element={
                <ProtectedRoute>
                  <ChallengeHubPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/challenge/:id"
              element={
                <ProtectedRoute>
                  <ChallengeViewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/roadmap"
              element={<Navigate to="/challenge" replace />}
            />
            <Route
              path="/self-intro"
              element={
                <ProtectedRoute>
                  <SelfIntroPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english-polisher"
              element={
                <ProtectedRoute>
                  <EnglishPolisherPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/calm-interview"
              element={
                <ProtectedRoute>
                  <CalmInterviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/apply-kit"
              element={
                <ProtectedRoute>
                  <ApplyKitPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/resume-builder"
              element={
                <ProtectedRoute>
                  <ResumeBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/war-room"
              element={
                <ProtectedRoute>
                  <WarRoomPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coding-lab"
              element={
                <ProtectedRoute>
                  <CodingLabHubPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coding-lab/:id"
              element={
                <ProtectedRoute>
                  <CodingArenaPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/help"
              element={
                <ProtectedRoute>
                  <HelpGuidePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        isAuthenticated={!!user}
      />
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <AppShell />
          </Router>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
