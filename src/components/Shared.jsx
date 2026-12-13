
import { Activity, Pencil, Trash2 } from "lucide-react";

export function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder || ""}
        min={type === "number" ? 0 : undefined}
      />
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options = [],
  required,
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      >
        <option value="">Select {label.toLowerCase()}</option>

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Actions({ edit, remove }) {
  return (
    <div className="row-actions">
      <button
        type="button"
        className="row-action-edit"
        title="Edit"
        aria-label="Edit"
        onClick={edit}
      >
        <Pencil size={15} />
      </button>

      <button
        type="button"
        className="row-action-delete"
        title="Delete"
        aria-label="Delete"
        onClick={remove}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export function Status({ value }) {
  const status = String(value || "unknown")
    .toLowerCase()
    .replace(/\s+/g, "-");

  return (
    <span className={`status-pill ${status}`}>
      {value || "Unknown"}
    </span>
  );
}

export function Empty({ text }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Activity size={23} />
      </div>

      <p>{text}</p>
    </div>
  );
}

export function PerformanceTable({
  title,
  description,
  rows = [],
  money,
  number,
}) {
  return (
    <div className="performance-section">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>

      {rows.length ? (
        <div className="table-wrap performance-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Videos</th>
                <th>Views</th>
                <th>Likes</th>
                <th>Spending</th>
                <th>Avg. Views</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id || row.name || index}>
                  <td>
                    <strong className="performance-name">
                      {row.name}
                    </strong>
                  </td>

                  <td>{number(row.videos)}</td>

                  <td>{number(row.views)}</td>

                  <td>{number(row.likes)}</td>

                  <td>{money(row.spend)}</td>

                  <td>
                    {number(
                      row.videos
                        ? Math.round(row.views / row.videos)
                        : 0
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty text="No data available for this period." />
      )}
    </div>
  );
}
