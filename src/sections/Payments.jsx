
import { useMemo, useState } from "react";
import { Empty, Status } from "../components/Shared";

export default function Payments({
  orders,
  search,
  getPage,
  updateOrderPayment,
  money,
  isAdmin = false,
  isManager = false,
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [editorFilter, setEditorFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [editorSortBy, setEditorSortBy] = useState("outstanding");

  const query = search.toLowerCase().trim();

  const getOrderAmount = (order) =>
    Number(order.rate_per_video || 0) *
    Number(order.expected_videos || 0);

  const editors = [
    ...new Map(
      orders
        .map((order) => getPage(order.page_id))
        .filter(Boolean)
        .map((page) => [page.id, page])
    ).values(),
  ];

  let rows = orders.filter((order) => {
    const page = getPage(order.page_id);

    const matchesSearch = [
      order.name,
      order.payment_status,
      order.paid_at,
      page?.username,
      page?.paypal_email,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    );

    const matchesStatus =
      statusFilter === "all" ||
      order.payment_status === statusFilter;

    const matchesEditor =
      editorFilter === "all" ||
      order.page_id === editorFilter;

    return matchesSearch && matchesStatus && matchesEditor;
  });

  rows = [...rows].sort((a, b) => {
    if (sortBy === "amount") {
      return getOrderAmount(b) - getOrderAmount(a);
    }

    if (sortBy === "oldest") {
      return (
        new Date(a.created_at || 0) -
        new Date(b.created_at || 0)
      );
    }

    if (sortBy === "payment-date") {
      return (
        new Date(b.paid_at || 0) -
        new Date(a.paid_at || 0)
      );
    }

    return (
      new Date(b.created_at || 0) -
      new Date(a.created_at || 0)
    );
  });

  const totalAmount = rows.reduce(
    (sum, order) => sum + getOrderAmount(order),
    0
  );

  const paidAmount = rows
    .filter((order) => order.payment_status === "paid")
    .reduce((sum, order) => sum + getOrderAmount(order), 0);

  const unpaidAmount = rows
    .filter((order) => order.payment_status !== "paid")
    .reduce((sum, order) => sum + getOrderAmount(order), 0);

  const paidOrders = rows.filter(
    (order) => order.payment_status === "paid"
  ).length;

  const unpaidOrders = rows.length - paidOrders;

  const editorStats = useMemo(() => {
    const grouped = new Map();

    rows.forEach((order) => {
      const page = getPage(order.page_id);
      const editorId = page?.id || "unknown";
      const amount = getOrderAmount(order);

      if (!grouped.has(editorId)) {
        grouped.set(editorId, {
          id: editorId,
          username: page?.username || "Unknown editor",
          paypal_email: page?.paypal_email || "",
          totalOrders: 0,
          paidOrders: 0,
          unpaidOrders: 0,
          totalVideos: 0,
          totalAmount: 0,
          paidAmount: 0,
          unpaidAmount: 0,
        });
      }

      const stats = grouped.get(editorId);

      stats.totalOrders += 1;
      stats.totalVideos += Number(order.expected_videos || 0);
      stats.totalAmount += amount;

      if (order.payment_status === "paid") {
        stats.paidOrders += 1;
        stats.paidAmount += amount;
      } else {
        stats.unpaidOrders += 1;
        stats.unpaidAmount += amount;
      }
    });

    return Array.from(grouped.values());
  }, [rows, getPage]);

  const sortedEditors = [...editorStats].sort((a, b) => {
    switch (editorSortBy) {
      case "paid":
        return b.paidAmount - a.paidAmount;

      case "total":
        return b.totalAmount - a.totalAmount;

      case "orders":
        return b.totalOrders - a.totalOrders;

      case "username":
        return a.username.localeCompare(b.username);

      case "outstanding":
      default:
        return b.unpaidAmount - a.unpaidAmount;
    }
  });

  const resetFilters = () => {
    setStatusFilter("all");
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
          <option value="unpaid">Unpaid</option>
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
          <span>Total Order Payments</span>
          <strong>{money(totalAmount)}</strong>
          <small>{rows.length} orders</small>
        </div>

        <div className="stat-card">
          <span>Paid</span>
          <strong style={{ color: "#65d6a0" }}>
            {money(paidAmount)}
          </strong>
          <small>{paidOrders} orders</small>
        </div>

        <div className="stat-card">
          <span>Unpaid</span>
          <strong style={{ color: "#ff7777" }}>
            {money(unpaidAmount)}
          </strong>
          <small>{unpaidOrders} orders</small>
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
            <h3 style={{ margin: 0 }}>
              Editor Payment Breakdown
            </h3>

            <p
              style={{
                color: "#898194",
                fontSize: 12,
                margin: "5px 0 0",
              }}
            >
              Order payment totals based on current filters
            </p>
          </div>

          <select
            value={editorSortBy}
            onChange={(e) => setEditorSortBy(e.target.value)}
            style={selectStyle}
          >
            <option value="outstanding">
              Highest Outstanding
            </option>
            <option value="paid">Highest Paid</option>
            <option value="total">Highest Total Amount</option>
            <option value="orders">Most Orders</option>
            <option value="username">Username A to Z</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Editor</th>
                <th>PayPal Email</th>
                <th>Orders</th>
                <th>Videos</th>
                <th>Paid</th>
                <th>Unpaid</th>
                <th>Total Amount</th>
                <th>Outstanding</th>
              </tr>
            </thead>

            <tbody>
              {sortedEditors.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.username}</strong>
                  </td>

                  <td>{item.paypal_email || "—"}</td>

                  <td>{item.totalOrders}</td>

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
                      {item.paidOrders} orders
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
                      {item.unpaidOrders} orders
                    </div>
                  </td>

                  <td>
                    <strong>{money(item.totalAmount)}</strong>
                  </td>

                  <td>
                    <strong
                      style={{
                        color:
                          item.unpaidAmount > 0
                            ? "#ff7777"
                            : "#65d6a0",
                      }}
                    >
                      {money(item.unpaidAmount)}
                    </strong>
                  </td>
                </tr>
              ))}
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
        Showing {rows.length} of {orders.length} orders
      </div>

      {/* ORDER PAYMENT TABLE */}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Editor</th>
              <th>PayPal Email</th>
              <th>Order</th>
              <th>Videos</th>
              <th>Rate / Video</th>
              <th>Total Payment</th>
              <th>Status</th>
              <th>Payment Date</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((order) => {
              const page = getPage(order.page_id);

              const paymentDate = order.paid_at
                ? new Date(order.paid_at).toLocaleDateString()
                : "—";

              const amount = getOrderAmount(order);

              return (
                <tr key={order.id}>
                  <td>{page?.username || "—"}</td>

                  <td>{page?.paypal_email || "—"}</td>

                  <td>
                    <strong>{order.name || "Unnamed order"}</strong>
                  </td>

                  <td>{order.expected_videos || 0}</td>

                  <td>{money(order.rate_per_video)}</td>

                  <td>
                    <strong>{money(amount)}</strong>
                  </td>

                  <td>
                    <Status value={order.payment_status || "unpaid"} />
                  </td>

                  <td>{paymentDate}</td>

                  <td>
                    {order.payment_status === "paid" ? (
                      <span style={{ color: "#65d6a0" }}>
                        Paid
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => updateOrderPayment(order.id)}
                      >
                        Mark Paid
                      </button>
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
