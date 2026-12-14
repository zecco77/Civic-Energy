import { Link, useLocation } from "react-router-dom";
import { Menu, X, ChevronDown, Play, User as UserIcon, Stamp } from "../icons";
import { Logo } from "./Logo";
import { useState, useEffect, useRef } from "react";
import { onSession, Session } from "../lib/backend";

const PRODUCTS = [
  { name: "Compliance", path: "/compliance", note: "Every building, every limit" },
  { name: "Fine checker", path: "/check", note: "7 cities, free" },
  { name: "Cities", path: "/cities", note: "Laws, fines, deadlines" },
  { name: "Building explorer", path: "/explorer", note: "Scored, sourced, exportable" },
  { name: "Solutions", path: "/solutions", note: "By customer" },
  { name: "Portfolios", path: "/portfolios", note: "KPIs, alerts, pipeline" },
  { name: "Assistant", path: "/assistant", note: "Ask the building data" },
  { name: "Free tools", path: "/tools", note: "ROI, checklist, compare" },
  { name: "Upgrades", path: "/upgrades", note: "Every fix, by system" },
  { name: "Building search", path: "/search", note: "3,852 Chicago buildings" },
  { name: "Contractors", path: "/contractors", note: "Matched by trade, license checked" },
  { name: "Savings agreement", path: "/agreement", note: "No savings, no fee" },
  { name: "Small business & home", path: "/small-business", note: "Estimate from your bills" },
  { name: "Platform", path: "/platform", note: "How it all fits together" },
];

const PILLAR_MENU = [
  { n: 1, key: "Diagnose", title: ["See the", "fine"], links: [["Fine checker", "/check"], ["Cities and laws", "/cities"], ["Chicago search", "/search"]] },
  { n: 2, key: "Plan", title: ["Close the", "gap"], links: [["Compliance", "/compliance"], ["Portfolios", "/portfolios"], ["Team workspace", "/workspace"]] },
  { n: 3, key: "Fix", title: ["From plan", "to installed"], links: [["Upgrades", "/upgrades"], ["Contractors", "/contractors"]] },
  { n: 4, key: "Verify", title: ["Proof for", "the board"], links: [["Board report", "/compliance/report"], ["Assistant", "/assistant"]] },
];

// Each pillar's stamp, the same set used across the site.
const PILLAR_STAMP = ["Radar", "ClipboardList", "Wrench", "BadgeCheck"];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState<Session | null>(null);
  const location = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => onSession(setUser), []);
  useEffect(() => { setMenu(false); setIsOpen(false); }, [location.pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const isCinematic = location.pathname === "/cinematic";
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const dark = isCinematic && atTop && !isOpen;
  const [nearTop, setNearTop] = useState(true);
  useEffect(() => { const f = () => setNearTop(window.scrollY < 40); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  const ink = (location.pathname === "/" || location.pathname === "/home") && nearTop && !isOpen;
  const clear = (dark || ink) && !menu;

  // On the home hero the nav sits on blue sky (white type); with the Products menu open it sits on paper (ink type).
  // Set to true when the home hero picture is dark enough to need white type.
  const HERO_IS_DARK = false;
  const onSky = HERO_IS_DARK && ink && !menu;
  const inkTone = onSky ? "text-white/90 hover:text-white [text-shadow:0_1px_8px_rgba(6,18,70,.4)]" : "text-[#082E29]/85 hover:text-[#082E29]";
  const link = ink ? `text-[15px] ${inkTone} transition-colors` : `text-[15px] transition-colors ${dark ? "text-white/80 hover:text-white" : "text-primary/80 hover:text-primary"}`;

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${clear ? "bg-transparent border-b border-transparent" : "bg-[#F6F5EC] border-b border-primary/10"}`}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center h-16">
          <div className="hidden lg:flex items-center gap-8">
            <div className="relative" ref={menuRef}>
              <button onClick={(e) => { e.stopPropagation(); setMenu(!menu); }} aria-expanded={menu} className={`${link} flex items-center gap-1.5`}>
                Products <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menu ? "rotate-180" : ""}`} />
              </button>
              {menu && (
                <div className="fixed left-0 right-0 top-16 bg-[#F6F5EC] border-b border-primary/10 shadow-[0_20px_40px_rgba(8,46,41,0.08)]">
                  <div className="max-w-[1400px] mx-auto px-8 py-8 grid grid-cols-4 gap-8">
                    {PILLAR_MENU.map((p, k) => (
                      <div key={p.key} className="animate-[civic-menu_0.45s_ease-out_both]" style={{ animationDelay: `${k * 60}ms` }}>
                        <Stamp name={PILLAR_STAMP[k]} label={`${p.n} · ${p.key}`} tone={k % 2 ? "green" : "orange"} width={112} />
                        <div className="border-t border-dashed border-primary/15 mt-6 pt-5">
                          <p className="font-geist-mono text-[10px] uppercase tracking-widest text-primary/50">{p.key}</p>
                          <p className="font-geist text-xl leading-snug mt-2 text-primary">{p.title[0]}<br />{p.title[1]}</p>
                          <ul className="mt-4 space-y-1.5">
                            {p.links.map(([l, to]) => <li key={l}><Link to={to} className="text-sm text-primary/60 hover:text-primary">{l}</Link></li>)}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <Link to="/cities" className={link}>Cities</Link>
            <Link to="/resources" className={link}>Resources</Link>
            <Link to="/pricing" className={link}>Pricing</Link>
          </div>
          <div className="lg:hidden" />

          <Link to="/" className="justify-self-center" aria-label="Civic Energy home">
            <Logo className="h-10 w-auto" inverse={dark || onSky} />
          </Link>

          <div className="hidden lg:flex items-center justify-end gap-3">
            {user ? (
              <Link to="/profile" className={`${link} flex items-center gap-2`}><UserIcon className="w-4 h-4" /> My profile</Link>
            ) : (<>
              <Link to="/login" className={`${link} px-2`}>Log in</Link>
              <Link to="/slides" className={ink ? `text-[15px] ${inkTone} px-3 flex items-center gap-2` : `flex items-center gap-3 rounded-full pl-5 pr-1.5 py-1.5 border ${dark ? "border-white/30 text-white" : "border-black/10 bg-white text-primary"} text-[15px]`}>
                Watch demo <span className={`w-7 h-7 rounded-full grid place-items-center ${dark ? "bg-white/15" : "bg-primary/10"}`}><Play className="w-3 h-3 fill-current" /></span>
              </Link>
            </>)}
            <Link to={user ? "/compliance" : "/signup"} className={ink ? (onSky ? "rounded-full px-5 py-2.5 bg-white text-[#082E29] text-[15px] font-medium hover:bg-white/90 shadow-[0_8px_20px_-10px_rgba(6,18,70,.6)]" : "rounded-full px-5 py-2.5 bg-[#082E29] text-white text-[15px] font-medium hover:bg-[#082E29]/90") : "rounded-full px-5 py-2.5 bg-primary text-white text-[15px] font-medium hover:bg-primary/90"}>
              {user ? "Find a building" : "Start for free"}
            </Link>
          </div>

          <div className="lg:hidden flex justify-end">
            <button onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? "Close menu" : "Open menu"} className={`p-2 rounded-md ${dark || onSky ? "text-white" : "text-primary"}`}>
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="lg:hidden bg-[#F6F5EC] border-b border-primary/10 shadow-lg px-4 pb-5 pt-2 space-y-1">
          {[...PRODUCTS.filter((p) => p.path !== "/solutions"), { name: "Solutions", path: "/solutions", note: "" }, { name: "Why Civic", path: "/why-civic", note: "" }, { name: "Resources", path: "/resources", note: "" }, { name: "Pricing", path: "/pricing", note: "" }].map((p) => (
            <Link key={p.path} to={p.path} className="block px-3 py-2.5 rounded-lg text-base text-primary hover:bg-primary/5">{p.name}</Link>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-3">
            <Link to={user ? "/profile" : "/login"} className="text-center px-3 py-3 rounded-full border border-black/10 bg-white text-[15px] text-primary">{user ? "My profile" : "Log in"}</Link>
            <Link to="/signup" className="text-center px-3 py-3 rounded-full bg-primary text-white text-[15px] font-medium">Start for free</Link>
          </div>
        </div>
      )}
    </nav>
  );
}
