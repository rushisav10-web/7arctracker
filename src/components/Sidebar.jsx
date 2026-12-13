
import { Activity, LogOut, X } from "lucide-react";

export default function Sidebar({
  sections,
  active,
  setActive,
  mobileMenu,
  setMobileMenu,
  orders,
  profile,
  logout,
}) {
  const isAdmin = profile?.role === "admin";
  const roleLabel = isAdmin ? "Administrator" : "Manager";

  const displayName =
    profile?.full_name || (isAdmin ? "Admin" : "Manager");

  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <>
      <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon small">
            <Activity size={22} />
          </div>

          <div>
            <strong>7arcmedia</strong>
            <span>TRACKER</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {sections.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${
                  active === item.id ? "active" : ""
                }`}
                onClick={() => {
                  setActive(item.id);
                  setMobileMenu(false);
                }}
              >
                <Icon size={18} />

                {item.label}

                {item.id === "orders" && (
                  <span className="nav-count">
                    {orders.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-info">
            <div className="avatar">{avatarLetter}</div>

            <div>
              <strong>{displayName}</strong>
              <span>{roleLabel}</span>
            </div>
          </div>

          <button className="logout-link" onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}
    </>
  );
}
