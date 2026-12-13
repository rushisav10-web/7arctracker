
import { useMemo, useState } from "react";
import { Empty, Status } from "../components/Shared";

export default function Payments({
  submissions,
  search,
  getOrder,
  getPage,
  updatePayment,
  money,
  isAdmin = false,
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [editorFilter, setEditorFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [editorSortBy, setEditorSortBy] = useState("outstanding");

  const query = search.toLowerCase().trim();

  // FILTER OPTIONS

  const campaigns = [
    ...new Map(
      submissions
        .map((item) => getOrder(item.order_id))
        .filter(Boolean)
        .map((order) => [order.id, order])
    ).values(),
  ];

  const editors = [
    ...new Map(
      submissions
        .map((item) => {
          const order = getOrder(item.order_id);
          return order ? getPage(order.page_id) : null;
        })
        .filter(Boolean)
        .map((page) => [page.id, page])
    ).values(),
  ];

  // FILTER PAYMENTS

  let rows = submissions.filter((item) => {
    const order = getOrder(item.order_id);
    const page = order ? getPage(order.page_id) : null;

    const matchesSearch = [
      item.video_url,
      item.payment_status,
      item.notes,
      item.paid_at,
      order?.name,
      page?.username,
      page?.paypal_email,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    );

    const matchesStatus =
      statusFilter === "all" ||
      item.payment_status === statusFilter;

    const matchesCampaign =
      campaignFilter === "all" ||
      item.order_id === campaignFilter;

    const matchesEditor =
      editorFilter === "all" ||
      page?.id === editorFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesCampaign &&
      matchesEditor
    );
  });

  // SORT PAYMENTS

  rows = [...rows].sort((a, b) => {
    if (sortBy === "amount") {
      return Number(b.rate || 0) - Number(a.rate || 0);
    }

    if (sortBy === "oldest") {
      return new Date(a.created_at || 0) -
        new Date(b.created_at || 0);
    }

    if (sortBy === "payment-date") {
      return new Date(b.paid_at || 0) -
        new Date(a.paid_at || 0);
    }

    return new Date(b.created_at || 0) -
      new Date(a.created_at || 0);
  });

  // PAYMENT TOTALS FOR FILTERED RESULTS

  const totalAmount = rows.reduce(
    (sum, item) => sum + Number(item.rate || 0),
    0
  );

  const paidAmount = rows
    .filter((item) => item.payment_status === "paid")
    .reduce((sum, item) => sum + Number(item.rate || 0), 0);

  const pendingAmount = rows
    .filter((item) => item.payment_status === "pending")
    .reduce((sum, item) => sum + Number(item.rate || 0), 0);

  const unpaidAmount = rows
    .filter((item) => item.payment_status === "unpaid")
    .reduce((sum, item) => sum + Number(item.rate || 0), 0);

  // EDITOR PAYMENT BREAKDOWN

  const editorStats = useMemo(() => {
    const grouped = new Map();

    rows.forEach((item) => {
      const order = getOrder(item.order_id);
      const page = order ? getPage(order.page_id) : null;

      const editorId = page?.id || "unknown";

      if (!grouped.has(editorId)) {
        grouped.set(editorId, {
          id: editorId,
          username: page?.username || "Unknown editor",
          paypal_email: page?.paypal_email || "",
          totalVideos: 0,
          paidVideos: 0,
          pendingVideos: 0,
          unpaidVideos: 0,
          totalAmount: 0,
          paidAmount: 0,
          pendingAmount: 0,
          unpaidAmount: 0,
        });
      }

      const stats = grouped.get(editorId);
      const amount = Number(item.rate || 0);

      stats.totalVideos += 1;
      stats.totalAmount += amount;

      if (item.payment_status === "paid") {
        stats.paidVideos += 1;
        stats.paidAmount += amount;
      } else if (item.payment_status === "pending") {
        stats.pendingVideos += 1;
        stats.pendingAmount += amount;
      } else {
        stats.unpaidVideos += 1;
        stats.unpaidAmount += amount;
      }
    });

    return Array.from(grouped.values());
  }, [rows, getOrder, getPage]);

  const sortedEditors = [...editorStats].sort((a, b) => {
    switch (editorSortBy) {
      case "paid":
        return b.paidAmount - a.paidAmount;

      case "total":
        return b.totalAmount - a.totalAmount;

      case "videos":
        return b.totalVideos - a.totalVideos;

      case "username":
        return a.username.localeCompare(b.username);

      case "outstanding":
      default:
        return (
          b.pendingAmount + b.unpaidAmount -
          (a.pendingAmount + a.unpaidAmount)
        );
    }
  });

  // RESET FILTERS

  const resetFilters = () => {
    setStatusFilter("all");
    setCampaignFilter("all");
    setEditorFilter("all");
    setSortBy("newest");
    setEditorSortBy("outstanding");
  };

  const selectStyle = {
    minWidth: 155,
    maxWidth: "100%",
  };

  return (
    <>
      {/* FILTERS */}

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="unpaid">Unpaid</option>
        </select>

        <select
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Campaigns</option>

          {campaigns.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={editorFilter}
          onChange={(e) => setEditorFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Editors</option>

          {editors.map((item) => (
            <option key={item.id} value={item.id}>
              {item.username}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={selectStyle}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="amount">Highest Amount</option>
          <option value="payment-date">Latest Payment Date</option>
        </select>

        <button
          type="button"
          className="secondary-button"
          onClick={resetFilters}
        >
          Reset Filters
        </button>
      </div>

      {/* PAYMENT SUMMARY */}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Amount</span>
          <strong>{money(totalAmount)}</strong>
        </div>

        <div className="stat-card">
          <span>Paid</span>
          <strong style={{ color: "#65d6a0" }}>
            {money(paidAmount)}
          </strong>
        </div>

        <div className="stat-card">
          <span>Pending</span>
          <strong style={{ color: "#e9bc68" }}>
            {money(pendingAmount)}
          </strong>
        </div>

        <div className="stat-card">
          <span>Unpaid</span>
          <strong style={{ color: "#ff7777" }}>
            {money(unpaidAmount)}
          </strong>
        </div>
      </div>

      {/* EDITOR PAYMENT BREAKDOWN */}

      <div style={{ marginTop: 30, marginBottom: 28 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 16,
          }}
        >
          <div>
            <h3 style={{ margin: 0 }}>Editor Payment Breakdown</h3>
            <p
              style={{
                color: "#898194",
                fontSize: 12,
                margin: "5px 0 0",
              }}
            >
              Payment totals based on your current filters
            </p>
          </div>

          <select
            value={editorSortBy}
            onChange={(e) => setEditorSortBy(e.target.value)}
            style={selectStyle}
          >
            <option value="outstanding">Highest Outstanding</option>
            <option value="paid">Highest Paid</option>
            <option value="total">Highest Total Amount</option>
            <option value="videos">Most Videos</option>
            <option value="username">Username A to Z</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Editor</th>
                <th>PayPal Email</th>
                <th>Videos</th>
                <th>Paid</th>
                <th>Pending</th>
                <th>Unpaid</th>
                <th>Total Amount</th>
                <th>Outstanding</th>
              </tr>
            </thead>

            <tbody>
              {sortedEditors.map((item) => {
                const outstanding =
                  item.pendingAmount + item.unpaidAmount;

                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.username}</strong>
                    </td>

                    <td>{item.paypal_email || "—"}</td>

                    <td>{item.totalVideos}</td>

                    <td>
                      <span style={{ color: "#65d6a0" }}>
                        {money(item.paidAmount)}
                      </span>
                      <div
                        style={{
                          color: "#898194",
                          fontSize: 11,
                          marginTop: 4,
                        }}
                      >
                        {item.paidVideos} videos
                      </div>
                    </td>

                    <td>
                      <span style={{ color: "#e9bc68" }}>
                        {money(item.pendingAmount)}
                      </span>
                      <div
                        style={{
                          color: "#898194",
                          fontSize: 11,
                          marginTop: 4,
                        }}
                      >
                        {item.pendingVideos} videos
                      </div>
                    </td>

                    <td>
                      <span style={{ color: "#ff7777" }}>
                        {money(item.unpaidAmount)}
                      </span>
                      <div
                        style={{
                          color: "#898194",
                          fontSize: 11,
                          marginTop: 4,
                        }}
                      >
                        {item.unpaidVideos} videos
                      </div>
                    </td>

                    <td>
                      <strong>{money(item.totalAmount)}</strong>
                    </td>

                    <td>
                      <strong
                        style={{
                          color: outstanding > 0
                            ? "#ff7777"
                            : "#65d6a0",
                        }}
                      >
                        {money(outstanding)}
                      </strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!sortedEditors.length && (
            <Empty text="No editor payment records found." />
          )}
        </div>
      </div>

      {/* RESULTS COUNT */}

      <div
        style={{
          color: "#898194",
          fontSize: 13,
          marginBottom: 12,
        }}
      >
        Showing {rows.length} of {submissions.length} payment records
      </div>

      {/* PAYMENTS TABLE */}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Editor</th>
              <th>PayPal email</th>
              <th>Order</th>
              <th>Video</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Payment Date</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((item) => {
              const order = getOrder(item.order_id);
              const page = order ? getPage(order.page_id) : null;

              const paymentDate = item.paid_at
                ? new Date(item.paid_at).toLocaleDateString()
                : "—";

              return (
                <tr key={item.id}>
                  <td>{page?.username || "—"}</td>

                  <td>{page?.paypal_email || "—"}</td>

                  <td>{order?.name || "Deleted order"}</td>

                  <td>
                    <a
                      href={item.video_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open video ↗
                    </a>
                  </td>

                  <td>{money(item.rate)}</td>

                  <td>
                    <Status value={item.payment_status} />
                  </td>

                  <td>{paymentDate}</td>

                  <td>
                    {isAdmin ? (
                      <select
                        value={item.payment_status}
                        onChange={(e) =>
                          updatePayment(item.id, e.target.value)
                        }
                      >
                        <option value="unpaid">Unpaid</option>
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                      </select>
                    ) : item.payment_status !== "paid" ? (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => updatePayment(item.id, "paid")}
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span style={{ color: "#65d6a0" }}>
                        Completed
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!rows.length && (
          <Empty text="No payment records found. Try changing your filters." />
        )}
      </div>
    </>
  );
}
