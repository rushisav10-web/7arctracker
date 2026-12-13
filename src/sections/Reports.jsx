
import { useState } from "react";
import { PerformanceTable } from "../components/Shared";

export default function Reports({
  submissions,
  orders,
  songs,
  pages,
  reportPeriod,
  setReportPeriod,
  money,
  number,
}) {
  const [rankingBy, setRankingBy] = useState("views");

  const now = new Date();

  const isWithinPeriod = (date) => {
    if (reportPeriod === "all") return true;
    if (!date) return false;

    const days = Number(reportPeriod);
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - days);

    return new Date(date) >= cutoff;
  };

  const filteredSubmissions = submissions.filter((item) =>
    isWithinPeriod(item.created_at)
  );

  // --------------------------------
  // CSV EXPORT
  // --------------------------------

  const downloadCSV = (filename, rows) => {
    if (!rows.length) {
      alert("No data available to export.");
      return;
    }

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = Object.keys(rows[0]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        headers.map((header) => escapeCSV(row[header])).join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const exportSubmissions = () => {
    const rows = filteredSubmissions.map((item) => {
      const order = orders.find((o) => o.id === item.order_id);
      const song = songs.find((s) => s.id === order?.song_id);
      const page = pages.find((p) => p.id === order?.page_id);

      return {
        Campaign: order?.name || "",
        Song: song?.name || "",
        Editor: page?.username || "",
        "Video URL": item.video_url || "",
        Views: Number(item.views || 0),
        Likes: Number(item.likes || 0),
        Rate: Number(item.rate || 0),
        "Submission Date": item.created_at || "",
        Notes: item.notes || "",
      };
    });

    downloadCSV("7arcmedia-submissions.csv", rows);
  };

  const exportBudgets = () => {
    const rows = campaignBudgetRows.map((item) => ({
      Campaign: item.name || "",
      Budget: item.budget,
      Spent: item.spent,
      Remaining: item.remaining,
      "Budget Used (%)":
        item.budget > 0
          ? Number(((item.spent / item.budget) * 100).toFixed(2))
          : "",
      Status: item.overBudget ? "Over Budget" : "Within Budget",
    }));

    downloadCSV("7arcmedia-campaign-budgets.csv", rows);
  };

  const exportPayments = () => {
    const rows = filteredOrders.map((order) => {
      const page = pages.find((p) => p.id === order.page_id);
      const amount =
        Number(order.rate_per_video || 0) *
        Number(order.expected_videos || 0);

      return {
        Campaign: order.name || "",
        Editor: page?.username || "",
        "PayPal Email": page?.paypal_email || "",
        "Expected Videos": Number(order.expected_videos || 0),
        "Rate Per Video": Number(order.rate_per_video || 0),
        "Order Total": amount,
        "Payment Status": order.payment_status || "unpaid",
        "Payment Date": order.paid_at || "",
      };
    });

    downloadCSV("7arcmedia-order-payments.csv", rows);
  };

  // --------------------------------
  // PERFORMANCE CALCULATIONS
  // --------------------------------

  const totalVideos = filteredSubmissions.length;

  const totalViews = filteredSubmissions.reduce(
    (sum, item) => sum + Number(item.views || 0),
    0
  );

  const totalLikes = filteredSubmissions.reduce(
    (sum, item) => sum + Number(item.likes || 0),
    0
  );

  const totalSpend = filteredSubmissions.reduce(
    (sum, item) => sum + Number(item.rate || 0),
    0
  );

  const engagementRate = totalViews
    ? ((totalLikes / totalViews) * 100).toFixed(2)
    : "0.00";

  // --------------------------------
  // ORDER LEVEL PAYMENT CALCULATIONS
  // --------------------------------

  const filteredOrders = orders.filter((order) => {
    const relevantDate =
      order.payment_status === "paid"
        ? order.paid_at
        : order.created_at;

    return isWithinPeriod(relevantDate);
  });

  const getOrderAmount = (order) =>
    Number(order.rate_per_video || 0) *
    Number(order.expected_videos || 0);

  const paidTotal = filteredOrders
    .filter((order) => order.payment_status === "paid")
    .reduce((sum, order) => sum + getOrderAmount(order), 0);

  const unpaidTotal = filteredOrders
    .filter((order) => order.payment_status !== "paid")
    .reduce((sum, order) => sum + getOrderAmount(order), 0);

  // --------------------------------
  // CAMPAIGN BUDGET CALCULATIONS
  // --------------------------------

  const totalBudget = orders.reduce(
    (sum, item) => sum + Number(item.budget || 0),
    0
  );

  const lifetimeSpend = submissions.reduce(
    (sum, item) => sum + Number(item.rate || 0),
    0
  );

  const remainingBudget = totalBudget - lifetimeSpend;

  const overBudgetCampaigns = orders.filter((order) => {
    const budget = Number(order.budget || 0);

    const spent = submissions
      .filter((sub) => sub.order_id === order.id)
      .reduce((sum, sub) => sum + Number(sub.rate || 0), 0);

    return budget > 0 && spent > budget;
  }).length;

  const campaignBudgetRows = orders
    .map((order) => {
      const budget = Number(order.budget || 0);

      const spent = submissions
        .filter((sub) => sub.order_id === order.id)
        .reduce((sum, sub) => sum + Number(sub.rate || 0), 0);

      const remaining = budget - spent;

      const progress =
        budget > 0
          ? Math.min((spent / budget) * 100, 100)
          : 0;

      return {
        ...order,
        budget,
        spent,
        remaining,
        progress,
        overBudget: remaining < 0,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  // --------------------------------
  // PERFORMANCE TABLE DATA
  // --------------------------------

  const getPerformance = (items, getName) => {
    return items
      .map((entry) => {
        const related = filteredSubmissions.filter(
          (sub) => getName(sub) === entry.id
        );

        const views = related.reduce(
          (sum, sub) => sum + Number(sub.views || 0),
          0
        );

        const likes = related.reduce(
          (sum, sub) => sum + Number(sub.likes || 0),
          0
        );

        const spend = related.reduce(
          (sum, sub) => sum + Number(sub.rate || 0),
          0
        );

        return {
          name: entry.name || entry.username,
          videos: related.length,
          views,
          likes,
          spend,
          engagement: views
            ? Number(((likes / views) * 100).toFixed(2))
            : 0,
        };
      })
      .filter((row) => row.videos > 0);
  };

  const songPerformance = getPerformance(
    songs,
    (sub) => orders.find((o) => o.id === sub.order_id)?.song_id
  );

  const pagePerformance = getPerformance(
    pages,
    (sub) => {
      const order = orders.find((o) => o.id === sub.order_id);
      return order?.page_id;
    }
  );

  const orderPerformance = getPerformance(
    orders,
    (sub) => sub.order_id
  );

  // --------------------------------
  // TOP PERFORMANCE RANKINGS
  // --------------------------------

  const topCampaigns = [...orderPerformance]
    .sort((a, b) => b[rankingBy] - a[rankingBy])
    .slice(0, 5);

  const topEditors = [...pagePerformance]
    .sort((a, b) => b[rankingBy] - a[rankingBy])
    .slice(0, 5);

  const topSongs = [...songPerformance]
    .sort((a, b) => b[rankingBy] - a[rankingBy])
    .slice(0, 5);

  const renderRanking = (title, rows) => (
    <div style={{ marginBottom: 28 }}>
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          <p>Top five based on your selected metric</p>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Videos</th>
              <th>Views</th>
              <th>Likes</th>
              <th>Engagement</th>
              <th>Spend</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((item, index) => (
              <tr key={item.name}>
                <td>
                  <strong>#{index + 1}</strong>
                </td>

                <td>
                  <strong>{item.name}</strong>
                </td>

                <td>{number(item.videos)}</td>
                <td>{number(item.views)}</td>
                <td>{number(item.likes)}</td>
                <td>{item.engagement}%</td>
                <td>{money(item.spend)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!rows.length && (
          <div
            style={{
              padding: 25,
              textAlign: "center",
              color: "#898194",
            }}
          >
            No performance data available yet.
          </div>
        )}
      </div>
    </div>
  );

  // --------------------------------
  // UI
  // --------------------------------

  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Reports & Analytics</h2>
          <p>Track campaign performance and spending</p>
        </div>

        <select
          value={reportPeriod}
          onChange={(e) => setReportPeriod(e.target.value)}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="all">All time</option>
        </select>
      </div>

      {/* EXPORT BUTTONS */}

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 24,
        }}
      >
        <button
          type="button"
          className="primary-button"
          onClick={exportSubmissions}
        >
          Export Submissions CSV
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={exportBudgets}
        >
          Export Campaign Budgets CSV
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={exportPayments}
        >
          Export Order Payments CSV
        </button>
      </div>

      {/* PERFORMANCE OVERVIEW */}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Videos</span>
          <strong>{number(totalVideos)}</strong>
        </div>

        <div className="stat-card">
          <span>Total Views</span>
          <strong>{number(totalViews)}</strong>
        </div>

        <div className="stat-card">
          <span>Total Likes</span>
          <strong>{number(totalLikes)}</strong>
        </div>

        <div className="stat-card">
          <span>Total Spending</span>
          <strong>{money(totalSpend)}</strong>
        </div>

        <div className="stat-card">
          <span>Average Views / Video</span>
          <strong>
            {number(totalVideos ? Math.round(totalViews / totalVideos) : 0)}
          </strong>
        </div>

        <div className="stat-card">
          <span>Engagement Rate</span>
          <strong>{engagementRate}%</strong>
        </div>
      </div>

      {/* TOP PERFORMANCE RANKINGS */}

      <div className="section-heading">
        <div>
          <h2>Top Performers</h2>
          <p>Compare your best songs, editors and campaigns</p>
        </div>

        <select
          value={rankingBy}
          onChange={(e) => setRankingBy(e.target.value)}
        >
          <option value="views">Rank by views</option>
          <option value="likes">Rank by likes</option>
          <option value="engagement">Rank by engagement</option>
          <option value="videos">Rank by videos</option>
        </select>
      </div>

      {renderRanking("Top Campaigns", topCampaigns)}
      {renderRanking("Top Editors", topEditors)}
      {renderRanking("Top Songs", topSongs)}

      {/* CAMPAIGN BUDGET OVERVIEW */}

      <div className="section-heading">
        <div>
          <h2>Campaign Budget Overview</h2>
          <p>All-time budget allocation and spending</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Campaign Budget</span>
          <strong>{money(totalBudget)}</strong>
        </div>

        <div className="stat-card">
          <span>Total Budget Spent</span>
          <strong>{money(lifetimeSpend)}</strong>
        </div>

        <div className="stat-card">
          <span>Remaining Budget</span>
          <strong
            style={{
              color: remainingBudget < 0 ? "#ff7777" : "#b99aff",
            }}
          >
            {money(remainingBudget)}
          </strong>
        </div>

        <div className="stat-card">
          <span>Over Budget Campaigns</span>
          <strong
            style={{
              color: overBudgetCampaigns > 0 ? "#ff7777" : "inherit",
            }}
          >
            {number(overBudgetCampaigns)}
          </strong>
        </div>
      </div>

      {/* CAMPAIGN BUDGET TABLE */}

      <div className="section-heading">
        <div>
          <h2>Campaign Budget Breakdown</h2>
          <p>Compare allocated budgets against actual spending</p>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Budget</th>
              <th>Spent</th>
              <th>Remaining</th>
              <th>Budget Used</th>
            </tr>
          </thead>

          <tbody>
            {campaignBudgetRows.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                </td>

                <td>{money(item.budget)}</td>
                <td>{money(item.spent)}</td>

                <td>
                  <span
                    style={{
                      color: item.overBudget ? "#ff7777" : "#b99aff",
                      fontWeight: 600,
                    }}
                  >
                    {money(item.remaining)}
                  </span>

                  {item.overBudget && (
                    <div
                      style={{
                        color: "#ff7777",
                        fontSize: 10,
                        marginTop: 4,
                      }}
                    >
                      Over budget
                    </div>
                  )}
                </td>

                <td>
                  <div style={{ minWidth: 120 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 11,
                        marginBottom: 7,
                      }}
                    >
                      <strong>
                        {item.budget > 0
                          ? `${Math.round((item.spent / item.budget) * 100)}%`
                          : "—"}
                      </strong>

                      <span style={{ color: "#898194" }}>
                        {item.budget > 0 ? "Used" : "No budget"}
                      </span>
                    </div>

                    <div
                      style={{
                        height: 6,
                        width: "100%",
                        background: "#30283c",
                        borderRadius: 20,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${item.progress}%`,
                          background: item.overBudget ? "#ef6464" : "#9b6be8",
                          borderRadius: 20,
                        }}
                      />
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!campaignBudgetRows.length && (
          <div
            style={{
              padding: 30,
              textAlign: "center",
              color: "#898194",
            }}
          >
            No campaigns available yet.
          </div>
        )}
      </div>

      {/* ORDER LEVEL PAYMENT BREAKDOWN */}

      <div className="section-heading">
        <div>
          <h2>Payment Breakdown</h2>
          <p>Order payment totals for the selected period</p>
        </div>
      </div>

      <div className="payment-summary">
        <div className="payment-box paid">
          <span>Paid</span>
          <strong>{money(paidTotal)}</strong>
        </div>

        <div className="payment-box unpaid">
          <span>Unpaid</span>
          <strong>{money(unpaidTotal)}</strong>
        </div>
      </div>

      {/* PERFORMANCE TABLES */}

      <PerformanceTable
        title="Performance by Song"
        description="See which songs generated the most activity"
        rows={songPerformance}
        money={money}
        number={number}
      />

      <PerformanceTable
        title="Performance by Page / Editor"
        description="Compare video performance across your editors"
        rows={pagePerformance}
        money={money}
        number={number}
      />

      <PerformanceTable
        title="Performance by Campaign"
        description="Compare results across your orders"
        rows={orderPerformance}
        money={money}
        number={number}
      />
    </>
  );
}
