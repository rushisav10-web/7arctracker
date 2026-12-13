
import { useMemo, useState } from "react";
import { Actions, Empty } from "../components/Shared";
import {
  Users,
  ClipboardList,
  Video,
  Wallet,
  Clock,
  ExternalLink,
  Mail,
} from "lucide-react";

export default function Pages({
  pages = [],
  orders = [],
  submissions = [],
  search = "",
  openModal,
  deleteRecord,
  money,
  number,
  isAdmin = false,
}) {
  const [sortBy, setSortBy] = useState("newest");

  const editorStats = useMemo(() => {
    return pages.map((page) => {
      const editorOrders = orders.filter(
        (order) => order.page_id === page.id
      );

      const orderIds = new Set(
        editorOrders.map((order) => order.id)
      );

      const editorSubmissions = submissions.filter(
        (submission) => orderIds.has(submission.order_id)
      );

      const paid = editorOrders
        .filter((order) => order.payment_status === "paid")
        .reduce(
          (sum, order) =>
            sum +
            Number(order.rate_per_video || 0) *
              Number(order.expected_videos || 0),
          0
        );

      const outstanding = editorOrders
        .filter((order) => order.payment_status !== "paid")
        .reduce(
          (sum, order) =>
            sum +
            Number(order.rate_per_video || 0) *
              Number(order.expected_videos || 0),
          0
        );

      return {
        ...page,
        campaignCount: editorOrders.length,
        videoCount: editorSubmissions.length,
        paid,
        outstanding,
      };
    });
  }, [pages, orders, submissions]);

  const query = String(search).toLowerCase().trim();

  const filteredRows = editorStats.filter((item) =>
    [
      item.username,
      item.page_url,
      item.paypal_email,
      item.notes,
      item.campaignCount,
      item.videoCount,
      item.paid,
      item.outstanding,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    )
  );

  const rows = [...filteredRows].sort((a, b) => {
    switch (sortBy) {
      case "oldest":
        return new Date(a.created_at || 0) - new Date(b.created_at || 0);

      case "username":
        return String(a.username || "").localeCompare(
          String(b.username || "")
        );

      case "campaigns":
        return b.campaignCount - a.campaignCount;

      case "videos":
        return b.videoCount - a.videoCount;

      case "paid":
        return b.paid - a.paid;

      case "outstanding":
        return b.outstanding - a.outstanding;

      case "newest":
      default:
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    }
  });

  const totalCampaigns = editorStats.reduce(
    (sum, item) => sum + item.campaignCount,
    0
  );

  const totalVideos = editorStats.reduce(
    (sum, item) => sum + item.videoCount,
    0
  );

  const totalPaid = editorStats.reduce(
    (sum, item) => sum + item.paid,
    0
  );

  const totalOutstanding = editorStats.reduce(
    (sum, item) => sum + item.outstanding,
    0
  );

  return (
    <div className="pages-page">
      <div className="pages-overview-grid">
        <div className="pages-stat-card">
          <div className="pages-stat-icon purple">
            <Users size={18} />
          </div>
          <div>
            <span>Total editors</span>
            <strong>{number(pages.length)}</strong>
          </div>
        </div>

        <div className="pages-stat-card">
          <div className="pages-stat-icon blue">
            <ClipboardList size={18} />
          </div>
          <div>
            <span>Total campaigns</span>
            <strong>{number(totalCampaigns)}</strong>
          </div>
        </div>

        <div className="pages-stat-card">
          <div className="pages-stat-icon green">
            <Video size={18} />
          </div>
          <div>
            <span>Videos submitted</span>
            <strong>{number(totalVideos)}</strong>
          </div>
        </div>

        <div className="pages-stat-card">
          <div className="pages-stat-icon gold">
            <Wallet size={18} />
          </div>
          <div>
            <span>Total paid</span>
            <strong>{money(totalPaid)}</strong>
          </div>
        </div>
      </div>

      <div className="pages-payment-summary">
        <div className="pages-payment-item">
          <div className="pages-payment-icon paid">
            <Wallet size={16} />
          </div>
          <div>
            <span>Total paid to editors</span>
            <strong className="paid-text">{money(totalPaid)}</strong>
          </div>
        </div>

        <div className="pages-payment-divider" />

        <div className="pages-payment-item">
          <div className="pages-payment-icon pending">
            <Clock size={16} />
          </div>
          <div>
            <span>Outstanding payments</span>
            <strong className="pending-text">
              {money(totalOutstanding)}
            </strong>
          </div>
        </div>
      </div>

      <div className="pages-toolbar">
        <div>
          <h3>Editors directory</h3>
          <p>
            Showing <strong>{number(rows.length)}</strong> of{" "}
            {number(pages.length)} editors
          </p>
        </div>

        <label className="pages-sort-control">
          <span>Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="username">Username A to Z</option>
            <option value="campaigns">Most campaigns</option>
            <option value="videos">Most videos</option>
            <option value="paid">Highest amount paid</option>
            <option value="outstanding">Highest outstanding</option>
          </select>
        </label>
      </div>

      <div className="pages-table-panel">
        <div className="table-wrap">
          <table className="pages-table">
            <thead>
              <tr>
                <th>Page / Editor</th>
                <th>Page link</th>
                <th>PayPal email</th>
                <th>Campaigns</th>
                <th>Videos</th>
                <th>Paid</th>
                <th>Outstanding</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="pages-editor-cell">
                      <div className="pages-editor-avatar">
                        {(item.username || "?").charAt(0).toUpperCase()}
                      </div>
                      <strong>{item.username || "Unnamed editor"}</strong>
                    </div>
                  </td>

                  <td>
                    {item.page_url ? (
                      <a
                        href={item.page_url}
                        target="_blank"
                        rel="noreferrer"
                        className="pages-link"
                      >
                        Open page
                        <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="pages-muted">No link</span>
                    )}
                  </td>

                  <td>
                    {item.paypal_email ? (
                      <span className="pages-email">
                        <Mail size={13} />
                        {item.paypal_email}
                      </span>
                    ) : (
                      <span className="pages-muted">Not added</span>
                    )}
                  </td>

                  <td>
                    <span className="pages-number">
                      {number(item.campaignCount)}
                    </span>
                  </td>

                  <td>
                    <span className="pages-number">
                      {number(item.videoCount)}
                    </span>
                  </td>

                  <td>
                    <span className="pages-money paid-text">
                      {money(item.paid)}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`pages-money ${
                        item.outstanding > 0
                          ? "pending-text"
                          : "neutral-text"
                      }`}
                    >
                      {money(item.outstanding)}
                    </span>
                  </td>

                  {isAdmin && (
                    <td>
                      <Actions
                        edit={() => openModal("pages", item)}
                        remove={() => deleteRecord("pages", item.id)}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {!rows.length && (
            <Empty text="No pages found. Add your first page or editor." />
          )}
        </div>
      </div>
    </div>
  );
}
