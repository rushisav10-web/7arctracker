
import { useMemo, useState } from "react";
import { Actions, Empty } from "../components/Shared";

export default function Songs({
  songs,
  orders,
  submissions,
  search,
  openModal,
  deleteRecord,
  number,
  isAdmin = false,
}) {
  const [sortBy, setSortBy] = useState("newest");

  const songStats = useMemo(() => {
    return songs.map((song) => {
      const songOrders = orders.filter(
        (order) => order.song_id === song.id
      );

      const orderIds = new Set(
        songOrders.map((order) => order.id)
      );

      const songSubmissions = submissions.filter(
        (submission) => orderIds.has(submission.order_id)
      );

      const totalViews = songSubmissions.reduce(
        (sum, item) => sum + Number(item.views || 0),
        0
      );

      const totalLikes = songSubmissions.reduce(
        (sum, item) => sum + Number(item.likes || 0),
        0
      );

      return {
        ...song,
        campaignCount: songOrders.length,
        videoCount: songSubmissions.length,
        totalViews,
        totalLikes,
      };
    });
  }, [songs, orders, submissions]);

  const query = search.toLowerCase().trim();

  const filteredRows = songStats.filter((item) =>
    [
      item.name,
      item.song_url,
      item.campaignCount,
      item.videoCount,
      item.totalViews,
      item.totalLikes,
    ].some((field) =>
      String(field || "").toLowerCase().includes(query)
    )
  );

  const rows = [...filteredRows].sort((a, b) => {
    switch (sortBy) {
      case "oldest":
        return new Date(a.created_at || 0) - new Date(b.created_at || 0);

      case "name":
        return String(a.name || "").localeCompare(
          String(b.name || "")
        );

      case "campaigns":
        return b.campaignCount - a.campaignCount;

      case "videos":
        return b.videoCount - a.videoCount;

      case "views":
        return b.totalViews - a.totalViews;

      case "likes":
        return b.totalLikes - a.totalLikes;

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
        <strong>
          {number(rows.length)} Songs found
        </strong>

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
          <option value="name">Song name A to Z</option>
          <option value="campaigns">Most campaigns</option>
          <option value="videos">Most videos</option>
          <option value="views">Most views</option>
          <option value="likes">Most likes</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Song</th>
              <th>Song link</th>
              <th>Campaigns</th>
              <th>Videos</th>
              <th>Total views</th>
              <th>Total likes</th>
              <th>Created</th>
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
                  {item.song_url ? (
                    <a
                      href={item.song_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open link ↗
                    </a>
                  ) : (
                    "—"
                  )}
                </td>

                <td>{number(item.campaignCount)}</td>

                <td>{number(item.videoCount)}</td>

                <td>{number(item.totalViews)}</td>

                <td>{number(item.totalLikes)}</td>

                <td>
                  {item.created_at
                    ? new Date(item.created_at).toLocaleDateString()
                    : "—"}
                </td>

                {isAdmin && (
                  <td>
                    <Actions
                      edit={() => openModal("songs", item)}
                      remove={() => deleteRecord("songs", item.id)}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {!rows.length && (
          <Empty text="No songs found. Add your first song." />
        )}
      </div>
    </div>
  );
}
