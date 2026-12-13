
import { useMemo, useState } from "react";
import { Actions, Empty, Status } from "../components/Shared";
import {
  X,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

export default function Orders({
  orders,
  submissions,
  search,
  getSong,
  getPage,
  openModal,
  deleteRecord,
  money,
  isAdmin = false,
}) {
  const [selectedBrief, setSelectedBrief] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [songFilter, setSongFilter] = useState("all");
  const [pageFilter, setPageFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const query = search.toLowerCase().trim();

  // DATE HELPERS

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

  // FILTER OPTIONS

  const statuses = [
    ...new Set(orders.map((item) => item.status).filter(Boolean)),
  ];

  const songs = [
    ...new Map(
      orders
        .map((item) => getSong(item.song_id))
        .filter(Boolean)
        .map((song) => [song.id, song])
    ).values(),
  ];

  const pages = [
    ...new Map(
      orders
        .map((item) => getPage(item.page_id))
        .filter(Boolean)
        .map((page) => [page.id, page])
    ).values(),
  ];

  // CAMPAIGN DATA

  const campaignRows = useMemo(() => {
    return orders.map((item) => {
      const campaignSubmissions = submissions.filter(
        (sub) => sub.order_id === item.id
      );

      const submitted = campaignSubmissions.length;
      const expected = Number(item.expected_videos || 0);
      const remaining = Math.max(expected - submitted, 0);

      const progress =
        expected > 0
          ? Math.min(Math.round((submitted / expected) * 100), 100)
          : 0;

      const budget = Number(item.budget || 0);

      const spent = campaignSubmissions.reduce(
        (sum, sub) => sum + Number(sub.rate || 0),
        0
      );

      const budgetRemaining = budget - spent;

      const budgetProgress =
        budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;

      const totalViews = campaignSubmissions.reduce(
        (sum, sub) => sum + Number(sub.views || 0),
        0
      );

      const totalLikes = campaignSubmissions.reduce(
        (sum, sub) => sum + Number(sub.likes || 0),
        0
      );

      const averageViews = submitted
        ? Math.round(totalViews / submitted)
        : 0;

      const engagement = totalViews
        ? Number(((totalLikes / totalViews) * 100).toFixed(2))
        : 0;

      const dueDate = item.due_date
        ? new Date(`${item.due_date}T00:00:00`)
        : null;

      const validDueDate =
        dueDate && !Number.isNaN(dueDate.getTime())
          ? dueDate
          : null;

      const daysRemaining = validDueDate
        ? Math.round(
            (validDueDate - today) / (1000 * 60 * 60 * 24)
          )
        : null;

      let deadlineStatus = "none";

      if (validDueDate && item.status === "active" && remaining > 0) {
        if (daysRemaining < 0) {
          deadlineStatus = "overdue";
        } else if (daysRemaining <= 7) {
          deadlineStatus = "upcoming";
        } else {
          deadlineStatus = "on-track";
        }
      } else if (validDueDate && remaining === 0) {
        deadlineStatus = "completed";
      }

      return {
        ...item,
        submitted,
        expected,
        remaining,
        progress,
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
      };
    });
  }, [orders, submissions]);

  // SEARCH AND FILTERS

  let rows = campaignRows.filter((item) => {
    const song = getSong(item.song_id);
    const page = getPage(item.page_id);

    const matchesSearch = [
      item.name,
      item.status,
      item.notes,
      item.brief,
      item.budget,
      item.totalViews,
      item.totalLikes,
      item.due_date,
      song?.name,
      page?.username,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    );

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    const matchesSong =
      songFilter === "all" || item.song_id === songFilter;

    const matchesPage =
      pageFilter === "all" || item.page_id === pageFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesSong &&
      matchesPage
    );
  });

  // SORTING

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

      case "dueDate": {
        if (!a.validDueDate && !b.validDueDate) return 0;
        if (!a.validDueDate) return 1;
        if (!b.validDueDate) return -1;

        return a.validDueDate - b.validDueDate;
      }

      case "oldest":
        return (
          new Date(a.created_at || 0) -
          new Date(b.created_at || 0)
        );

      case "newest":
      default:
        return (
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
        );
    }
  });

  const resetFilters = () => {
    setStatusFilter("all");
    setSongFilter("all");
    setPageFilter("all");
    setSortBy("newest");
  };

  const selectStyle = {
    minWidth: 155,
    maxWidth: "100%",
  };

  // DEADLINE DISPLAY

  const renderDeadline = (item) => {
    if (!item.validDueDate) {
      return <span style={{ color: "#898194" }}>No due date</span>;
    }

    const dateText = formatDueDate(item.due_date);

    if (item.deadlineStatus === "overdue") {
      return (
        <div style={{ minWidth: 115 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              color: "#ff7777",
              fontWeight: 600,
              fontSize: 12,
            }}
          >
            <AlertTriangle size={13} />
            Overdue
          </div>

          <div
            style={{
              color: "#aaa",
              fontSize: 11,
              marginTop: 5,
            }}
          >
            {dateText}
          </div>

          <div
            style={{
              color: "#ff7777",
              fontSize: 10,
              marginTop: 3,
            }}
          >
            {Math.abs(item.daysRemaining)} days late
          </div>
        </div>
      );
    }

    if (item.deadlineStatus === "upcoming") {
      return (
        <div style={{ minWidth: 115 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              color: "#e9bc68",
              fontWeight: 600,
              fontSize: 12,
            }}
          >
            <Clock size={13} />
            {item.daysRemaining === 0
              ? "Due today"
              : `${item.daysRemaining} days left`}
          </div>

          <div
            style={{
              color: "#aaa",
              fontSize: 11,
              marginTop: 5,
            }}
          >
            {dateText}
          </div>
        </div>
      );
    }

    if (item.deadlineStatus === "completed") {
      return (
        <div style={{ minWidth: 115 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              color: "#65d6a0",
              fontWeight: 600,
              fontSize: 12,
            }}
          >
            <CheckCircle2 size={13} />
            Completed
          </div>

          <div
            style={{
              color: "#aaa",
              fontSize: 11,
              marginTop: 5,
            }}
          >
            {dateText}
          </div>
        </div>
      );
    }

    return (
      <div style={{ minWidth: 115 }}>
        <div
          style={{
            color: "#65d6a0",
            fontWeight: 600,
            fontSize: 12,
          }}
        >
          On track
        </div>

        <div
          style={{
            color: "#aaa",
            fontSize: 11,
            marginTop: 5,
          }}
        >
          {dateText}
        </div>

        <div
          style={{
            color: "#898194",
            fontSize: 10,
            marginTop: 3,
          }}
        >
          {item.daysRemaining} days left
        </div>
      </div>
    );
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
          marginBottom: 18,
        }}
      >
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Statuses</option>

          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={songFilter}
          onChange={(e) => setSongFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Songs</option>

          {songs.map((song) => (
            <option key={song.id} value={song.id}>
              {song.name}
            </option>
          ))}
        </select>

        <select
          value={pageFilter}
          onChange={(e) => setPageFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Editors</option>

          {pages.map((page) => (
            <option key={page.id} value={page.id}>
              {page.username}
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
          <option value="dueDate">Earliest Due Date</option>
          <option value="budget">Highest Budget</option>
          <option value="spent">Highest Spending</option>
          <option value="progress">Highest Progress</option>
          <option value="views">Highest Views</option>
          <option value="likes">Highest Likes</option>
          <option value="averageViews">Highest Average Views</option>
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
        Showing {rows.length} of {orders.length} campaigns
      </div>

      {/* ORDERS TABLE */}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Song</th>
              <th>Page / Editor</th>
              <th>Progress</th>
              <th>Due Date</th>
              <th>Rate / Video</th>
              <th>Budget</th>
              <th>Spent</th>
              <th>Remaining</th>
              <th>Views</th>
              <th>Likes</th>
              <th>Avg. Views</th>
              <th>Engagement</th>
              <th>Brief</th>
              <th>Status</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                </td>

                <td>
                  {getSong(item.song_id)?.name || "—"}
                </td>

                <td>
                  {getPage(item.page_id)?.username || "—"}
                </td>

                <td>
                  <div style={{ minWidth: 125 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                        marginBottom: 7,
                        fontSize: 11,
                      }}
                    >
                      <strong>
                        {item.submitted} / {item.expected}
                      </strong>

                      <span style={{ color: "#b99aff" }}>
                        {item.progress}%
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
                          background: "#9b6be8",
                          borderRadius: 20,
                          transition: "width .3s ease",
                        }}
                      />
                    </div>

                    <div
                      style={{
                        marginTop: 6,
                        color: "#898194",
                        fontSize: 10,
                      }}
                    >
                      {item.remaining === 0
                        ? "Target reached"
                        : `${item.remaining} remaining`}
                    </div>
                  </div>
                </td>

                <td>{renderDeadline(item)}</td>

                <td>{money(item.rate_per_video)}</td>

                <td>{money(item.budget)}</td>

                <td>
                  <div style={{ minWidth: 105 }}>
                    <strong>{money(item.spent)}</strong>

                    {item.budget > 0 && (
                      <div
                        style={{
                          height: 5,
                          width: "100%",
                          marginTop: 7,
                          background: "#30283c",
                          borderRadius: 20,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${item.budgetProgress}%`,
                            background: item.overBudget
                              ? "#ef6464"
                              : "#9b6be8",
                            borderRadius: 20,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </td>

                <td>
                  <span
                    style={{
                      color: item.overBudget ? "#ff7777" : "#b99aff",
                      fontWeight: 600,
                    }}
                  >
                    {money(item.budgetRemaining)}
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
                  <strong>
                    {item.totalViews.toLocaleString("en-US")}
                  </strong>
                </td>

                <td>
                  {item.totalLikes.toLocaleString("en-US")}
                </td>

                <td>
                  {item.averageViews.toLocaleString("en-US")}
                </td>

                <td>
                  <span
                    style={{
                      color: "#b99aff",
                      fontWeight: 600,
                    }}
                  >
                    {item.engagement}%
                  </span>
                </td>

                <td>
                  {item.brief ? (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setSelectedBrief(item)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        whiteSpace: "nowrap",
                      }}
                    >
                      <FileText size={14} />
                      View Brief
                    </button>
                  ) : (
                    <span style={{ color: "#898194" }}>
                      No brief
                    </span>
                  )}
                </td>

                <td>
                  <Status value={item.status} />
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
            ))}
          </tbody>
        </table>

        {!rows.length && (
          <Empty text="No orders found. Try changing your filters or create your first order." />
        )}
      </div>

      {/* CAMPAIGN BRIEF MODAL */}

      {selectedBrief && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setSelectedBrief(null)
          }
        >
          <div className="modal-card">
            <div className="modal-heading">
              <div>
                <h2>{selectedBrief.name}</h2>
                <p>Campaign Brief & Instructions</p>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedBrief(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                padding: 16,
                background: "#0d0b15",
                border: "1px solid #30283c",
                borderRadius: 10,
                color: "#e5e0ed",
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                maxHeight: "55vh",
                overflowY: "auto",
              }}
            >
              {selectedBrief.brief}
            </div>

            <div className="modal-footer">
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
    </>
  );
}
