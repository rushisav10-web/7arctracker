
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
      <button
        className="mobile-menu-button"
        onClick={() => setMobileMenu(true)}
      >
        <Menu size={21} />
      </button>

      <div>
        <h1>{title}</h1>
        <p>Manage your music campaigns and creator activity</p>
      </div>

      <div className="top-actions">
        <button
          className="icon-button"
          onClick={loadData}
          title="Refresh data"
        >
          <RefreshCw
            size={18}
            className={refreshing ? "spin" : ""}
          />
        </button>

        {addButton && (
          <button
            className="primary-button"
            onClick={() => openModal(active)}
          >
            <Plus size={17} />
            {addButton}
          </button>
        )}
      </div>
    </header>
  );
}
