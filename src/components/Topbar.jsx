
import { Menu, Plus, RefreshCw } from "lucide-react";

export default function Topbar({
  title,
  setMobileMenu,
  refreshing,
  loadData,
  addButton,
  openModal,
  active,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu-button"
          onClick={() => setMobileMenu(true)}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>

        <div className="topbar-heading">
          <div className="topbar-breadcrumb">
            <span>7ARCMEDIA</span>
            <span className="breadcrumb-divider">/</span>
            <span className="breadcrumb-current">{title}</span>
          </div>

          <h1>{title}</h1>
          <p>Manage your music campaigns and creator activity</p>
        </div>
      </div>

      <div className="top-actions">
        <button
          className={`icon-button refresh-button ${refreshing ? "refreshing" : ""}`}
          onClick={loadData}
          title="Refresh data"
          aria-label="Refresh data"
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "spin" : ""}
          />
        </button>

        {addButton && (
          <button
            className="primary-button topbar-add-button"
            onClick={() => openModal(active)}
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>{addButton}</span>
          </button>
        )}
      </div>
    </header>
  );
}
