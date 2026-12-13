
import { useMemo, useState } from "react";
import { Empty, Status } from "../components/Shared";
import {
  Wallet,
  CheckCircle2,
  Clock,
  Users,
  Video,
  ExternalLink,
  RotateCcw,
} from "lucide-react";

export default function Payments({
  orders = [],
  search = "",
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

  const query = String(search).toLowerCase().trim();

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

  return (
    <div className="payments-page">
      <div className="payments-overview-grid">
        <div className="payments-stat-card">
          <div className="payments-stat-icon purple">
            <Wallet size={19} />
          </div>
          <div>
            <span>Total order payments</span>
            <strong>{money(totalAmount)}</strong>
            <small>{rows.length} orders</small>
          </div>
        </div>

        <div className="payments-stat-card">
          <div className="payments-stat-icon green">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <span>Total paid</span>
            <strong className="payment-paid-text">
              {money(paidAmount)}
            </strong>
            <small>{paidOrders} orders</small>
          </div>
        </div>

        <div className="payments-stat-card">
          <div className="payments-stat-icon gold">
            <Clock size={19} />
          </div>
          <div>
            <span>Total outstanding</span>
            <strong className="payment-pending-text">
              {money(unpaidAmount)}
            </strong>
            <small>{unpaidOrders} orders</small>
          </div>
        </div>
      </div>

      <div className="payments-filter-panel">
        <div className="payments-filter-heading">
          <div>
            <h3>Payment filters</h3>
            <p>Find and organize order payments</p>
          </div>

          <button
            type="button"
            className="payments-reset-button"
            onClick={resetFilters}
          >
            <RotateCcw size={13} />
            Reset filters
          </button>
        </div>

        <div className="payments-filter-controls">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All payments</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>

          <select
            value={editorFilter}
            onChange={(e) => setEditorFilter(e.target.value)}
          >
            <option value="all">All editors</option>
            {editors.map((item) => (
              <option key={item.id} value={item.id}>
                {item.username}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount">Highest amount</option>
            <option value="payment-date">Latest payment date</option>
          </select>
        </div>
      </div>

      <div className="payments-section-heading">
        <div>
          <h3>Editor payment breakdown</h3>
          <p>Payment totals for editors based on current filters</p>
        </div>

        <select
          value={editorSortBy}
          onChange={(e) => setEditorSortBy(e.target.value)}
        >
          <option value="outstanding">Highest outstanding</option>
          <option value="paid">Highest paid</option>
          <option value="total">Highest total amount</option>
          <option value="orders">Most orders</option>
          <option value="username">Username A to Z</option>
        </select>
      </div>

      <div className="payments-table-panel">
        <div className="table-wrap">
          <table className="payments-table">
            <thead>
              <tr>
                <th>Editor</th>
                <th>PayPal email</th>
                <th>Orders</th>
                <th>Videos</th>
                <th>Paid</th>
                <th>Unpaid</th>
                <th>Total amount</th>
                <th>Outstanding</th>
              </tr>
            </thead>

            <tbody>
              {sortedEditors.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="payment-editor-cell">
                      <div className="payment-editor-avatar">
                        {(item.username || "?").charAt(0).toUpperCase()}
                      </div>
                      <strong>{item.username}</strong>
                    </div>
                  </td>

                  <td>{item.paypal_email || "—"}</td>

                  <td>{item.totalOrders}</td>

                  <td>{item.totalVideos}</td>

                  <td>
                    <strong className="payment-paid-text">
                      {money(item.paidAmount)}
                    </strong>
                    <small className="payment-cell-subtext">
                      {item.paidOrders} orders
                    </small>
                  </td>

                  <td>
                    <strong className="payment-pending-text">
                      {money(item.unpaidAmount)}
                    </strong>
                    <small className="payment-cell-subtext">
                      {item.unpaidOrders} orders
                    </small>
                  </td>

                  <td>
                    <strong>{money(item.totalAmount)}</strong>
                  </td>

                  <td>
                    <strong
                      className={
                        item.unpaidAmount > 0
                          ? "payment-pending-text"
                          : "payment-paid-text"
                      }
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

      <div className="payments-orders-heading">
        <div>
          <h3>Order payment history</h3>
          <p>
            Showing {rows.length} of {orders.length} orders
          </p>
        </div>
        <div className="payments-order-count">
          <Users size={14} />
          {rows.length} records
        </div>
      </div>

      <div className="payments-table-panel">
        <div className="table-wrap">
          <table className="payments-table order-payments-table">
            <thead>
              <tr>
                <th>Editor</th>
                <th>PayPal email</th>
                <th>Order</th>
                <th>Videos</th>
                <th>Rate / video</th>
                <th>Total payment</th>
                <th>Status</th>
                <th>Payment date</th>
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
                    <td>
                      <strong>{page?.username || "—"}</strong>
                    </td>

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
                        <span className="payment-completed-label">
                          <CheckCircle2 size={14} />
                          Paid
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="payment-mark-paid-button"
                          onClick={() => updateOrderPayment(order.id)}
                        >
                          Mark paid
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
      </div>
    </div>
  );
}
