
import { useMemo, useState } from "react";
import { Actions, Empty } from "../components/Shared";
import {
  X,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Music2,
  Video,
  Wallet,
  Eye,
  Heart,
  TrendingUp,
  CalendarDays,
  Filter,
  RotateCcw,
} from "lucide-react";

export default function Orders({
  orders = [],
  submissions = [],
  search = "",
  getSong,
  getPage,
  openModal,
  deleteRecord,
  money,
  isAdmin = false,
  isManager = false,
  updateOrderPayment,
  orderSongs = [],
  songs = [],
  getOrderSongs,
  getSongSubmissionCount,
  getSongRemaining,
  getOrderRemaining,
  getOrderStage,
}) {
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [stageFilter, setStageFilter] = useState("all");
  const [songFilter, setSongFilter] = useState("all");
  const [pageFilter, setPageFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const query = String(search).toLowerCase().trim();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getDueDate = (date) => {
    if (!date) return null;
    const parsed = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const formatDueDate = (date) => {
    const parsed = getDueDate(date);
    return parsed ? parsed.toLocaleDateString() : "—";
  };

  const getAllocations = (order) => {
    if (typeof getOrderSongs === "function") {
      const result = getOrderSongs(order.id);
      if (result?.length) return result;
    }

    const stored = orderSongs.filter(
      (allocation) => allocation.order_id === order.id
    );

    if (stored.length) return stored;

    if (order.song_id) {
      return [{
        order_id: order.id,
        song_id: order.song_id,
        expected_videos: Number(order.expected_videos || 0),
      }];
    }

    return [];
  };

  const getAllocationSubmitted = (order, allocation, allocations) => {
    if (typeof getSongSubmissionCount === "function") {
      return Number(
        getSongSubmissionCount(order.id, allocation.song_id) || 0
      );
    }

    return submissions.filter((submission) => {
      if (submission.order_id !== order.id) return false;

      if (submission.song_id) {
        return submission.song_id === allocation.song_id;
      }

      return allocations.length === 1;
    }).length;
  };

  const getAllocationRemaining = (order, allocation, allocations) => {
    if (typeof getSongRemaining === "function") {
      return Number(
        getSongRemaining(order.id, allocation.song_id) || 0
      );
    }

    return Math.max(
      Number(allocation.expected_videos || 0) -
      getAllocationSubmitted(order, allocation, allocations),
      0
    );
  };

  const allSongs = useMemo(() => {
    const source = songs.length
      ? songs
      : orders.flatMap((order) =>
          getAllocations(order)
            .map((allocation) => getSong(allocation.song_id))
            .filter(Boolean)
        );

    return [
      ...new Map(
        source.filter(Boolean).map((song) => [song.id, song])
      ).values(),
    ];
  }, [songs, orders, orderSongs]);

  const pages = useMemo(() => {
    return [
      ...new Map(
        orders
          .map((order) => getPage(order.page_id))
          .filter(Boolean)
          .map((page) => [page.id, page])
      ).values(),
    ];
  }, [orders]);

  const campaignRows = useMemo(() => {
    return orders.map((order) => {
      const campaignSubmissions = submissions.filter(
        (submission) => submission.order_id === order.id
      );

      const rawAllocations = getAllocations(order);

      const allocations = rawAllocations.map((allocation) => {
        const song = getSong(allocation.song_id);
        const expected = Number(allocation.expected_videos || 0);
        const submitted = getAllocationSubmitted(
          order,
          allocation,
          rawAllocations
        );
        const remaining = getAllocationRemaining(
          order,
          allocation,
          rawAllocations
        );

        return {
          ...allocation,
          song,
          expected,
          submitted,
          remaining,
        };
      });

      const expected = allocations.reduce(
        (sum, allocation) => sum + allocation.expected,
        0
      );

      const submitted = campaignSubmissions.length;

      const remaining =
        typeof getOrderRemaining === "function"
          ? Number(getOrderRemaining(order.id) || 0)
          : allocations.reduce(
              (sum, allocation) => sum + allocation.remaining,
              0
            );

      const progress = expected > 0
        ? Math.min(Math.round((submitted / expected) * 100), 100)
        : 0;

      const rate = Number(order.rate_per_video || 0);
      const orderTotal = rate * expected;
      const budget = Number(order.budget || 0);

      const spent = campaignSubmissions.reduce(
        (sum, submission) =>
          sum + Number(submission.rate ?? rate),
        0
      );

      const budgetRemaining = budget - spent;
      const budgetProgress = budget > 0
        ? Math.min((spent / budget) * 100, 100)
        : 0;

      const totalViews = campaignSubmissions.reduce(
        (sum, submission) => sum + Number(submission.views || 0),
        0
      );

      const totalLikes = campaignSubmissions.reduce(
        (sum, submission) => sum + Number(submission.likes || 0),
        0
      );

      const averageViews = submitted
        ? Math.round(totalViews / submitted)
        : 0;

      const engagement = totalViews
        ? Number(((totalLikes / totalViews) * 100).toFixed(2))
        : 0;

      const validDueDate = getDueDate(order.due_date);

      const daysRemaining = validDueDate
        ? Math.round(
            (validDueDate - today) / (1000 * 60 * 60 * 24)
          )
        : null;

      let deadlineStatus = "none";

      if (validDueDate && remaining > 0) {
        if (daysRemaining < 0) {
          deadlineStatus = "overdue";
        } else if (daysRemaining <= 7) {
          deadlineStatus = "upcoming";
        } else {
          deadlineStatus = "on-track";
        }
      } else if (validDueDate && remaining === 0 && expected > 0) {
        deadlineStatus = "completed";
      }

      let stage;

      if (typeof getOrderStage === "function") {
        stage = getOrderStage(order.id);
      } else {
        stage = order.payment_status === "paid"
          ? expected > 0 && remaining === 0
            ? "completed"
            : "pending"
          : "unpaid";
      }

      return {
        ...order,
        allocations,
        submitted,
        expected,
        remaining,
        progress,
        rate,
        orderTotal,
        budget,
        spent,
        budgetRemaining,
        budgetProgress,
        overBudget: budgetRemaining < 0,
        totalViews,
        totalLikes,
        averageViews,
        engagement,
        validDueDate,
        daysRemaining,
        deadlineStatus,
        stage,
      };
    });
  }, [
    orders,
    submissions,
    orderSongs,
    getOrderSongs,
    getSongSubmissionCount,
    getSongRemaining,
    getOrderRemaining,
    getOrderStage,
  ]);

  const stageCounts = {
    unpaid: campaignRows.filter((item) => item.stage === "unpaid").length,
    pending: campaignRows.filter((item) => item.stage === "pending").length,
    completed: campaignRows.filter((item) => item.stage === "completed").length,
  };

  const totalViews = campaignRows.reduce(
    (sum, item) => sum + item.totalViews,
    0
  );

  const totalVideos = campaignRows.reduce(
    (sum, item) => sum + item.submitted,
    0
  );

  const totalSpend = campaignRows.reduce(
    (sum, item) => sum + item.spent,
    0
  );

  let rows = campaignRows.filter((item) => {
    const page = getPage(item.page_id);

    const songNames = item.allocations
      .map((allocation) => allocation.song?.name || "")
      .join(" ");

    const matchesSearch = [
      item.name,
      item.status,
      item.notes,
      item.brief,
      item.budget,
      item.totalViews,
      item.totalLikes,
      item.due_date,
      item.orderTotal,
      songNames,
      page?.username,
      page?.paypal_email,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    );

    const matchesStage =
      stageFilter === "all" || item.stage === stageFilter;

    const matchesSong =
      songFilter === "all" ||
      item.allocations.some(
        (allocation) => allocation.song_id === songFilter
      );

    const matchesPage =
      pageFilter === "all" || item.page_id === pageFilter;

    return (
      matchesSearch &&
      matchesStage &&
      matchesSong &&
      matchesPage
    );
  });

  rows = [...rows].sort((a, b) => {
    switch (sortBy) {
      case "budget":
        return b.budget - a.budget;
      case "spent":
        return b.spent - a.spent;
      case "progress":
        return b.progress - a.progress;
      case "views":
        return b.totalViews - a.totalViews;
      case "likes":
        return b.totalLikes - a.totalLikes;
      case "averageViews":
        return b.averageViews - a.averageViews;
      case "engagement":
        return b.engagement - a.engagement;
      case "dueDate":
        if (!a.validDueDate && !b.validDueDate) return 0;
        if (!a.validDueDate) return 1;
        if (!b.validDueDate) return -1;
        return a.validDueDate - b.validDueDate;
      case "oldest":
        return new Date(a.created_at || 0) - new Date(b.created_at || 0);
      case "newest":
      default:
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    }
  });

  const resetFilters = () => {
    setStageFilter("all");
    setSongFilter("all");
    setPageFilter("all");
    setSortBy("newest");
  };

  const stageLabel = {
    unpaid: "Unpaid",
    pending: "Pending",
    completed: "Completed",
  };

  const stageColor = {
    unpaid: "gold",
    pending: "purple",
    completed: "green",
  };

  const renderDeadline = (item) => {
    if (!item.validDueDate) {
      return <span className="order-muted">No due date</span>;
    }

    const dateText = formatDueDate(item.due_date);

    if (item.deadlineStatus === "overdue") {
      return (
        <div className="order-deadline overdue">
          <div>
            <AlertTriangle size={13} />
            Overdue
          </div>
          <span>{dateText}</span>
          <small>{Math.abs(item.daysRemaining)} days late</small>
        </div>
      );
    }

    if (item.deadlineStatus === "upcoming") {
      return (
        <div className="order-deadline upcoming">
          <div>
            <Clock size={13} />
            {item.daysRemaining === 0
              ? "Due today"
              : `${item.daysRemaining} days left`}
          </div>
          <span>{dateText}</span>
        </div>
      );
    }

    if (item.deadlineStatus === "completed") {
      return (
        <div className="order-deadline completed">
          <div>
            <CheckCircle2 size={13} />
            Completed
          </div>
          <span>{dateText}</span>
        </div>
      );
    }

    return (
      <div className="order-deadline on-track">
        <div>On track</div>
        <span>{dateText}</span>
        <small>{item.daysRemaining} days left</small>
      </div>
    );
  };

  const addVideo = (item) => {
    const nextAllocation = item.allocations.find(
      (allocation) => allocation.remaining > 0
    );

    if (!nextAllocation) return;

    openModal("submissions", {
      order_id: item.id,
      song_id: nextAllocation.song_id,
    });
  };

  const hasFilters =
    stageFilter !== "all" ||
    songFilter !== "all" ||
    pageFilter !== "all" ||
    sortBy !== "newest";

  return (
    <div className="orders-page">
      <div className="orders-overview-strip">
        <div className="orders-overview-item">
          <div className="orders-overview-icon purple">
            <Music2 size={18} />
          </div>
          <div>
            <span>Total orders</span>
            <strong>{orders.length}</strong>
          </div>
        </div>

        <div className="orders-overview-item">
          <div className="orders-overview-icon blue">
            <Video size={18} />
          </div>
          <div>
            <span>Videos submitted</span>
            <strong>{totalVideos.toLocaleString("en-US")}</strong>
          </div>
        </div>

        <div className="orders-overview-item">
          <div className="orders-overview-icon green">
            <Eye size={18} />
          </div>
          <div>
            <span>Total views</span>
            <strong>{totalViews.toLocaleString("en-US")}</strong>
          </div>
        </div>

        <div className="orders-overview-item">
          <div className="orders-overview-icon gold">
            <Wallet size={18} />
          </div>
          <div>
            <span>Total spending</span>
            <strong>{money(totalSpend)}</strong>
          </div>
        </div>
      </div>

      <div className="order-stage-grid">
        {["unpaid", "pending", "completed"].map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() =>
              setStageFilter(stageFilter === stage ? "all" : stage)
            }
            className={`order-stage-card ${stage} ${
              stageFilter === stage ? "selected" : ""
            }`}
          >
            <div className="order-stage-top">
              <span>{stageLabel[stage]} orders</span>
              <span className={`order-stage-dot ${stage}`} />
            </div>

            <strong>{stageCounts[stage]}</strong>

            <span className="order-stage-footer">
              {stageFilter === stage ? "Showing this stage" : "Click to filter"}
            </span>
          </button>
        ))}
      </div>

      <div className="orders-filter-panel">
        <div className="orders-filter-heading">
          <div>
            <Filter size={16} />
            <strong>Filters & sorting</strong>
          </div>

          {hasFilters && (
            <button
              type="button"
              className="orders-reset-button"
              onClick={resetFilters}
            >
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>

        <div className="orders-filter-grid">
          <label className="orders-filter-field">
            <span>Order stage</span>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
            >
              <option value="all">All stages</option>
              <option value="unpaid">Unpaid</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </label>

          <label className="orders-filter-field">
            <span>Song</span>
            <select
              value={songFilter}
              onChange={(e) => setSongFilter(e.target.value)}
            >
              <option value="all">All songs</option>
              {allSongs.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.name}
                </option>
              ))}
            </select>
          </label>

          <label className="orders-filter-field">
            <span>Editor</span>
            <select
              value={pageFilter}
              onChange={(e) => setPageFilter(e.target.value)}
            >
              <option value="all">All editors</option>
              {pages.map((page) => (
                <option key={page.id} value={page.id}>
                  {page.username}
                </option>
              ))}
            </select>
          </label>

          <label className="orders-filter-field">
            <span>Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="dueDate">Earliest due date</option>
              <option value="budget">Highest budget</option>
              <option value="spent">Highest spending</option>
              <option value="progress">Highest progress</option>
              <option value="views">Highest views</option>
              <option value="likes">Highest likes</option>
              <option value="averageViews">Highest average views</option>
              <option value="engagement">Highest engagement</option>
            </select>
          </label>
        </div>
      </div>

      <div className="orders-results-heading">
        <div>
          <h3>Campaign orders</h3>
          <p>
            Showing <strong>{rows.length}</strong> of {orders.length} orders
          </p>
        </div>

        <span className="orders-results-count">
          {rows.length} results
        </span>
      </div>

      <div className="orders-table-panel">
        <div className="table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order / Editor</th>
                <th>Songs & targets</th>
                <th>Progress</th>
                <th>Rate / video</th>
                <th>Order total</th>
                <th>Budget</th>
                <th>Spent</th>
                <th>Remaining</th>
                <th>Views</th>
                <th>Likes</th>
                <th>Avg. views</th>
                <th>Engagement</th>
                <th>Due date</th>
                <th>Payment</th>
                <th>Stage</th>
                <th>Videos</th>
                <th>Brief</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {rows.map((item) => {
                const page = getPage(item.page_id);

                const canMarkPaid =
                  (isAdmin || isManager) &&
                  item.payment_status !== "paid" &&
                  item.expected > 0 &&
                  typeof updateOrderPayment === "function";

                const canAddVideo =
                  (isAdmin || isManager) &&
                  item.stage === "pending" &&
                  item.remaining > 0;

                return (
                  <tr key={item.id}>
                    <td>
                      <div className="order-name-cell">
                        <strong>{item.name}</strong>
                        <span>{page?.username || "No editor"}</span>
                        {page?.paypal_email && (
                          <small>{page.paypal_email}</small>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="order-song-list">
                        {item.allocations.map((allocation) => (
                          <div
                            key={allocation.song_id}
                            className="order-song-item"
                          >
                            <strong>
                              {allocation.song?.name || "Unknown song"}
                            </strong>
                            <span>
                              {allocation.submitted} / {allocation.expected}
                              <em>
                                {allocation.remaining} left
                              </em>
                            </span>
                          </div>
                        ))}

                        {!item.allocations.length && (
                          <span className="order-muted">
                            No songs assigned
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="order-progress-cell">
                        <div className="order-progress-label">
                          <strong>
                            {item.submitted} / {item.expected}
                          </strong>
                          <span>{item.progress}%</span>
                        </div>

                        <div className="order-progress-track">
                          <div
                            className="order-progress-fill"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>

                        <small>
                          {item.remaining === 0 && item.expected > 0
                            ? "Target reached"
                            : `${item.remaining} remaining`}
                        </small>
                      </div>
                    </td>

                    <td>{money(item.rate)}</td>
                    <td>
                      <strong className="order-money">
                        {money(item.orderTotal)}
                      </strong>
                    </td>
                    <td>{money(item.budget)}</td>
                    <td>{money(item.spent)}</td>

                    <td>
                      <span className={item.overBudget ? "order-danger" : "order-purple"}>
                        {money(item.budgetRemaining)}
                      </span>
                      {item.overBudget && (
                        <small className="order-overbudget">
                          Over budget
                        </small>
                      )}
                    </td>

                    <td>{item.totalViews.toLocaleString("en-US")}</td>
                    <td>{item.totalLikes.toLocaleString("en-US")}</td>
                    <td>{item.averageViews.toLocaleString("en-US")}</td>

                    <td>
                      <span className="order-purple">
                        {item.engagement}%
                      </span>
                    </td>

                    <td>{renderDeadline(item)}</td>

                    <td>
                      <div className="order-payment-cell">
                        <span
                          className={`order-payment-pill ${
                            item.payment_status === "paid" ? "paid" : "unpaid"
                          }`}
                        >
                          {item.payment_status === "paid" ? "Paid" : "Unpaid"}
                        </span>

                        {canMarkPaid && (
                          <button
                            type="button"
                            className="order-pay-button"
                            onClick={() => updateOrderPayment(item.id)}
                          >
                            Mark as paid
                          </button>
                        )}
                      </div>
                    </td>

                    <td>
                      <span className={`order-stage-pill ${stageColor[item.stage] || "purple"}`}>
                        <span />
                        {stageLabel[item.stage] || "—"}
                      </span>
                    </td>

                    <td>
                      {canAddVideo ? (
                        <button
                          type="button"
                          className="order-add-video-button"
                          onClick={() => addVideo(item)}
                        >
                          <Plus size={14} />
                          Add video
                        </button>
                      ) : (
                        <span className="order-muted">
                          {item.stage === "completed" ? "All submitted" : "—"}
                        </span>
                      )}
                    </td>

                    <td>
                      {item.brief ? (
                        <button
                          type="button"
                          className="order-brief-button"
                          onClick={() => setSelectedBrief(item)}
                        >
                          <FileText size={14} />
                          View brief
                        </button>
                      ) : (
                        <span className="order-muted">No brief</span>
                      )}
                    </td>

                    {isAdmin && (
                      <td>
                        <Actions
                          edit={() => openModal("orders", item)}
                          remove={() => deleteRecord("orders", item.id)}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!rows.length && (
            <Empty text="No orders found. Try changing your filters or create your first order." />
          )}
        </div>
      </div>

      {selectedBrief && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setSelectedBrief(null)
          }
        >
          <div className="modal-card premium-modal">
            <div className="modal-heading premium-modal-heading">
              <div>
                <div className="modal-eyebrow">CAMPAIGN DETAILS</div>
                <h2>{selectedBrief.name}</h2>
                <p>Campaign brief & instructions</p>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedBrief(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="premium-modal-body">
              <div className="order-brief-content">
                {selectedBrief.brief}
              </div>
            </div>

            <div className="modal-footer premium-modal-footer">
              <button
                type="button"
                className="primary-button"
                onClick={() => setSelectedBrief(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
