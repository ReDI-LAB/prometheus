import { Routes, Route, Link, useNavigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import BabPage from "./pages/BabPage";
import PhoneLogPage from "./pages/PhoneLogPage";
import NewMemberForm from "./pages/NewMemberForm";
import clubhouseLogo from "./assets/logo.jpg";
import HomeButtom from "./assets/icon.svg";

/**
 * App Shell Component
 * Configures top-level header navigation and client-side routing.
 */
export default function App() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top White Navigation Bar matching Figma Spec */}
      <header className="h-20 bg-white border-b border-gray-200 px-32 py-2 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          {/* Left: Organization Logo linking to Home */}
          <Link
            to="/"
            className="cursor-pointer flex items-center focus:outline-none rounded-md p-1"
            aria-label="Zurück zur Startseite"
          >
            <img
              src={clubhouseLogo}
              alt="Sozialpsychiatrisches Zentrum München Logo"
              className="h-14 w-auto object-contain"
            />
          </Link>

          {/* Right: Light Blue Home Button (#EAF2FF) with #0B84CF icon & text */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg font-medium text-base transition-all shadow-xs hover:brightness-95"
            style={{
              backgroundColor: "var(--color-bg-tint)",
              color: "var(--color-brand-primary)",
              boxShadow: "0 2px 4px 0 rgba(0, 0, 0, 0.25)",
            }}
          >
            <img
              src={HomeButtom}
              alt="Sozialpsychiatrisches Zentrum München Logo"
              className="h-7 w-auto object-contain"
            />
            <span>Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area (full-width so HomePage background spans edge-to-edge) */}
      <main className="flex-1 w-full flex flex-col">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/bab"
            element={
              <div className="app-container w-full py-10">
                <BabPage onBackToHome={() => navigate("/")} />
              </div>
            }
          />
          <Route
            path="/phone-log"
            element={
              <div className="app-container w-full py-10">
                <PhoneLogPage onBackToHome={() => navigate("/")} />
              </div>
            }
          />
          <Route
            path="/members/new"
            element={
              <div className="app-container w-full py-10">
                <NewMemberForm onBackToHome={() => navigate("/")} />
              </div>
            }
          />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
    </div>
  );
}
