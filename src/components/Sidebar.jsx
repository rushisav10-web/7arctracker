
import { Activity, LogOut, X, ChevronRight } from "lucide-react";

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
            <Activity size={21} strokeWidth={2.2} />
          </div>

          <div className="brand-copy">
            <strong>7arcmedia</strong>
            <span>CAMPAIGN TRACKER</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-workspace">
          <div className="nav-label">WORKSPACE</div>

          <nav>
            {sections.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;

              return (
                <button
                  key={item.id}
                  className={`nav-item ${isActive ? "active" : ""}`}
                  onClick={() => {
                    setActive(item.id);
                    setMobileMenu(false);
                  }}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />

                  <span className="nav-item-label">{item.label}</span>

                  {item.id === "orders" && (
                    <span className="nav-count">{orders.length}</span>
                  )}

                  {isActive && (
                    <ChevronRight
                      className="nav-chevron"
                      size={14}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-account-label">ACCOUNT</div>

          <div className="admin-info">
            <div className="avatar">{avatarLetter}</div>

            <div className="admin-details">
              <strong>{displayName}</strong>
              <span>{roleLabel}</span>
            </div>

            <span className="account-status" title="Signed in" />
          </div>

          <button className="logout-link" onClick={logout}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>

          <div className="sidebar-version">7ARCMEDIA TRACKER</div>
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
