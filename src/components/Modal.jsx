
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
  submissions = [],
  saving,
  isAdmin = false,
  isManager = false,
}) {
  if (!modal) return null;

  const isSubmission = modal.type === "submissions";
  const isManagerSubmission = isManager && isSubmission;
  const isManagerEditing = isManagerSubmission && Boolean(modal.item);

  if (!isAdmin && !isManagerSubmission) return null;

  const selectedPage = pages.find(
    (p) => p.id === form.page_id
  );

  const selectedSong = songs.find(
    (s) => s.id === form.song_id
  );

  const selectedOrder = orders.find(
    (o) => o.id === form.order_id
  );

  const orderTotal =
    Number(form.expected_videos || 0) *
    Number(form.rate_per_video || 0);

  const eligibleOrders = orders.filter((order) => {
    const submitted = submissions.filter(
      (item) => item.order_id === order.id
    ).length;

    return (
      order.payment_status === "paid" &&
      submitted < Number(order.expected_videos || 0)
    );
  });

  const orderOptions = (
    isManager ? eligibleOrders : orders
  ).map((o) => ({
    value: o.id,
    label: o.name,
  }));

  const title =
    modal.type === "songs"
      ? "Song"
      : modal.type === "pages"
      ? "Page / Editor"
      : modal.type === "orders"
      ? "Order"
      : "Submission";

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
              {modal.item ? "Edit" : "Add"} {title}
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

            {selectedSong && (
              <div className="form-info">
                <strong>Selected song</strong>
                <p>{selectedSong.name}</p>
                {selectedSong.song_url && (
                  <a
                    href={selectedSong.song_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open song link
                  </a>
                )}
              </div>
            )}

            <SelectField
              label="Page / Editor"
              value={form.page_id || ""}
              onChange={(v) => updateForm("page_id", v)}
              options={pages.map((p) => ({
                value: p.id,
                label: p.username,
              }))}
            />

            {selectedPage && (
              <div className="form-info">
                <strong>Editor details</strong>
                <p>Page: {selectedPage.username}</p>
                {selectedPage.page_url && (
                  <p>
                    <a
                      href={selectedPage.page_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open page
                    </a>
                  </p>
                )}
                <p>
                  PayPal: {selectedPage.paypal_email || "Not added"}
                </p>
              </div>
            )}

            <div className="form-grid">
              <Field
                label="Number of videos"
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

            <div className="form-info">
              <span>Total order payment</span>
              <h2>
                ${orderTotal.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </h2>
              <p>
                {Number(form.expected_videos || 0)} videos × $
                {Number(form.rate_per_video || 0).toFixed(2)}
              </p>
              <span>Payment status: Unpaid (for new orders)</span>
            </div>

            <Field
              label="Campaign Budget (USD)"
              type="number"
              value={form.budget ?? 0}
              onChange={(v) => updateForm("budget", v)}
            />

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

        {isSubmission && (
          <>
            {!isManagerEditing && (
              <SelectField
                label="Order"
                required
                value={form.order_id || ""}
                onChange={(v) => {
                  updateForm("order_id", v);

                  const order = orders.find((o) => o.id === v);

                  if (order) {
                    updateForm("rate", order.rate_per_video || 0);
                  }
                }}
                options={orderOptions}
              />
            )}

            {isManagerEditing && (
              <div className="form-info">
                <strong>Assigned order</strong>
                <p>{selectedOrder?.name || "Order not found"}</p>
                <p>
                  Rate per video: $
                  {Number(selectedOrder?.rate_per_video ?? form.rate ?? 0).toFixed(2)}
                </p>
                <span>Order and rate cannot be changed by managers.</span>
              </div>
            )}

            {isManager && !modal.item && eligibleOrders.length === 0 && (
              <div className="form-info">
                There are no paid orders waiting for video submissions.
              </div>
            )}

            {selectedOrder && !isManagerEditing && (
              <div className="form-info">
                <strong>Order details</strong>
                <p>{selectedOrder.name}</p>
                <p>
                  Rate per video: $
                  {Number(selectedOrder.rate_per_video || 0).toFixed(2)}
                </p>
                <p>Payment: {selectedOrder.payment_status}</p>
              </div>
            )}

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
                value={
                  isManager
                    ? selectedOrder?.rate_per_video ?? form.rate ?? 0
                    : form.rate ?? 0
                }
                onChange={(v) => updateForm("rate", v)}
                disabled={isManager}
              />

              <Field
                label="Views"
                type="number"
                value={form.views ?? 0}
                onChange={(v) => updateForm("views", v)}
              />
            </div>

            <Field
              label="Likes"
              type="number"
              value={form.likes ?? 0}
              onChange={(v) => updateForm("likes", v)}
            />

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

          <button
            className="primary-button"
            disabled={
              saving ||
              (isManager &&
                !modal.item &&
                eligibleOrders.length === 0)
            }
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
