import { Route, Routes, Link, useLocation } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import { useApp } from "./ctx";
import { Footer, Header } from "./components/Shell";
import { AuthDialog, ProfileDialog } from "./components/Dialogs";
import { Spinner, Toasts } from "./components/ui";
import Home from "./pages/Home";

const Challenges = lazy(() => import("./pages/Challenges"));
const Room = lazy(() => import("./pages/Room"));
const Community = lazy(() => import("./pages/Community"));
const Rewards = lazy(() => import("./pages/Rewards"));
const Admin = lazy(() => import("./pages/Admin"));

function NotFound() {
  const { t } = useApp();
  return <div className="card"><h1>404</h1><p className="muted">{t("ch.notfound")}</p><Link className="btn" to="/">{t("nav.home")}</Link></div>;
}

export default function App() {
  const { backend, t } = useApp();
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <a className="skip" href="#main">{t("nav.skip")}</a>
      {backend.mode === "demo" && <div className="demo-banner" role="note">{t("demo.banner")}</div>}
      <Header />
      <main id="main" className="page">
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/challenges" element={<Challenges />} />
            <Route path="/challenges/:id" element={<Room />} />
            <Route path="/community" element={<Community />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <AuthDialog />
      <ProfileDialog />
      <Toasts />
    </>
  );
}
