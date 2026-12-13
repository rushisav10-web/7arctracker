
import { useMemo, useState } from "react";
import { Actions, Empty } from "../components/Shared";

export default function Pages({
  pages,
  orders,
  submissions,
  search,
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

  const query = search.toLowerCase().trim();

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

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
          marginBottom: 18,
        }}
      >
        <div>
          <strong>{number(rows.length)} Editors</strong>
          <span style={{ color: "#999", marginLeft: 8 }}>
            found
          </span>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid var(--border-color, #30283f)",
            background: "var(--card-bg, #151221)",
            color: "inherit",
            cursor: "pointer",
          }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="username">Username A to Z</option>
          <option value="campaigns">Most campaigns</option>
          <option value="videos">Most videos</option>
          <option value="paid">Highest amount paid</option>
          <option value="outstanding">Highest outstanding</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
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
                  <strong>{item.username}</strong>
                </td>

                <td>
                  {item.page_url ? (
                    <a
                      href={item.page_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open page ↗
                    </a>
                  ) : (
                    "—"
                  )}
                </td>

                <td>{item.paypal_email || "—"}</td>

                <td>{number(item.campaignCount)}</td>

                <td>{number(item.videoCount)}</td>

                <td>
                  <span style={{ color: "#4ade80" }}>
                    {money(item.paid)}
                  </span>
                </td>

                <td>
                  <span
                    style={{
                      color:
                        item.outstanding > 0
                          ? "#fbbf24"
                          : "inherit",
                    }}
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
  );
}
