
import { useState } from "react";
import { PerformanceTable } from "../components/Shared";
import {
  Download,
  Eye,
  Heart,
  Video,
  Wallet,
  TrendingUp,
  AlertTriangle,
  Trophy,
  BarChart3,
} from "lucide-react";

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

  // CSV EXPORT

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

  // PERFORMANCE CALCULATIONS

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

  // ORDER LEVEL PAYMENT CALCULATIONS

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

  // CAMPAIGN BUDGET CALCULATIONS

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

  // PERFORMANCE TABLE DATA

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

  // TOP PERFORMANCE RANKINGS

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
    <div className="reports-ranking-section">
      <div className="reports-section-heading">
        <div>
          <h3>{title}</h3>
          <p>Top five based on your selected metric</p>
        </div>
        <Trophy size={17} />
      </div>

      <div className="reports-table-panel">
        <div className="table-wrap">
          <table className="reports-table">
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
                    <span className={`reports-rank rank-${index + 1}`}>
                      #{index + 1}
                    </span>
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
            <div className="reports-empty">
              No performance data available yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <div className="reports-title-row">
            <div className="reports-title-icon">
              <BarChart3 size={20} />
            </div>
            <div>
              <h2>Reports & Analytics</h2>
              <p>Track campaign performance and spending</p>
            </div>
          </div>
        </div>

        <label className="reports-period-control">
          <span>Reporting period</span>
          <select
            value={reportPeriod}
            onChange={(e) => setReportPeriod(e.target.value)}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </label>
      </div>

      <div className="reports-export-panel">
        <div>
          <h3>Export reports</h3>
          <p>Download your campaign data as CSV files</p>
        </div>

        <div className="reports-export-actions">
          <button
            type="button"
            className="reports-export-primary"
            onClick={exportSubmissions}
          >
            <Download size={14} />
            Submissions
          </button>

          <button
            type="button"
            className="reports-export-secondary"
            onClick={exportBudgets}
          >
            <Download size={14} />
            Campaign budgets
          </button>

          <button
            type="button"
            className="reports-export-secondary"
            onClick={exportPayments}
          >
            <Download size={14} />
            Order payments
          </button>
        </div>
      </div>

      <div className="reports-section-heading">
        <div>
          <h3>Performance overview</h3>
          <p>Results for the selected reporting period</p>
        </div>
      </div>

      <div className="reports-performance-grid">
        <div className="reports-stat-card">
          <div className="reports-stat-icon purple">
            <Video size={18} />
          </div>
          <span>Total videos</span>
          <strong>{number(totalVideos)}</strong>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon blue">
            <Eye size={18} />
          </div>
          <span>Total views</span>
          <strong>{number(totalViews)}</strong>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon pink">
            <Heart size={18} />
          </div>
          <span>Total likes</span>
          <strong>{number(totalLikes)}</strong>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon green">
            <Wallet size={18} />
          </div>
          <span>Total spending</span>
          <strong>{money(totalSpend)}</strong>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon gold">
            <TrendingUp size={18} />
          </div>
          <span>Average views / video</span>
          <strong>
            {number(totalVideos ? Math.round(totalViews / totalVideos) : 0)}
          </strong>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon purple">
            <BarChart3 size={18} />
          </div>
          <span>Engagement rate</span>
          <strong>{engagementRate}%</strong>
        </div>
      </div>

      <div className="reports-top-performers">
        <div className="reports-section-heading reports-ranking-heading">
          <div>
            <h3>Top performers</h3>
            <p>Compare your best songs, editors and campaigns</p>
          </div>

          <label className="reports-ranking-control">
            <span>Rank by</span>
            <select
              value={rankingBy}
              onChange={(e) => setRankingBy(e.target.value)}
            >
              <option value="views">Views</option>
              <option value="likes">Likes</option>
              <option value="engagement">Engagement</option>
              <option value="videos">Videos</option>
            </select>
          </label>
        </div>

        {renderRanking("Top campaigns", topCampaigns)}
        {renderRanking("Top editors", topEditors)}
        {renderRanking("Top songs", topSongs)}
      </div>

      <div className="reports-section-heading">
        <div>
          <h3>Campaign budget overview</h3>
          <p>All-time budget allocation and spending</p>
        </div>
      </div>

      <div className="reports-budget-grid">
        <div className="reports-budget-card">
          <span>Total campaign budget</span>
          <strong>{money(totalBudget)}</strong>
        </div>

        <div className="reports-budget-card">
          <span>Total budget spent</span>
          <strong>{money(lifetimeSpend)}</strong>
        </div>

        <div className="reports-budget-card">
          <span>Remaining budget</span>
          <strong className={remainingBudget < 0 ? "report-danger" : ""}>
            {money(remainingBudget)}
          </strong>
        </div>

        <div className="reports-budget-card">
          <span>Over budget campaigns</span>
          <strong className={overBudgetCampaigns > 0 ? "report-danger" : ""}>
            {number(overBudgetCampaigns)}
          </strong>
        </div>
      </div>

      <div className="reports-section-heading">
        <div>
          <h3>Campaign budget breakdown</h3>
          <p>Compare allocated budgets against actual spending</p>
        </div>

        <button
          type="button"
          className="reports-export-secondary"
          onClick={exportBudgets}
        >
          <Download size={13} />
          Export CSV
        </button>
      </div>

      <div className="reports-table-panel">
        <div className="table-wrap">
          <table className="reports-table reports-budget-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Budget</th>
                <th>Spent</th>
                <th>Remaining</th>
                <th>Budget used</th>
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
                    <strong
                      className={
                        item.overBudget ? "report-danger" : "report-accent"
                      }
                    >
                      {money(item.remaining)}
                    </strong>

                    {item.overBudget && (
                      <span className="reports-over-budget-label">
                        <AlertTriangle size={11} />
                        Over budget
                      </span>
                    )}
                  </td>

                  <td>
                    <div className="reports-budget-progress">
                      <div className="reports-budget-progress-info">
                        <strong>
                          {item.budget > 0
                            ? `${Math.round((item.spent / item.budget) * 100)}%`
                            : "—"}
                        </strong>
                        <span>
                          {item.budget > 0 ? "Used" : "No budget"}
                        </span>
                      </div>

                      <div className="reports-progress-track">
                        <div
                          className={
                            item.overBudget
                              ? "reports-progress-fill danger"
                              : "reports-progress-fill"
                          }
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!campaignBudgetRows.length && (
            <div className="reports-empty">
              No campaigns available yet.
            </div>
          )}
        </div>
      </div>

      <div className="reports-section-heading">
        <div>
          <h3>Payment breakdown</h3>
          <p>Order payment totals for the selected period</p>
        </div>

        <button
          type="button"
          className="reports-export-secondary"
          onClick={exportPayments}
        >
          <Download size={13} />
          Export CSV
        </button>
      </div>

      <div className="reports-payment-grid">
        <div className="reports-payment-card paid">
          <div className="reports-payment-icon">
            <CheckCircle2Icon />
          </div>
          <div>
            <span>Total paid</span>
            <strong>{money(paidTotal)}</strong>
          </div>
        </div>

        <div className="reports-payment-card unpaid">
          <div className="reports-payment-icon">
            <ClockIcon />
          </div>
          <div>
            <span>Total unpaid</span>
            <strong>{money(unpaidTotal)}</strong>
          </div>
        </div>
      </div>

      <PerformanceTable
        title="Performance by song"
        description="See which songs generated the most activity"
        rows={songPerformance}
        money={money}
        number={number}
      />

      <PerformanceTable
        title="Performance by page / editor"
        description="Compare video performance across your editors"
        rows={pagePerformance}
        money={money}
        number={number}
      />

      <PerformanceTable
        title="Performance by campaign"
        description="Compare results across your orders"
        rows={orderPerformance}
        money={money}
        number={number}
      />
    </div>
  );
}

function CheckCircle2Icon() {
  return <Wallet size={17} />;
}

function ClockIcon() {
  return <AlertTriangle size={17} />;
}
