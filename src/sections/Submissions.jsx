
import { useMemo, useState } from "react";
import { Actions, Empty, Status } from "../components/Shared";

export default function Submissions({
  submissions,
  search,
  getOrder,
  getPage,
  openModal,
  deleteRecord,
  money,
  number,
  isAdmin = false,
}) {
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [editorFilter, setEditorFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const query = search.toLowerCase().trim();

  // AVAILABLE FILTER OPTIONS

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

  // FILTER SUBMISSIONS

  let rows = submissions.filter((item) => {
    const order = getOrder(item.order_id);
    const page = order ? getPage(order.page_id) : null;

    const matchesSearch = [
      item.video_url,
      item.payment_status,
      item.notes,
      item.views,
      item.likes,
      item.rate,
      order?.name,
      page?.username,
      page?.paypal_email,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    );

    const matchesCampaign =
      campaignFilter === "all" ||
      item.order_id === campaignFilter;

    const matchesEditor =
      editorFilter === "all" ||
      page?.id === editorFilter;

    const matchesPayment =
      paymentFilter === "all" ||
      item.payment_status === paymentFilter;

    return (
      matchesSearch &&
      matchesCampaign &&
      matchesEditor &&
      matchesPayment
    );
  });

  // PERFORMANCE SUMMARY

  const totalViews = rows.reduce(
    (sum, item) => sum + Number(item.views || 0),
    0
  );

  const totalLikes = rows.reduce(
    (sum, item) => sum + Number(item.likes || 0),
    0
  );

  const totalSpend = rows.reduce(
    (sum, item) => sum + Number(item.rate || 0),
    0
  );

  const averageViews = rows.length
    ? Math.round(totalViews / rows.length)
    : 0;

  const engagementRate = totalViews
    ? ((totalLikes / totalViews) * 100).toFixed(2)
    : "0.00";

  // SORT SUBMISSIONS

  rows = [...rows].sort((a, b) => {
    if (sortBy === "views") {
      return Number(b.views || 0) - Number(a.views || 0);
    }

    if (sortBy === "likes") {
      return Number(b.likes || 0) - Number(a.likes || 0);
    }

    if (sortBy === "rate") {
      return Number(b.rate || 0) - Number(a.rate || 0);
    }

    if (sortBy === "engagement") {
      const engagementA = Number(a.views || 0)
        ? Number(a.likes || 0) / Number(a.views || 0)
        : 0;

      const engagementB = Number(b.views || 0)
        ? Number(b.likes || 0) / Number(b.views || 0)
        : 0;

      return engagementB - engagementA;
    }

    if (sortBy === "oldest") {
      return new Date(a.created_at || 0) -
        new Date(b.created_at || 0);
    }

    return new Date(b.created_at || 0) -
      new Date(a.created_at || 0);
  });

  const resetFilters = () => {
    setCampaignFilter("all");
    setEditorFilter("all");
    setPaymentFilter("all");
    setSortBy("newest");
  };

  const selectStyle = {
    minWidth: 160,
    maxWidth: "100%",
  };

  const statCardStyle = {
    background: "#151221",
    border: "1px solid #30283c",
    borderRadius: 12,
    padding: 16,
    minWidth: 0,
  };

  const statLabelStyle = {
    color: "#898194",
    fontSize: 12,
    marginBottom: 9,
  };

  const statValueStyle = {
    fontSize: 22,
    fontWeight: 700,
    color: "#f7f4fc",
  };

  return (
    <>
      {/* PERFORMANCE SUMMARY */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
          marginBottom: 22,
        }}
      >
        <div style={statCardStyle}>
          <div style={statLabelStyle}>Total Views</div>
          <div style={statValueStyle}>
            {number(totalViews)}
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>Total Likes</div>
          <div style={statValueStyle}>
            {number(totalLikes)}
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>Average Views / Video</div>
          <div style={statValueStyle}>
            {number(averageViews)}
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>Engagement Rate</div>
          <div style={statValueStyle}>
            {engagementRate}%
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>Total Video Spend</div>
          <div style={statValueStyle}>
            {money(totalSpend)}
          </div>
        </div>
      </div>

      {/* FILTERS */}

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 18,
        }}
      >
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
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="unpaid">Unpaid</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={selectStyle}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="views">Highest Views</option>
          <option value="likes">Highest Likes</option>
          <option value="rate">Highest Rate</option>
          <option value="engagement">Highest Engagement</option>
        </select>

        <button
          type="button"
          className="secondary-button"
          onClick={resetFilters}
        >
          Reset Filters
        </button>
      </div>

      {/* RESULTS COUNT */}

      <div
        style={{
          color: "#898194",
          fontSize: 13,
          marginBottom: 12,
        }}
      >
        Showing {number(rows.length)} of {number(submissions.length)} submissions
      </div>

      {/* SUBMISSIONS TABLE */}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Video</th>
              <th>Order</th>
              <th>Page / Editor</th>
              <th>PayPal email</th>
              <th>Views</th>
              <th>Likes</th>
              <th>Engagement</th>
              <th>Rate</th>
              <th>Payment</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {rows.map((item) => {
              const order = getOrder(item.order_id);
              const page = order ? getPage(order.page_id) : null;

              const views = Number(item.views || 0);
              const likes = Number(item.likes || 0);

              const engagement = views
                ? ((likes / views) * 100).toFixed(2)
                : "0.00";

              return (
                <tr key={item.id}>
                  <td>
                    <a
                      href={item.video_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open video ↗
                    </a>
                  </td>

                  <td>{order?.name || "Deleted order"}</td>

                  <td>{page?.username || "—"}</td>

                  <td>{page?.paypal_email || "—"}</td>

                  <td>{number(views)}</td>

                  <td>{number(likes)}</td>

                  <td>
                    <span
                      style={{
                        color: "#b99aff",
                        fontWeight: 600,
                      }}
                    >
                      {engagement}%
                    </span>
                  </td>

                  <td>{money(item.rate)}</td>

                  <td>
                    <Status value={item.payment_status} />
                  </td>

                  {isAdmin && (
                    <td>
                      <Actions
                        edit={() => openModal("submissions", item)}
                        remove={() =>
                          deleteRecord("submissions", item.id)
                        }
                      />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {!rows.length && (
          <Empty text="No submissions found. Try changing your filters or add your first video." />
        )}
      </div>
    </>
  );
}
