
import { useMemo, useState } from "react";
import { Actions, Empty } from "../components/Shared";
import {
  Music2,
  Video,
  Eye,
  Heart,
  Layers3,
  ExternalLink,
  Wallet,
} from "lucide-react";

export default function Songs({
  songs = [],
  orders = [],
  submissions = [],
  orderSongs = [],
  search = "",
  openModal,
  deleteRecord,
  number,
  isAdmin = false,
}) {
  const [sortBy, setSortBy] = useState("newest");

  const songStats = useMemo(() => {
    return songs.map((song) => {
      const allocations = orderSongs.filter(
        (allocation) => allocation.song_id === song.id
      );

      const allocatedOrderIds = new Set(
        allocations.map((allocation) => allocation.order_id)
      );

      const songOrders = orders.filter((order) =>
        allocatedOrderIds.has(order.id)
      );

      const legacyOrders = orders.filter(
        (order) =>
          order.song_id === song.id &&
          !allocatedOrderIds.has(order.id)
      );

      const allSongOrders = [...songOrders, ...legacyOrders];

      const totalBudget = allSongOrders.reduce((sum, order) => {
        const allocation = allocations.find(
          (item) => item.order_id === order.id
        );

        const videos = allocation
          ? Number(allocation.expected_videos || 0)
          : Number(order.expected_videos || 0);

        return sum + videos * Number(order.rate_per_video || 0);
      }, 0);

      const orderIds = new Set(
        allSongOrders.map((order) => order.id)
      );

      const songSubmissions = submissions.filter(
        (submission) =>
          orderIds.has(submission.order_id) &&
          (!submission.song_id || submission.song_id === song.id)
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
        campaignCount: allSongOrders.length,
        videoCount: songSubmissions.length,
        totalBudget,
        totalViews,
        totalLikes,
      };
    });
  }, [songs, orders, orderSongs, submissions]);

  const query = String(search).toLowerCase().trim();

  const filteredRows = songStats.filter((item) =>
    [
      item.name,
      item.song_url,
      item.campaignCount,
      item.videoCount,
      item.totalBudget,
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

      case "budget":
        return b.totalBudget - a.totalBudget;

      case "views":
        return b.totalViews - a.totalViews;

      case "likes":
        return b.totalLikes - a.totalLikes;

      case "newest":
      default:
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    }
  });

  const totalCampaigns = songStats.reduce(
    (sum, song) => sum + song.campaignCount,
    0
  );

  const totalVideos = songStats.reduce(
    (sum, song) => sum + song.videoCount,
    0
  );

  const totalBudget = songStats.reduce(
    (sum, song) => sum + song.totalBudget,
    0
  );

  const totalViews = songStats.reduce(
    (sum, song) => sum + song.totalViews,
    0
  );

  const totalLikes = songStats.reduce(
    (sum, song) => sum + song.totalLikes,
    0
  );

  const money = (value) =>
    "$" +
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="songs-page">
      <div className="songs-overview-grid">
        <div className="songs-stat-card">
          <div className="songs-stat-icon purple">
            <Music2 size={18} />
          </div>
          <div>
            <span>Total songs</span>
            <strong>{number(songs.length)}</strong>
          </div>
        </div>

        <div className="songs-stat-card">
          <div className="songs-stat-icon blue">
            <Layers3 size={18} />
          </div>
          <div>
            <span>Total campaigns</span>
            <strong>{number(totalCampaigns)}</strong>
          </div>
        </div>

        <div className="songs-stat-card">
          <div className="songs-stat-icon green">
            <Video size={18} />
          </div>
          <div>
            <span>Videos submitted</span>
            <strong>{number(totalVideos)}</strong>
          </div>
        </div>

        <div className="songs-stat-card">
          <div className="songs-stat-icon gold">
            <Eye size={18} />
          </div>
          <div>
            <span>Total views</span>
            <strong>{number(totalViews)}</strong>
          </div>
        </div>
      </div>

      <div className="songs-toolbar">
        <div>
          <h3>Music library</h3>
          <p>
            Showing <strong>{number(rows.length)}</strong> of{" "}
            {number(songs.length)} songs
          </p>
        </div>

        <label className="songs-sort-control">
          <span>Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Song name A to Z</option>
            <option value="campaigns">Most campaigns</option>
            <option value="videos">Most videos</option>
            <option value="budget">Highest budget</option>
            <option value="views">Most views</option>
            <option value="likes">Most likes</option>
          </select>
        </label>
      </div>

      <div className="songs-table-panel">
        <div className="table-wrap">
          <table className="songs-table">
            <thead>
              <tr>
                <th>Song</th>
                <th>Song link</th>
                <th>Campaigns</th>
                <th>Videos</th>
                <th>Budget</th>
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
                    <div className="songs-name-cell">
                      <div className="songs-name-icon">
                        <Music2 size={16} />
                      </div>
                      <strong>{item.name}</strong>
                    </div>
                  </td>

                  <td>
                    {item.song_url ? (
                      <a
                        href={item.song_url}
                        target="_blank"
                        rel="noreferrer"
                        className="songs-link"
                      >
                        Open link
                        <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="songs-muted">No link</span>
                    )}
                  </td>

                  <td>
                    <span className="songs-number">
                      {number(item.campaignCount)}
                    </span>
                  </td>

                  <td>
                    <span className="songs-number">
                      {number(item.videoCount)}
                    </span>
                  </td>

                  <td>
                    <span className="songs-metric budget">
                      <Wallet size={13} />
                      {money(item.totalBudget)}
                    </span>
                  </td>

                  <td>
                    <span className="songs-metric views">
                      <Eye size={13} />
                      {number(item.totalViews)}
                    </span>
                  </td>

                  <td>
                    <span className="songs-metric likes">
                      <Heart size={13} />
                      {number(item.totalLikes)}
                    </span>
                  </td>

                  <td>
                    <span className="songs-date">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString()
                        : "—"}
                    </span>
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

      <div className="songs-bottom-summary">
        <div>
          <Wallet size={16} />
          <span>Total allocated budget across the library</span>
        </div>
        <strong>{money(totalBudget)}</strong>
      </div>

      <div className="songs-bottom-summary">
        <div>
          <Heart size={16} />
          <span>Total likes across the library</span>
        </div>
        <strong>{number(totalLikes)}</strong>
      </div>
    </div>
  );
}
