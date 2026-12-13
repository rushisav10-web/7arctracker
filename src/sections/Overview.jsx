
import {
  ClipboardList,
  Video,
  Eye,
  Heart,
  DollarSign,
  Activity,
  Target,
  Wallet,
  Trophy,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";

import { Empty } from "../components/Shared";

export default function Overview({
  orders,
  submissions,
  totalViews,
  totalLikes,
  totalSpend,
  paidTotal,
  pendingTotal,
  unpaidTotal,
  getOrder,
  getPage,
  money,
  number,
  setActive,
}) {
  const activeOrders = orders.filter(
    (order) => order.status === "active"
  ).length;

  const expectedVideos = orders.reduce(
    (sum, order) => sum + Number(order.expected_videos || 0),
    0
  );

  const submittedVideos = submissions.length;

  const remainingVideos = Math.max(
    expectedVideos - submittedVideos,
    0
  );

  const completionRate =
    expectedVideos > 0
      ? Math.min(
          Math.round((submittedVideos / expectedVideos) * 100),
          100
        )
      : 0;

  const getOrderAmount = (order) =>
    Number(order.rate_per_video || 0) *
    Number(order.expected_videos || 0);

  // CAMPAIGN BUDGET SUMMARY

  const totalBudget = orders.reduce(
    (sum, order) => sum + Number(order.budget || 0),
    0
  );

  const budgetRemaining = totalBudget - Number(totalSpend || 0);

  const budgetProgress =
    totalBudget > 0
      ? Math.min((Number(totalSpend || 0) / totalBudget) * 100, 100)
      : 0;

  // ORDER PAYMENT SUMMARY

  const actualPaidTotal = orders
    .filter((order) => order.payment_status === "paid")
    .reduce((sum, order) => sum + getOrderAmount(order), 0);

  const actualUnpaidTotal = orders
    .filter((order) => order.payment_status !== "paid")
    .reduce((sum, order) => sum + getOrderAmount(order), 0);

  const outstandingPayments = actualUnpaidTotal;

  const unpaidCount = orders.filter(
    (order) => order.payment_status !== "paid"
  ).length;

  // ALERT CALCULATIONS

  const campaignDetails = orders.map((order) => {
    const campaignSubmissions = submissions.filter(
      (item) => item.order_id === order.id
    );

    const spent = campaignSubmissions.reduce(
      (sum, item) => sum + Number(item.rate || 0),
      0
    );

    const expected = Number(order.expected_videos || 0);
    const submitted = campaignSubmissions.length;

    return {
      ...order,
      spent,
      expected,
      submitted,
      remaining: Math.max(expected - submitted, 0),
    };
  });

  const budgetAlerts = campaignDetails.filter(
    (order) =>
      Number(order.budget || 0) > 0 &&
      order.spent > Number(order.budget || 0)
  );

  const incompleteCampaigns = campaignDetails.filter(
    (order) =>
      order.status === "active" &&
      order.expected > order.submitted
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sevenDaysLater = new Date(today);
  sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);

  const overdueCampaigns = campaignDetails.filter((order) => {
    if (
      order.status !== "active" ||
      !order.due_date ||
      order.remaining <= 0
    ) {
      return false;
    }

    const dueDate = new Date(`${order.due_date}T00:00:00`);

    return dueDate < today;
  });

  const upcomingCampaigns = campaignDetails.filter((order) => {
    if (
      order.status !== "active" ||
      !order.due_date ||
      order.remaining <= 0
    ) {
      return false;
    }

    const dueDate = new Date(`${order.due_date}T00:00:00`);

    return dueDate >= today && dueDate <= sevenDaysLater;
  });

  const completedCampaigns = campaignDetails.filter(
    (order) =>
      order.payment_status === "paid" &&
      order.expected > 0 &&
      order.submitted >= order.expected
  );

  // TOP PERFORMING CAMPAIGN

  const campaignPerformance = orders.map((order) => {
    const campaignSubmissions = submissions.filter(
      (item) => item.order_id === order.id
    );

    const views = campaignSubmissions.reduce(
      (sum, item) => sum + Number(item.views || 0),
      0
    );

    const likes = campaignSubmissions.reduce(
      (sum, item) => sum + Number(item.likes || 0),
      0
    );

    return {
      ...order,
      views,
      likes,
      videos: campaignSubmissions.length,
    };
  });

  const topCampaign = [...campaignPerformance].sort(
    (a, b) => b.views - a.views
  )[0];

  // EDITOR PERFORMANCE

  const editorMap = new Map();

  orders.forEach((order) => {
    const page = getPage(order.page_id);

    if (!page) return;

    const editorId = page.id;
    const amount = getOrderAmount(order);

    if (!editorMap.has(editorId)) {
      editorMap.set(editorId, {
        id: editorId,
        username: page.username || "Unknown editor",
        videos: 0,
        views: 0,
        likes: 0,
        paid: 0,
        outstanding: 0,
        totalAmount: 0,
      });
    }

    const editor = editorMap.get(editorId);

    editor.totalAmount += amount;

    if (order.payment_status === "paid") {
      editor.paid += amount;
    } else {
      editor.outstanding += amount;
    }
  });

  submissions.forEach((item) => {
    const order = getOrder(item.order_id);
    if (!order?.page_id) return;

    const page = getPage(order.page_id);
    if (!page) return;

    const editor = editorMap.get(page.id);
    if (!editor) return;

    editor.videos += 1;
    editor.views += Number(item.views || 0);
    editor.likes += Number(item.likes || 0);
  });

  const topEditors = [...editorMap.values()]
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  // RECENT ACTIVITY

  const recent = [...submissions]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    )
    .slice(0, 6);

  const recentPayments = orders
    .filter(
      (order) =>
        order.payment_status === "paid" && order.paid_at
    )
    .sort(
      (a, b) =>
        new Date(b.paid_at) - new Date(a.paid_at)
    )
    .slice(0, 5);

  // MAIN STATISTICS

  const stats = [
    {
      label: "Total Orders",
      value: number(orders.length),
      icon: ClipboardList,
    },
    {
      label: "Active Campaigns",
      value: number(activeOrders),
      icon: Activity,
    },
    {
      label: "Video Submissions",
      value: number(submittedVideos),
      icon: Video,
    },
    {
      label: "Total Views",
      value: number(totalViews),
      icon: Eye,
    },
    {
      label: "Total Likes",
      value: number(totalLikes),
      icon: Heart,
    },
    {
      label: "Total Spend",
      value: money(totalSpend),
      icon: DollarSign,
    },
  ];

  // ALERT LIST

  const alerts = [
    ...overdueCampaigns.map((order) => ({
      id: `overdue-${order.id}`,
      type: "warning",
      title: "Campaign deadline passed",
      description: `${order.name} is overdue. ${number(
        order.remaining
      )} videos are still remaining. Due date: ${new Date(
        `${order.due_date}T00:00:00`
      ).toLocaleDateString()}.`,
      icon: AlertTriangle,
      action: "orders",
      button: "View campaign",
    })),

    ...upcomingCampaigns.map((order) => {
      const dueDate = new Date(`${order.due_date}T00:00:00`);
      const daysRemaining = Math.round(
        (dueDate - today) / (1000 * 60 * 60 * 24)
      );

      return {
        id: `upcoming-${order.id}`,
        type: "info",
        title: "Campaign deadline approaching",
        description: `${order.name} has ${number(
          order.remaining
        )} videos remaining. ${
          daysRemaining === 0
            ? "Due today"
            : `Due in ${daysRemaining} days`
        }.`,
        icon: Clock,
        action: "orders",
        button: "View campaign",
      };
    }),

    ...budgetAlerts.map((order) => ({
      id: `budget-${order.id}`,
      type: "warning",
      title: "Campaign over budget",
      description: `${order.name} has exceeded its budget by ${money(
        order.spent - Number(order.budget || 0)
      )}.`,
      icon: AlertTriangle,
      action: "orders",
      button: "View campaign",
    })),

    ...incompleteCampaigns.map((order) => ({
      id: `incomplete-${order.id}`,
      type: "info",
      title: "Campaign still in progress",
      description: `${order.name}: ${number(
        order.remaining
      )} videos remaining.`,
      icon: Clock,
      action: "orders",
      button: "View campaign",
    })),

    ...completedCampaigns.map((order) => ({
      id: `completed-${order.id}`,
      type: "success",
      title: "Campaign target reached",
      description: `${order.name} has received all expected videos.`,
      icon: CheckCircle2,
      action: "orders",
      button: "View campaign",
    })),
  ];

  if (outstandingPayments > 0) {
    alerts.unshift({
      id: "outstanding-payments",
      type: "warning",
      title: "Outstanding editor payments",
      description: `${money(
        outstandingPayments
      )} outstanding across ${number(
        unpaidCount
      )} unpaid orders.`,
      icon: CreditCard,
      action: "payments",
      button: "View payments",
    });
  }

  const alertStyles = {
    warning: {
      color: "#e9bc68",
      background: "rgba(233, 188, 104, 0.07)",
      border: "rgba(233, 188, 104, 0.19)",
    },
    info: {
      color: "#b99aff",
      background: "rgba(139, 92, 246, 0.08)",
      border: "rgba(139, 92, 246, 0.19)",
    },
    success: {
      color: "#65d6a0",
      background: "rgba(101, 214, 160, 0.07)",
      border: "rgba(101, 214, 160, 0.19)",
    },
  };

  return (
    <>
      {/* MAIN STATISTICS */}

      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.label}>
              <div className="stat-icon">
                <Icon size={19} />
              </div>

              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          );
        })}
      </div>

      {/* ALERTS AND REMINDERS */}

      <div className="section-heading">
        <div>
          <h2>Alerts & Reminders</h2>
          <p>Important campaign and payment updates</p>
        </div>

        <span style={{ fontSize: 12, color: "#999" }}>
          {number(alerts.length)} alerts
        </span>
      </div>

      <div className="overview-alerts">
        {alerts.length > 0 ? (
          alerts.map((alert) => {
            const Icon = alert.icon;
            const style = alertStyles[alert.type];

            return (
              <div
                key={alert.id}
                className="overview-alert"
                style={{
                  background: style.background,
                  borderColor: style.border,
                }}
              >
                <div className="overview-alert-content">
                  <div
                    className="overview-alert-icon"
                    style={{ color: style.color }}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="overview-alert-text">
                    <strong style={{ color: style.color }}>
                      {alert.title}
                    </strong>

                    <p>{alert.description}</p>
                  </div>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActive(alert.action)}
                >
                  {alert.button}
                </button>
              </div>
            );
          })
        ) : (
          <div className="overview-clear">
            <CheckCircle2 size={23} color="#65d6a0" />

            <div>
              <strong>All clear</strong>
              <p>No campaign or payment alerts right now.</p>
            </div>
          </div>
        )}
      </div>

      {/* CAMPAIGN PROGRESS */}

      <div className="section-heading">
        <div>
          <h2>Campaign progress</h2>
          <p>Expected videos compared with submitted videos</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("orders")}
        >
          View orders
        </button>
      </div>

      <div className="stat-card overview-panel">
        <div className="overview-progress-header">
          <div>
            <div className="overview-panel-title">
              <Target size={19} color="#a78bfa" />
              <strong>Overall completion</strong>
            </div>

            <span className="overview-muted">
              {number(submittedVideos)} of {number(expectedVideos)} videos submitted
            </span>
          </div>

          <strong className="overview-percentage">
            {completionRate}%
          </strong>
        </div>

        <div className="overview-progress-track">
          <div
            className="overview-progress-fill"
            style={{ width: `${completionRate}%` }}
          />
        </div>

        <div className="overview-progress-footer">
          <span>Expected: {number(expectedVideos)}</span>
          <span>Submitted: {number(submittedVideos)}</span>
          <span>Remaining: {number(remainingVideos)}</span>
        </div>
      </div>

      {/* FINANCIAL OVERVIEW */}

      <div className="section-heading">
        <div>
          <h2>Financial overview</h2>
          <p>Campaign budgets and creator payment obligations</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("payments")}
        >
          View payments
        </button>
      </div>

      <div className="stats-grid overview-financial-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Wallet size={19} />
          </div>
          <span>Total Campaign Budget</span>
          <strong>{money(totalBudget)}</strong>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <DollarSign size={19} />
          </div>
          <span>Actual Spending</span>
          <strong>{money(totalSpend)}</strong>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Activity size={19} />
          </div>
          <span>Budget Remaining</span>
          <strong
            style={{
              color: budgetRemaining < 0 ? "#ff7777" : "#65d6a0",
            }}
          >
            {money(budgetRemaining)}
          </strong>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CreditCard size={19} />
          </div>
          <span>Outstanding Payments</span>
          <strong style={{ color: "#e9bc68" }}>
            {money(outstandingPayments)}
          </strong>
        </div>
      </div>

      {/* BUDGET PROGRESS */}

      <div className="stat-card overview-panel">
        <div className="overview-budget-header">
          <strong>Campaign budget usage</strong>

          <strong
            style={{
              color: budgetRemaining < 0 ? "#ff7777" : "#b99aff",
            }}
          >
            {totalBudget > 0
              ? `${budgetProgress.toFixed(1)}%`
              : "No budget set"}
          </strong>
        </div>

        <div className="overview-progress-track">
          <div
            className={`overview-progress-fill ${
              budgetRemaining < 0 ? "over-budget" : ""
            }`}
            style={{ width: `${budgetProgress}%` }}
          />
        </div>

        <div className="overview-progress-footer">
          <span>Spent: {money(totalSpend)}</span>
          <span>Budget: {money(totalBudget)}</span>
        </div>

        {budgetRemaining < 0 && (
          <p className="overview-budget-warning">
            Your total campaign spending is above the combined budget.
          </p>
        )}
      </div>

      {/* PAYMENT OVERVIEW */}

      <div className="section-heading">
        <div>
          <h2>Payment overview</h2>
          <p>Order level creator payments</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("payments")}
        >
          View payments
        </button>
      </div>

      <div className="payment-summary">
        <div className="payment-box paid">
          <span>Paid</span>
          <strong>{money(actualPaidTotal)}</strong>
        </div>

        <div className="payment-box unpaid">
          <span>Unpaid</span>
          <strong>{money(actualUnpaidTotal)}</strong>
        </div>
      </div>

      {/* TOP CAMPAIGN */}

      <div className="section-heading">
        <div>
          <h2>Top performing campaign</h2>
          <p>Campaign with the highest total views</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("orders")}
        >
          View orders
        </button>
      </div>

      {topCampaign ? (
        <div className="stat-card overview-panel overview-top-campaign">
          <div className="overview-campaign-heading">
            <div className="overview-trophy">
              <Trophy size={21} />
            </div>

            <strong>{topCampaign.name}</strong>
          </div>

          <div className="overview-performance-grid">
            <div>
              <span>Total Views</span>
              <strong>{number(topCampaign.views)}</strong>
            </div>

            <div>
              <span>Total Likes</span>
              <strong>{number(topCampaign.likes)}</strong>
            </div>

            <div>
              <span>Videos Submitted</span>
              <strong>{number(topCampaign.videos)}</strong>
            </div>
          </div>
        </div>
      ) : (
        <Empty text="Create a campaign to see performance here." />
      )}

      {/* TOP EDITORS */}

      <div className="section-heading">
        <div>
          <h2>Top 5 editors</h2>
          <p>Ranked by total video views</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("pages")}
        >
          View editors
        </button>
      </div>

      {topEditors.length ? (
        <div className="table-wrap overview-table">
          <table>
            <thead>
              <tr>
                <th>Editor</th>
                <th>Videos</th>
                <th>Views</th>
                <th>Likes</th>
                <th>Paid</th>
                <th>Outstanding</th>
              </tr>
            </thead>

            <tbody>
              {topEditors.map((editor, index) => (
                <tr key={editor.id}>
                  <td>
                    <div className="overview-editor-name">
                      {index === 0 && (
                        <Trophy size={15} color="#e9bc68" />
                      )}
                      {editor.username}
                    </div>
                  </td>

                  <td>{number(editor.videos)}</td>
                  <td>{number(editor.views)}</td>
                  <td>{number(editor.likes)}</td>

                  <td style={{ color: "#65d6a0" }}>
                    {money(editor.paid)}
                  </td>

                  <td style={{ color: "#e9bc68" }}>
                    {money(editor.outstanding)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty text="No editor performance data available yet." />
      )}

      {/* RECENT PAYMENT ACTIVITY */}

      <div className="section-heading">
        <div>
          <h2>Recent payment activity</h2>
          <p>Latest orders marked as paid</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("payments")}
        >
          View payments
        </button>
      </div>

      {recentPayments.length ? (
        <div className="table-wrap overview-table">
          <table>
            <thead>
              <tr>
                <th>Editor</th>
                <th>Order</th>
                <th>Amount</th>
                <th>Payment Date</th>
              </tr>
            </thead>

            <tbody>
              {recentPayments.map((order) => {
                const page = getPage(order.page_id);

                return (
                  <tr key={order.id}>
                    <td>{page?.username || "Unknown editor"}</td>
                    <td>{order.name || "Unnamed order"}</td>
                    <td>{money(getOrderAmount(order))}</td>
                    <td>
                      {new Date(order.paid_at).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty text="No completed payments yet." />
      )}

      {/* RECENT SUBMISSIONS */}

      <div className="section-heading">
        <div>
          <h2>Recent submissions</h2>
          <p>Your latest video entries</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("orders")}
        >
          View orders
        </button>
      </div>

      {recent.length ? (
        <div className="table-wrap overview-table">
          <table>
            <thead>
              <tr>
                <th>Video</th>
                <th>Order</th>
                <th>Views</th>
                <th>Likes</th>
                <th>Rate</th>
              </tr>
            </thead>

            <tbody>
              {recent.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.video_url ? (
                      <a
                        href={item.video_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open video ↗
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>

                  <td>
                    {getOrder(item.order_id)?.name || "Deleted order"}
                  </td>

                  <td>{number(item.views)}</td>
                  <td>{number(item.likes)}</td>
                  <td>{money(item.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty text="No video submissions yet. Add your first submission." />
      )}
    </>
  );
}
