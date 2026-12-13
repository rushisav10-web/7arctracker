
import { X, Trash2, Plus, Music2, Wallet, Video } from "lucide-react";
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
  getOrderSongs,
  getSongRemaining,
  saving,
  isAdmin = false,
  isManager = false,
}) {
  if (!modal) return null;

  const isSubmission = modal.type === "submissions";
  const isManagerSubmission = isManager && isSubmission;
  const isManagerEditing = isManagerSubmission && Boolean(modal.item);

  if (!isAdmin && !isManagerSubmission) return null;

  const selectedPage = pages.find((p) => p.id === form.page_id);
  const selectedOrder = orders.find((o) => o.id === form.order_id);

  const selectedSongs = form.order_songs || [];

  const totalVideos = selectedSongs.reduce(
    (sum, item) => sum + Number(item.expected_videos || 0),
    0
  );

  const orderTotal = totalVideos * Number(form.rate_per_video || 0);

  const formattedOrderTotal = orderTotal.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const selectedSongIds = selectedSongs.map((item) => item.song_id);

  const addSong = (songId) => {
    if (!songId || selectedSongIds.includes(songId)) return;

    updateForm("order_songs", [
      ...selectedSongs,
      { song_id: songId, expected_videos: 1 },
    ]);
  };

  const updateSongVideos = (songId, quantity) => {
    updateForm(
      "order_songs",
      selectedSongs.map((item) =>
        item.song_id === songId
          ? {
              ...item,
              expected_videos: Math.max(1, Number(quantity) || 1),
            }
          : item
      )
    );
  };

  const removeSong = (songId) => {
    updateForm(
      "order_songs",
      selectedSongs.filter((item) => item.song_id !== songId)
    );
  };

  const getAllocations = (order) => {
    if (!order) return [];

    if (getOrderSongs) {
      return getOrderSongs(order.id);
    }

    return order.song_id
      ? [
          {
            song_id: order.song_id,
            expected_videos: Number(order.expected_videos || 0),
          },
        ]
      : [];
  };

  const getRemaining = (orderId, allocation) => {
    if (getSongRemaining) {
      return getSongRemaining(orderId, allocation);
    }

    const submitted = submissions.filter(
      (item) =>
        item.order_id === orderId &&
        (!item.song_id || item.song_id === allocation.song_id)
    ).length;

    return Math.max(
      0,
      Number(allocation.expected_videos || 0) - submitted
    );
  };

  const eligibleOrders = orders.filter((order) => {
    if (order.payment_status !== "paid") return false;

    return getAllocations(order).some(
      (allocation) => getRemaining(order.id, allocation) > 0
    );
  });

  const orderOptions = (
    isManager && !modal.item ? eligibleOrders : orders
  ).map((order) => ({
    value: order.id,
    label: order.name,
  }));

  const submissionAllocations = getAllocations(selectedOrder);

  const availableSongAllocations = submissionAllocations.filter(
    (allocation) =>
      getRemaining(selectedOrder?.id, allocation) > 0
  );

  const songOptions = availableSongAllocations.map((allocation) => {
    const song = songs.find(
      (item) => item.id === allocation.song_id
    );

    return {
      value: allocation.song_id,
      label:
        `${song?.name || "Unknown song"} ` +
        `(${getRemaining(selectedOrder.id, allocation)} remaining)`,
    };
  });

  const selectedAllocation = submissionAllocations.find(
    (allocation) => allocation.song_id === form.song_id
  );

  const selectedSong = songs.find(
    (song) => song.id === form.song_id
  );

  const title =
    modal.type === "songs"
      ? "Song"
      : modal.type === "pages"
      ? "Page / Editor"
      : modal.type === "orders"
      ? "Order"
      : "Submission";

  const modalDescription =
    modal.type === "orders"
      ? "Configure your campaign, songs and video targets."
      : modal.type === "submissions"
      ? "Add video details and update performance."
      : modal.type === "pages"
      ? "Manage editor and payment information."
      : "Add or update your song details.";

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) =>
        e.target === e.currentTarget && closeModal()
      }
    >
      <form className="modal-card premium-modal" onSubmit={saveRecord}>
        <div className="modal-heading premium-modal-heading">
          <div>
            <div className="modal-eyebrow">7ARCMEDIA TRACKER</div>
            <h2>
              {modal.item ? "Edit" : "Add"} {title}
            </h2>
            <p>{modalDescription}</p>
          </div>

          <button
            type="button"
            className="icon-button modal-close-button"
            onClick={closeModal}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body premium-modal-body">
          {modal.type === "songs" && (
            <div className="modal-section">
              <div className="modal-section-heading">
                <Music2 size={17} />
                <span>Song information</span>
              </div>

              <Field
                label="Song name"
                required
                value={form.name || ""}
                onChange={(v) => updateForm("name", v)}
                placeholder="Enter song name"
              />

              <Field
                label="Song link"
                value={form.song_url || ""}
                onChange={(v) => updateForm("song_url", v)}
                placeholder="https://..."
              />
            </div>
          )}

          {modal.type === "pages" && (
            <div className="modal-section">
              <div className="modal-section-heading">
                <Wallet size={17} />
                <span>Editor information</span>
              </div>

              <Field
                label="Page username / Editor name"
                required
                value={form.username || ""}
                onChange={(v) => updateForm("username", v)}
                placeholder="Enter username"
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
                placeholder="editor@example.com"
              />

              <Field
                label="Notes"
                value={form.notes || ""}
                onChange={(v) => updateForm("notes", v)}
                placeholder="Additional information"
              />
            </div>
          )}

          {modal.type === "orders" && (
            <>
              <div className="modal-section">
                <div className="modal-section-heading">
                  <ActivityIcon />
                  <span>Campaign details</span>
                </div>

                <Field
                  label="Order / Campaign name"
                  required
                  value={form.name || ""}
                  onChange={(v) => updateForm("name", v)}
                  placeholder="Enter campaign name"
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

                {selectedPage && (
                  <div className="modal-info-card">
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
              </div>

              <div className="modal-section">
                <div className="modal-section-heading">
                  <Music2 size={17} />
                  <span>Song allocation</span>
                </div>

                <p className="modal-section-description">
                  Select the songs included in this order and set the
                  number of videos required for each song.
                </p>

                <div className="song-allocation-list">
                  {selectedSongs.map((item) => {
                    const song = songs.find(
                      (s) => s.id === item.song_id
                    );

                    return (
                      <div
                        key={item.song_id}
                        className="song-allocation-item"
                      >
                        <div className="song-allocation-info">
                          <strong>
                            {song?.name || "Unknown song"}
                          </strong>

                          {song?.song_url && (
                            <a
                              href={song.song_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Open song link
                            </a>
                          )}
                        </div>

                        <div className="song-quantity-control">
                          <label>Videos</label>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={item.expected_videos}
                            onChange={(e) =>
                              updateSongVideos(
                                item.song_id,
                                e.target.value
                              )
                            }
                          />
                        </div>

                        <button
                          type="button"
                          className="allocation-remove"
                          onClick={() => removeSong(item.song_id)}
                          title="Remove song"
                          aria-label="Remove song"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}

                  <div className="add-song-control">
                    <SelectField
                      label="Add another song"
                      value=""
                      onChange={addSong}
                      options={songs
                        .filter(
                          (song) =>
                            !selectedSongIds.includes(song.id)
                        )
                        .map((song) => ({
                          value: song.id,
                          label: song.name,
                        }))}
                    />

                    <div className="add-song-hint">
                      <Plus size={13} />
                      Select a song to add it to this order.
                    </div>
                  </div>

                  {!songs.length && (
                    <p className="modal-help-text">
                      Add songs in the Songs section first.
                    </p>
                  )}
                </div>
              </div>

              <div className="modal-section">
                <div className="modal-section-heading">
                  <Wallet size={17} />
                  <span>Order pricing</span>
                </div>

                <Field
                  label="Rate per video (USD)"
                  type="number"
                  value={form.rate_per_video ?? 0}
                  onChange={(v) =>
                    updateForm("rate_per_video", v)
                  }
                />

                <div className="order-total-card">
                  <div className="order-total-row">
                    <span>Total videos</span>
                    <strong>{totalVideos}</strong>
                  </div>

                  <div className="order-total-row">
                    <span>Rate per video</span>
                    <strong>
                      ${Number(form.rate_per_video || 0).toFixed(2)}
                    </strong>
                  </div>

                  <div className="order-total-divider" />

                  <div className="order-total-final">
                    <span>Total order payment</span>
                    <strong>${formattedOrderTotal}</strong>
                  </div>

                  <p>
                    {totalVideos} videos × $
                    {Number(form.rate_per_video || 0).toFixed(2)}
                  </p>

                  <span className="order-payment-label">
                    Payment status: Unpaid (for new orders)
                  </span>
                </div>
              </div>

              <div className="modal-section">
                <div className="modal-section-heading">
                  <Video size={17} />
                  <span>Campaign settings</span>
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

                <label className="field modal-textarea-field">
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
                  placeholder="Additional notes"
                />
              </div>
            </>
          )}

          {isSubmission && (
            <div className="modal-section">
              <div className="modal-section-heading">
                <Video size={17} />
                <span>Video details</span>
              </div>

              {!isManagerEditing && (
                <SelectField
                  label="Order"
                  required
                  value={form.order_id || ""}
                  onChange={(v) => {
                    updateForm("order_id", v);
                    updateForm("song_id", "");

                    const order = orders.find(
                      (item) => item.id === v
                    );

                    if (order) {
                      updateForm(
                        "rate",
                        order.rate_per_video || 0
                      );
                    }
                  }}
                  options={orderOptions}
                />
              )}

              {isManagerEditing && (
                <div className="modal-info-card">
                  <strong>Assigned order</strong>
                  <p>{selectedOrder?.name || "Order not found"}</p>

                  <p>
                    Rate per video: $
                    {Number(
                      selectedOrder?.rate_per_video ?? form.rate ?? 0
                    ).toFixed(2)}
                  </p>

                  <span>
                    Order and rate cannot be changed by managers.
                  </span>
                </div>
              )}

              {isManager && !modal.item && eligibleOrders.length === 0 && (
                <div className="modal-info-card">
                  There are no paid orders waiting for video submissions.
                </div>
              )}

              {selectedOrder && !isManagerEditing && (
                <div className="modal-info-card">
                  <strong>Order details</strong>
                  <p>{selectedOrder.name}</p>

                  <p>
                    Rate per video: $
                    {Number(
                      selectedOrder.rate_per_video || 0
                    ).toFixed(2)}
                  </p>

                  <p>
                    Payment: {selectedOrder.payment_status}
                  </p>
                </div>
              )}

              {!isManagerEditing && selectedOrder && (
                <>
                  <SelectField
                    label="Song for this video"
                    required
                    value={form.song_id || ""}
                    onChange={(v) => updateForm("song_id", v)}
                    options={songOptions}
                  />

                  {selectedAllocation && (
                    <div className="modal-info-card">
                      <strong>
                        {selectedSong?.name || "Selected song"}
                      </strong>

                      <p>
                        Expected videos:{" "}
                        {selectedAllocation.expected_videos}
                      </p>

                      <p>
                        Already submitted:{" "}
                        {Number(selectedAllocation.expected_videos || 0) -
                          getRemaining(selectedOrder.id, selectedAllocation)}
                      </p>

                      <p>
                        Remaining videos:{" "}
                        {getRemaining(selectedOrder.id, selectedAllocation)}
                      </p>
                    </div>
                  )}

                  {availableSongAllocations.length === 0 && (
                    <div className="modal-info-card">
                      All song video targets for this order have been reached.
                    </div>
                  )}
                </>
              )}

              {isManagerEditing && (
                <div className="modal-info-card">
                  <strong>Song</strong>
                  <p>
                    {songs.find(
                      (song) => song.id === form.song_id
                    )?.name || "Song not assigned"}
                  </p>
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
                placeholder="Additional notes"
              />
            </div>
          )}
        </div>

        <div className="modal-footer premium-modal-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={closeModal}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={
              saving ||
              (modal.type === "orders" &&
                (!selectedSongs.length || totalVideos < 1)) ||
              (isManager &&
                !modal.item &&
                eligibleOrders.length === 0) ||
              (isSubmission &&
                !isManagerEditing &&
                selectedOrder &&
                (!form.song_id || availableSongAllocations.length === 0))
            }
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ActivityIcon() {
  return <Wallet size={17} />;
}
