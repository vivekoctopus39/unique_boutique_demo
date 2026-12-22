"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3, Bell, Boxes, CalendarDays, Clapperboard, ChevronDown, ExternalLink, Flower2, FolderPlus, GalleryHorizontal, House, LogOut,
  Mail, MessageSquareQuote, Radio, Ruler, Settings, ShoppingBag, ShoppingCart, Users, Tag,
} from "lucide-react";
import { useAuth } from "../auth.jsx";
import { api } from "../api.js";
import { SearchInput } from "../components/ui.jsx";

const NAV = [
  { to: "/", label: "Dashboard", icon: House, end: true },
  { to: "/products", label: "Products", icon: ShoppingBag },
  { to: "/categories", label: "Categories", icon: FolderPlus },
  { to: "/orders", label: "Orders", icon: ShoppingCart },
  { to: "/tailor-fit", label: "Tailor-Fit Requests", icon: Ruler },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/exhibitions", label: "Exhibitions", icon: CalendarDays },
  { to: "/reviews", label: "Reviews", icon: MessageSquareQuote },
  { to: "/hero-slider", label: "Hero Slider", icon: GalleryHorizontal },
  { to: "/showcase-videos", label: "Showcase Videos", icon: Clapperboard },
  { to: "/live-shopping", label: "Live Shopping", icon: Radio },
  { to: "/festival-sales", label: "Festival Sales", icon: Tag },
  { to: "/newsletter", label: "Newsletter", icon: Mail },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

function NavItem({ to, label, icon: Icon, end, soon }) {
  const pathname = usePathname();
  const isActive = end ? pathname === to : pathname.startsWith(to);
  if (soon) {
    return (
      <span className="soon" title="Coming soon">
        <Icon size={20} aria-hidden="true" /> {label} <em>Soon</em>
      </span>
    );
  }
  return (
    <Link href={to} className={isActive ? "active" : ""}>
      <Icon size={20} aria-hidden="true" /> {label}
    </Link>
  );
}

function Sidebar() {
  const { logout } = useAuth();
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/logo.jpeg" alt="Unique Boutique" className="brand-logo" width="656" height="562" />
        {/* Shown beside the compact logo on phones only. */}
        <span className="brand-caption">Admin Panel</span>
      </div>
      <nav className="nav" aria-label="Admin">
        {NAV.map((item) => (
          <NavItem key={item.label} {...item} />
        ))}
        <button type="button" onClick={logout} className="nav-logout">
          <LogOut size={20} aria-hidden="true" /> Logout
        </button>
      </nav>
      <div className="sidebar-bottom">
        <p className="sidebar-tagline">
          <Flower2 size={110} strokeWidth={0.8} aria-hidden="true" />
          Timeless Elegance.<br />Modern You.
        </p>
      </div>
    </aside>
  );
}

function Topbar() {
  const { admin, storeUrl, logout } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(0);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      api("/orders?status=confirmed&size=1")
        .then((d) => !cancelled && setPending(d.total))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onClick = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="topbar">
      <form
        style={{ flex: "0 1 520px", display: "flex" }}
        onSubmit={(e) => {
          e.preventDefault();
          const q = query.trim();
          if (!q) return;
          router.push(/^UB-/i.test(q) ? `/orders/${encodeURIComponent(q.toUpperCase())}` : `/products?q=${encodeURIComponent(q)}`);
        }}
      >
        <SearchInput value={query} onChange={setQuery} placeholder="Search products or an order ID…" />
      </form>
      <div className="topbar-right">
        <button
          type="button"
          className="bell"
          title={`${pending} new order${pending === 1 ? "" : "s"} to process`}
          aria-label={`${pending} new orders to process`}
          onClick={() => router.push("/orders?status=confirmed")}
        >
          <Bell size={24} />
          {pending > 0 ? <b>{pending > 99 ? "99+" : pending}</b> : null}
        </button>
        <div className="profile" ref={menuRef}>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <span className="avatar">{(admin?.name ?? "A").charAt(0).toUpperCase()}</span>
            Admin
            <ChevronDown size={16} />
          </button>
          {open ? (
            <div className="menu">
              <div className="who">
                <strong>{admin?.name}</strong>
                {admin?.email}
              </div>
              <a href={storeUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={16} /> View storefront
              </a>
              <button type="button" onClick={logout}>
                <LogOut size={16} /> Log out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default function AdminLayout({ children }) {
  return (
    <div className="shell">
      <Sidebar />
      <div className="main">
        <Topbar />
        <main className="content">
          {children}
        </main>
      </div>
    </div>
  );
}
