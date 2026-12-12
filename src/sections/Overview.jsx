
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
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";

import { Status, Empty } from "../components/Shared";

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

  const outstandingPayments =
    Number(pendingTotal || 0) + Number(unpaidTotal || 0);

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

  // CAMPAIGN DEADLINE ALERTS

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
      order.status === "active" &&
      order.expected > 0 &&
      order.submitted >= order.expected
  );

  const unpaidCount = submissions.filter(
    (item) => item.payment_status === "unpaid"
  ).length;

  const pendingCount = submissions.filter(
    (item) => item.payment_status === "pending"
  ).length;

  const hasOutstandingPayments = outstandingPayments > 0;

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

  submissions.forEach((item) => {
    const order = getOrder(item.order_id);

    if (!order?.page_id) return;

    const page = getPage(order.page_id);

    if (!page) return;

    const editorId = page.id;

    if (!editorMap.has(editorId)) {
      editorMap.set(editorId, {
        id: editorId,
        username: page.username || "Unknown editor",
        videos: 0,
        views: 0,
        likes: 0,
        paid: 0,
        pending: 0,
        unpaid: 0,
        outstanding: 0,
        totalAmount: 0,
      });
    }

    const editor = editorMap.get(editorId);
    const rate = Number(item.rate || 0);

    editor.videos += 1;
    editor.views += Number(item.views || 0);
    editor.likes += Number(item.likes || 0);
    editor.totalAmount += rate;

    if (item.payment_status === "paid") {
      editor.paid += rate;
    } else if (item.payment_status === "pending") {
      editor.pending += rate;
      editor.outstanding += rate;
    } else {
      editor.unpaid += rate;
      editor.outstanding += rate;
    }
  });

  const topEditors = [...editorMap.values()]
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  // RECENT ACTIVITY

  const recent = submissions.slice(0, 6);

  const recentPayments = submissions
    .filter((item) => item.paid_at)
    .sort(
      (a, b) =>
        new Date(b.paid_at) - new Date(a.paid_at)
    )
    .slice(0, 5);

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

  if (hasOutstandingPayments) {
    alerts.unshift({
      id: "outstanding-payments",
      type: "warning",
      title: "Outstanding editor payments",
      description: `${money(
        outstandingPayments
      )} outstanding across ${number(
        unpaidCount + pendingCount
      )} submissions (${number(unpaidCount)} unpaid, ${number(
        pendingCount
      )} pending).`,
      icon: CreditCard,
      action: "payments",
      button: "View payments",
    });
  }

  const alertStyles = {
    warning: {
      color: "#e9bc68",
      background: "rgba(233, 188, 104, 0.08)",
      border: "rgba(233, 188, 104, 0.2)",
    },
    info: {
      color: "#a78bfa",
      background: "rgba(139, 92, 246, 0.08)",
      border: "rgba(139, 92, 246, 0.2)",
    },
    success: {
      color: "#65d6a0",
      background: "rgba(101, 214, 160, 0.08)",
      border: "rgba(101, 214, 160, 0.2)",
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

        <span
          style={{
            fontSize: 12,
            color: "#999",
          }}
        >
          {number(alerts.length)} alerts
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gap: 12,
          marginBottom: 28,
        }}
      >
        {alerts.length > 0 ? (
          alerts.map((alert) => {
            const Icon = alert.icon;
            const style = alertStyles[alert.type];

            return (
              <div
                key={alert.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  flexWrap: "wrap",
                  padding: 16,
                  borderRadius: 12,
                  background: style.background,
                  border: `1px solid ${style.border}`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    flex: 1,
                    minWidth: 200,
                  }}
                >
                  <Icon
                    size={20}
                    color={style.color}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />

                  <div>
                    <strong style={{ color: style.color }}>
                      {alert.title}
                    </strong>

                    <p
                      style={{
                        margin: "5px 0 0",
                        color: "#aaa",
                        fontSize: 13,
                        lineHeight: 1.5,
                      }}
                    >
                      {alert.description}
                    </p>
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
          <div
            className="stat-card"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: 20,
            }}
          >
            <CheckCircle2 size={22} color="#65d6a0" />

            <div>
              <strong style={{ color: "#65d6a0" }}>
                All clear
              </strong>

              <p
                style={{
                  margin: "4px 0 0",
                  color: "#999",
                  fontSize: 13,
                }}
              >
                No campaign or payment alerts right now.
              </p>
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

      <div
        className="stat-card"
        style={{
          marginBottom: 28,
          padding: 22,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                marginBottom: 8,
              }}
            >
              <Target size={19} color="#a78bfa" />
              <strong>Overall completion</strong>
            </div>

            <span style={{ color: "#999", fontSize: 13 }}>
              {number(submittedVideos)} of {number(expectedVideos)} videos submitted
            </span>
          </div>

          <strong
            style={{
              fontSize: 26,
              color: "#a78bfa",
            }}
          >
            {completionRate}%
          </strong>
        </div>

        <div
          style={{
            height: 10,
            background: "#30283f",
            borderRadius: 20,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${completionRate}%`,
              background: "#8b5cf6",
              borderRadius: 20,
              transition: "width 0.3s ease",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 16,
            color: "#aaa",
            fontSize: 13,
          }}
        >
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

      <div
        className="stats-grid"
        style={{ marginBottom: 28 }}
      >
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

      <div
        className="stat-card"
        style={{
          padding: 22,
          marginBottom: 28,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <strong>Campaign budget usage</strong>

          <strong
            style={{
              color: budgetRemaining < 0 ? "#ff7777" : "#a78bfa",
            }}
          >
            {totalBudget > 0
              ? `${budgetProgress.toFixed(1)}%`
              : "No budget set"}
          </strong>
        </div>

        <div
          style={{
            height: 9,
            background: "#30283f",
            borderRadius: 20,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${budgetProgress}%`,
              background: budgetRemaining < 0 ? "#ef6464" : "#8b5cf6",
              borderRadius: 20,
              transition: "width .3s ease",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 12,
            color: "#999",
            fontSize: 12,
          }}
        >
          <span>Spent: {money(totalSpend)}</span>
          <span>Budget: {money(totalBudget)}</span>
        </div>

        {budgetRemaining < 0 && (
          <p
            style={{
              color: "#ff7777",
              fontSize: 12,
              marginBottom: 0,
            }}
          >
            Your total campaign spending is above the combined budget.
          </p>
        )}
      </div>

      {/* PAYMENT OVERVIEW */}

      <div className="section-heading">
        <div>
          <h2>Payment overview</h2>
          <p>Track your creator payments</p>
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
          <strong>{money(paidTotal)}</strong>
        </div>

        <div className="payment-box pending">
          <span>Pending</span>
          <strong>{money(pendingTotal)}</strong>
        </div>

        <div className="payment-box unpaid">
          <span>Unpaid</span>
          <strong>{money(unpaidTotal)}</strong>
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
        <div
          className="stat-card"
          style={{
            padding: 20,
            marginBottom: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 16,
            }}
          >
            <Trophy size={21} color="#e9bc68" />
            <strong>{topCampaign.name}</strong>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
              gap: 16,
            }}
          >
            <div>
              <span style={{ color: "#999", fontSize: 12 }}>
                Total Views
              </span>
              <strong style={{ display: "block", marginTop: 6 }}>
                {number(topCampaign.views)}
              </strong>
            </div>

            <div>
              <span style={{ color: "#999", fontSize: 12 }}>
                Total Likes
              </span>
              <strong style={{ display: "block", marginTop: 6 }}>
                {number(topCampaign.likes)}
              </strong>
            </div>

            <div>
              <span style={{ color: "#999", fontSize: 12 }}>
                Videos Submitted
              </span>
              <strong style={{ display: "block", marginTop: 6 }}>
                {number(topCampaign.videos)}
              </strong>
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
        <div
          className="table-wrap"
          style={{ marginBottom: 28 }}
        >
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
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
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
          <p>Latest payments marked as paid</p>
        </div>

        <button
          className="text-button"
          onClick={() => setActive("payments")}
        >
          View payments
        </button>
      </div>

      {recentPayments.length ? (
        <div
          className="table-wrap"
          style={{ marginBottom: 28 }}
        >
          <table>
            <thead>
              <tr>
                <th>Editor</th>
                <th>Campaign</th>
                <th>Amount</th>
                <th>Payment Date</th>
              </tr>
            </thead>

            <tbody>
              {recentPayments.map((item) => {
                const order = getOrder(item.order_id);
                const page = order ? getPage(order.page_id) : null;

                return (
                  <tr key={item.id}>
                    <td>{page?.username || "Unknown editor"}</td>

                    <td>{order?.name || "Deleted order"}</td>

                    <td>{money(item.rate)}</td>

                    <td>
                      {new Date(item.paid_at).toLocaleDateString()}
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
          onClick={() => setActive("submissions")}
        >
          View all
        </button>
      </div>

      {recent.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Video</th>
                <th>Order</th>
                <th>Views</th>
                <th>Rate</th>
                <th>Payment</th>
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

                  <td>{money(item.rate)}</td>

                  <td>
                    <Status value={item.payment_status} />
                  </td>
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
