
import { X } from "lucide-react";
import { Field, SelectField } from "./Shared";

export default function Modal({
  modal,
  closeModal,
  saveRecord,
  form,
  updateForm,
  songs,
  pages,
  orders,
  saving,
}) {
  if (!modal) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) =>
        e.target === e.currentTarget && closeModal()
      }
    >
      <form className="modal-card" onSubmit={saveRecord}>
        <div className="modal-heading">
          <div>
            <h2>
              {modal.item ? "Edit" : "Add"}{" "}
              {modal.type === "songs"
                ? "Song"
                : modal.type === "pages"
                ? "Page / Editor"
                : modal.type === "orders"
                ? "Order"
                : "Submission"}
            </h2>

            <p>Enter the details below</p>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={closeModal}
          >
            <X size={20} />
          </button>
        </div>

        {modal.type === "songs" && (
          <>
            <Field
              label="Song name"
              required
              value={form.name || ""}
              onChange={(v) => updateForm("name", v)}
            />

            <Field
              label="Song link"
              value={form.song_url || ""}
              onChange={(v) => updateForm("song_url", v)}
              placeholder="https://..."
            />
          </>
        )}

        {modal.type === "pages" && (
          <>
            <Field
              label="Page username / Editor name"
              required
              value={form.username || ""}
              onChange={(v) => updateForm("username", v)}
            />

            <Field
              label="Page link"
              value={form.page_url || ""}
              onChange={(v) => updateForm("page_url", v)}
              placeholder="https://..."
            />

            <Field
              label="PayPal email"
              value={form.paypal_email || ""}
              onChange={(v) => updateForm("paypal_email", v)}
            />

            <Field
              label="Notes"
              value={form.notes || ""}
              onChange={(v) => updateForm("notes", v)}
            />
          </>
        )}

        {modal.type === "orders" && (
          <>
            <Field
              label="Order / Campaign name"
              required
              value={form.name || ""}
              onChange={(v) => updateForm("name", v)}
            />

            <SelectField
              label="Song"
              value={form.song_id || ""}
              onChange={(v) => updateForm("song_id", v)}
              options={songs.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
            />

            <SelectField
              label="Page / Editor"
              value={form.page_id || ""}
              onChange={(v) => updateForm("page_id", v)}
              options={pages.map((p) => ({
                value: p.id,
                label: p.username,
              }))}
            />

            <Field
              label="Campaign Budget (USD)"
              type="number"
              value={form.budget ?? 0}
              onChange={(v) => updateForm("budget", v)}
              placeholder="Enter total campaign budget"
            />

            <div className="form-grid">
              <Field
                label="Expected videos"
                type="number"
                value={form.expected_videos ?? 1}
                onChange={(v) =>
                  updateForm("expected_videos", v)
                }
              />

              <Field
                label="Rate per video (USD)"
                type="number"
                value={form.rate_per_video ?? 0}
                onChange={(v) =>
                  updateForm("rate_per_video", v)
                }
              />
            </div>

            <Field
              label="Campaign Due Date"
              type="date"
              value={form.due_date || ""}
              onChange={(v) => updateForm("due_date", v)}
            />

            <SelectField
              label="Order status"
              value={form.status || "active"}
              onChange={(v) => updateForm("status", v)}
              options={[
                { value: "active", label: "Active" },
                { value: "completed", label: "Completed" },
                { value: "cancelled", label: "Cancelled" },
              ]}
            />

            <label className="field">
              <span>Campaign Brief & Instructions</span>
              <textarea
                value={form.brief || ""}
                onChange={(e) =>
                  updateForm("brief", e.target.value)
                }
                placeholder="Add campaign requirements, content instructions, target audience, hashtags, captions, and other important details..."
                rows={6}
              />
            </label>

            <Field
              label="Notes"
              value={form.notes || ""}
              onChange={(v) => updateForm("notes", v)}
            />
          </>
        )}

        {modal.type === "submissions" && (
          <>
            <SelectField
              label="Order"
              required
              value={form.order_id || ""}
              onChange={(v) => {
                updateForm("order_id", v);

                const order = orders.find((o) => o.id === v);

                if (order) {
                  updateForm(
                    "rate",
                    order.rate_per_video || 0
                  );
                }
              }}
              options={orders.map((o) => ({
                value: o.id,
                label: o.name,
              }))}
            />

            <Field
              label="Video URL"
              required
              value={form.video_url || ""}
              onChange={(v) => updateForm("video_url", v)}
              placeholder="https://..."
            />

            <div className="form-grid">
              <Field
                label="Rate / Amount (USD)"
                type="number"
                value={form.rate ?? 0}
                onChange={(v) => updateForm("rate", v)}
              />

              <Field
                label="Views"
                type="number"
                value={form.views ?? 0}
                onChange={(v) => updateForm("views", v)}
              />
            </div>

            <div className="form-grid">
              <Field
                label="Likes"
                type="number"
                value={form.likes ?? 0}
                onChange={(v) => updateForm("likes", v)}
              />

              <SelectField
                label="Payment status"
                value={form.payment_status || "unpaid"}
                onChange={(v) =>
                  updateForm("payment_status", v)
                }
                options={[
                  { value: "unpaid", label: "Unpaid" },
                  { value: "pending", label: "Pending" },
                  { value: "paid", label: "Paid" },
                ]}
              />
            </div>

            <Field
              label="Notes"
              value={form.notes || ""}
              onChange={(v) => updateForm("notes", v)}
            />
          </>
        )}

        <div className="modal-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={closeModal}
          >
            Cancel
          </button>

          <button className="primary-button" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
