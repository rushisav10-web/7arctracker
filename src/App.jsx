
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  LayoutDashboard,
  ClipboardList,
  Music2,
  Users,
  CreditCard,
  BarChart3,
  Search,
  Download,
  Upload,
  History,
} from "lucide-react";

import { supabase } from "./supabase";
import "./App.css";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Modal from "./components/Modal";

import Overview from "./sections/Overview";
import Orders from "./sections/Orders";
import Songs from "./sections/Songs";
import Pages from "./sections/Pages";
import Payments from "./sections/Payments";
import Reports from "./sections/Reports";

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "songs", label: "Songs", icon: Music2 },
  { id: "pages", label: "Pages & Editors", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
  { id: "activity", label: "Activity Log", icon: History },
];

const titles = {
  overview: "Overview",
  orders: "Orders",
  songs: "Songs",
  pages: "Pages & Editors",
  submissions: "Video Submissions",
  payments: "Payments",
  reports: "Reports & Analytics",
  activity: "Activity Log",
};

const addButtons = {
  orders: "Add Order",
  songs: "Add Song",
  pages: "Add Page",
};

const entityLabels = {
  songs: "Song",
  pages: "Editor",
  orders: "Campaign",
  submissions: "Submission",
};

function money(value) {
  return (
    "$" +
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function number(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getOrderSongAllocations(order, orderSongs) {
  const allocations = orderSongs.filter(
    (item) => item.order_id === order.id
  );

  if (allocations.length > 0) return allocations;

  if (order.song_id) {
    return [
      {
        id: `legacy-${order.id}`,
        order_id: order.id,
        song_id: order.song_id,
        expected_videos: Number(order.expected_videos || 0),
        legacy: true,
      },
    ];
  }

  return [];
}

function getOrderTotalVideos(order, orderSongs) {
  return getOrderSongAllocations(order, orderSongs).reduce(
    (sum, item) => sum + Number(item.expected_videos || 0),
    0
  );
}

function orderAmount(order, orderSongs) {
  return (
    Number(order?.rate_per_video || 0) *
    getOrderTotalVideos(order, orderSongs)
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const [songs, setSongs] = useState([]);
  const [pages, setPages] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderSongs, setOrderSongs] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  const [active, setActive] = useState("overview");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const [reportPeriod, setReportPeriod] = useState("30");

  const backupInputRef = useRef(null);

  const isAdmin = profile?.role === "admin";
  const isManager = profile?.role === "manager";
  const canAccessDashboard = isAdmin || isManager;

  const visibleSections = isAdmin
    ? sections
    : sections.filter((item) => item.id !== "activity");

  // --------------------------------
  // LOAD DATABASE DATA
  // --------------------------------

  const loadData = useCallback(async (role) => {
    setRefreshing(true);

    try {
      const queries = [
        supabase
          .from("songs")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("pages")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("order_songs")
          .select("*"),

        supabase
          .from("submissions")
          .select("*")
          .order("created_at", { ascending: false }),
      ];

      if (role === "admin") {
        queries.push(
          supabase
            .from("activity_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(500)
        );
      }

      const results = await Promise.all(queries);
      const failed = results.find((result) => result.error);

      if (failed) throw failed.error;

      setSongs(results[0].data || []);
      setPages(results[1].data || []);
      setOrders(results[2].data || []);
      setOrderSongs(results[3].data || []);
      setSubmissions(results[4].data || []);

      if (role === "admin") {
        setActivityLogs(results[5]?.data || []);
      } else {
        setActivityLogs([]);
      }
    } catch (error) {
      console.error("Database loading error:", error);
      alert(error.message || "Could not load tracker data.");
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  // --------------------------------
  // AUTHENTICATION
  // --------------------------------

  useEffect(() => {
    let mounted = true;

    async function getInitialSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) setAuthError(error.message);

      setUser(data?.session?.user || null);

      if (!data?.session?.user) {
        setLoading(false);
      }
    }

    getInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);

      if (!session?.user) {
        setProfile(null);
        setSongs([]);
        setPages([]);
        setOrders([]);
        setOrderSongs([]);
        setSubmissions([]);
        setActivityLogs([]);
        setActive("overview");
        setModal(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // --------------------------------
  // LOAD USER PROFILE
  // --------------------------------

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setAuthError("");

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!mounted) return;

      if (error) {
        setAuthError(error.message);
        setProfile(null);
        setLoading(false);
        return;
      }

      setProfile(data);

      if (data?.role === "admin" || data?.role === "manager") {
        await loadData(data.role);
      } else {
        setLoading(false);
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [user, loadData]);

  // --------------------------------
  // ACTIVITY LOGGER
  // --------------------------------

  async function logActivity(action, entityType, entityName, details = "") {
    if (!user) return;

    if (
      !isAdmin &&
      !(isManager && action === "Payment Updated" && entityType === "Payment")
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("activity_logs")
        .insert({
          action,
          entity_type: entityType,
          entity_name: entityName || "Unnamed record",
          details,
          created_by: user.id,
        });

      if (error) {
        console.error("Activity log error:", error);
      }
    } catch (error) {
      console.error("Activity log error:", error);
    }
  }

  function getRecordName(table, id) {
    const collections = {
      songs,
      pages,
      orders,
      submissions,
    };

    const record = collections[table]?.find(
      (item) => item.id === id
    );

    if (!record) return "Unknown record";

    if (table === "songs") return record.name || "Unnamed song";
    if (table === "pages") return record.username || "Unnamed editor";
    if (table === "orders") return record.name || "Unnamed campaign";
    if (table === "submissions") return record.video_url || "Video submission";

    return "Unknown record";
  }

  // --------------------------------
  // BACKUP EXPORT
  // --------------------------------

  function exportBackup() {
    if (!isAdmin) return;

    const backup = {
      app: "7arcmedia Tracker",
      version: 2,
      exported_at: new Date().toISOString(),
      data: {
        songs,
        pages,
        orders,
        order_songs: orderSongs,
        submissions,
        activity_logs: activityLogs,
      },
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `7arcmedia-tracker-backup-${date}.json`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  // --------------------------------
  // BACKUP RESTORE
  // --------------------------------

  async function restoreBackup(event) {
    if (!isAdmin) return;

    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setRestoring(true);

      const fileText = await file.text();
      const backup = JSON.parse(fileText);
      const data = backup?.data;

      if (
        backup?.app !== "7arcmedia Tracker" ||
        !data ||
        !Array.isArray(data.songs) ||
        !Array.isArray(data.pages) ||
        !Array.isArray(data.orders) ||
        !Array.isArray(data.submissions)
      ) {
        throw new Error(
          "This file is not a valid 7arcmedia Tracker backup."
        );
      }

      const tables = [
        { name: "songs", rows: data.songs },
        { name: "pages", rows: data.pages },
        { name: "orders", rows: data.orders },
        {
          name: "order_songs",
          rows: Array.isArray(data.order_songs)
            ? data.order_songs
            : [],
        },
        { name: "submissions", rows: data.submissions },
        {
          name: "activity_logs",
          rows: Array.isArray(data.activity_logs)
            ? data.activity_logs
            : [],
        },
      ];

      const invalidTable = tables.find(({ rows }) =>
        rows.some((item) => !item || !item.id)
      );

      if (invalidTable) {
        throw new Error(
          "The backup contains records without valid IDs."
        );
      }

      const totalRecords = tables.reduce(
        (sum, table) => sum + table.rows.length,
        0
      );

      if (totalRecords === 0) {
        throw new Error("This backup does not contain any records.");
      }

      const confirmed = window.confirm(
        `Restore this backup?\n\n` +
        `Songs: ${data.songs.length}\n` +
        `Editors: ${data.pages.length}\n` +
        `Campaigns: ${data.orders.length}\n` +
        `Song allocations: ${tables[3].rows.length}\n` +
        `Submissions: ${data.submissions.length}\n` +
        `Activity logs: ${tables[5].rows.length}\n\n` +
        `Existing records with matching IDs will be updated. ` +
        `Missing records will be added. Other records will not be deleted.`
      );

      if (!confirmed) return;

      const restoreOrder = [
        "songs",
        "pages",
        "orders",
        "order_songs",
        "submissions",
        "activity_logs",
      ];

      for (const tableName of restoreOrder) {
        const table = tables.find((item) => item.name === tableName);
        if (!table || table.rows.length === 0) continue;

        const { error } = await supabase
          .from(table.name)
          .upsert(table.rows, { onConflict: "id" });

        if (error) {
          throw new Error(
            `Could not restore ${table.name}: ${error.message}`
          );
        }
      }

      await loadData("admin");

      alert(
        `Backup restored successfully!\n\n${totalRecords} records processed.`
      );
    } catch (error) {
      console.error("Backup restore error:", error);
      alert(error.message || "Could not restore this backup.");
    } finally {
      setRestoring(false);

      if (backupInputRef.current) {
        backupInputRef.current.value = "";
      }
    }
  }

  // --------------------------------
  // AUTH ACTIONS
  // --------------------------------

  async function handleLogin(e) {
    e.preventDefault();

    setLoggingIn(true);
    setAuthError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) setAuthError(error.message);

    setLoggingIn(false);
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setActive("overview");
  }

  // --------------------------------
  // RELATED RECORD HELPERS
  // --------------------------------

  const getSong = (id) =>
    songs.find((item) => item.id === id);

  const getPage = (id) =>
    pages.find((item) => item.id === id);

  const getOrder = (id) =>
    orders.find((item) => item.id === id);

  const getOrderSongs = (orderId) => {
    const order = orders.find((item) => item.id === orderId);
    if (!order) return [];

    return getOrderSongAllocations(order, orderSongs);
  };

  const getSongSubmissionCount = (orderId, songId) => {
    const order = orders.find((item) => item.id === orderId);

    return submissions.filter((submission) => {
      if (submission.order_id !== orderId) return false;

      if (submission.song_id) {
        return submission.song_id === songId;
      }

      return order?.song_id === songId;
    }).length;
  };

  // Total budget still available for a song. Existing allocations from the
  // order being edited are excluded so editing does not double-count them.
  const getSongBudgetUsed = (songId, excludeOrderId = null) => {
    return orders.reduce((total, order) => {
      if (order.id === excludeOrderId) return total;

      const allocation = getOrderSongAllocations(order, orderSongs).find(
        (item) => item.song_id === songId
      );

      if (!allocation) return total;

      return total +
        Number(order.rate_per_video || 0) *
        Number(allocation.expected_videos || 0);
    }, 0);
  };

  const getSongBudgetRemaining = (songId, excludeOrderId = null) => {
    const song = songs.find((item) => item.id === songId);
    if (!song) return 0;

    const budget = Number(song.budget || 0);
    return Math.max(0, budget - getSongBudgetUsed(songId, excludeOrderId));
  };

  const getSongRemaining = (orderId, songIdOrAllocation) => {
    const allocation =
      typeof songIdOrAllocation === "string"
        ? getOrderSongs(orderId).find(
            (item) => item.song_id === songIdOrAllocation
          )
        : songIdOrAllocation;

    if (!allocation) return 0;

    const expected = Number(allocation.expected_videos || 0);
    const submitted = getSongSubmissionCount(
      orderId,
      allocation.song_id
    );

    return Math.max(0, expected - submitted);
  };

  const getOrderRemaining = (orderId) => {
    const order = typeof orderId === "string"
      ? getOrder(orderId)
      : orderId;

    if (!order) return 0;

    return getOrderSongAllocations(order, orderSongs).reduce(
      (sum, allocation) =>
        sum + getSongRemaining(order.id, allocation),
      0
    );
  };

  const getOrderStage = (orderId) => {
    const order = typeof orderId === "string"
      ? getOrder(orderId)
      : orderId;

    if (!order) return "unpaid";

    if (order.payment_status !== "paid") return "unpaid";

    return getOrderRemaining(order.id) === 0
      ? "completed"
      : "pending";
  };

  // --------------------------------
  // MODAL AND FORM
  // --------------------------------

  function openModal(type, item = null) {
    if (!isAdmin && !(isManager && type === "submissions")) {
      return;
    }

    const defaults = {
      songs: {
        name: "",
        song_url: "",
        budget: 0,
      },

      pages: {
        username: "",
        page_url: "",
        paypal_email: "",
        notes: "",
      },

      orders: {
        name: "",
        song_id: "",
        page_id: "",
        expected_videos: 1,
        rate_per_video: 0,
        order_songs: [],
        budget: 0,
        due_date: "",
        status: "active",
        brief: "",
        notes: "",
      },

      submissions: {
        order_id: "",
        song_id: "",
        video_url: "",
        rate: 0,
        views: 0,
        likes: 0,
        notes: "",
      },
    };

    if (!defaults[type]) return;

    if (item && type === "orders") {
      const allocations = getOrderSongAllocations(item, orderSongs);

      setForm({
        ...item,
        order_songs: allocations.map((allocation) => ({
          song_id: allocation.song_id,
          expected_videos: Number(allocation.expected_videos || 1),
        })),
        expected_videos: allocations.reduce(
          (sum, allocation) =>
            sum + Number(allocation.expected_videos || 0),
          0
        ),
      });
    } else if (item) {
      setForm({ ...item });
    } else {
      setForm({ ...defaults[type] });
    }

    setModal({ type, item });
  }

  function closeModal() {
    setModal(null);
    setForm({});
  }

  function updateForm(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  // --------------------------------
  // SAVE ORDER SONG ALLOCATIONS
  // --------------------------------

  async function saveOrderSongAllocations(orderId, allocations) {
    if (!Array.isArray(allocations) || allocations.length === 0) {
      throw new Error("Please add at least one song to this order.");
    }

    const cleaned = allocations.map((item) => ({
      order_id: orderId,
      song_id: item.song_id,
      expected_videos: Number(item.expected_videos || 0),
    }));

    const invalid = cleaned.some(
      (item) =>
        !item.song_id ||
        !Number.isInteger(item.expected_videos) ||
        item.expected_videos < 1
    );

    if (invalid) {
      throw new Error(
        "Each selected song must have a valid video quantity of at least 1."
      );
    }

    const uniqueSongs = new Set(cleaned.map((item) => item.song_id));

    if (uniqueSongs.size !== cleaned.length) {
      throw new Error("The same song cannot be added twice to one order.");
    }

    const { data: existingRows, error: existingError } = await supabase
      .from("order_songs")
      .select("*")
      .eq("order_id", orderId);

    if (existingError) throw existingError;

    const existing = existingRows || [];

    for (const allocation of cleaned) {
      const submitted = getSongSubmissionCount(
        orderId,
        allocation.song_id
      );

      if (allocation.expected_videos < submitted) {
        throw new Error(
          `The target for "${getSong(allocation.song_id)?.name || "this song"}" ` +
          `cannot be lower than its ${submitted} existing submissions.`
        );
      }
    }

    const removed = existing.filter(
      (oldItem) =>
        !cleaned.some((item) => item.song_id === oldItem.song_id)
    );

    for (const oldItem of removed) {
      const submitted = getSongSubmissionCount(
        orderId,
        oldItem.song_id
      );

      if (submitted > 0) {
        throw new Error(
          `Cannot remove "${getSong(oldItem.song_id)?.name || "a song"}" ` +
          `because it already has ${submitted} video submissions.`
        );
      }
    }

    const { error: upsertError } = await supabase
      .from("order_songs")
      .upsert(cleaned, {
        onConflict: "order_id,song_id",
      });

    if (upsertError) throw upsertError;

    for (const oldItem of removed) {
      const { error } = await supabase
        .from("order_songs")
        .delete()
        .eq("id", oldItem.id);

      if (error) throw error;
    }
  }

  // --------------------------------
  // SAVE RECORD
  // --------------------------------

  async function saveRecord(e) {
    e.preventDefault();

    if (!modal || !user) return;

    const type = modal.type;
    const wasEditing = Boolean(modal.item?.id);

    if (!isAdmin && !(isManager && type === "submissions")) {
      alert("You do not have permission to make this change.");
      return;
    }

    setSaving(true);

    try {
      const payload = { ...form };

      delete payload.id;
      delete payload.created_at;
      delete payload.updated_at;

      let result;

      if (isManager && type === "submissions") {
        const existing = wasEditing
          ? submissions.find((item) => item.id === modal.item.id)
          : null;

        if (wasEditing && !existing) {
          throw new Error("Submission not found. Please refresh and try again.");
        }

        if (wasEditing) {
          const allowedPayload = {
            video_url: payload.video_url,
            views: Number(payload.views || 0),
            likes: Number(payload.likes || 0),
            notes: payload.notes || "",
          };

          result = await supabase
            .from("submissions")
            .update(allowedPayload)
            .eq("id", modal.item.id)
            .select("id")
            .maybeSingle();
        } else {
          const selectedOrder = orders.find(
            (order) => order.id === payload.order_id
          );

          if (!selectedOrder) {
            throw new Error("Please select a valid order.");
          }

          if (selectedOrder.payment_status !== "paid") {
            throw new Error("Only paid orders can receive submissions.");
          }

          const allocations = getOrderSongAllocations(
            selectedOrder,
            orderSongs
          );

          let selectedSongId = payload.song_id;

          if (!selectedSongId && allocations.length === 1) {
            selectedSongId = allocations[0].song_id;
          }

          if (!selectedSongId) {
            throw new Error(
              "Please select which song this video belongs to."
            );
          }

          const allocation = allocations.find(
            (item) => item.song_id === selectedSongId
          );

          if (!allocation) {
            throw new Error("This song is not included in the selected order.");
          }

          if (getSongRemaining(selectedOrder.id, allocation) <= 0) {
            throw new Error(
              "All expected videos for this song have already been submitted."
            );
          }

          result = await supabase
            .from("submissions")
            .insert({
              order_id: selectedOrder.id,
              song_id: selectedSongId,
              video_url: payload.video_url,
              rate: Number(selectedOrder.rate_per_video || 0),
              views: Number(payload.views || 0),
              likes: Number(payload.likes || 0),
              notes: payload.notes || "",
              created_by: user.id,
            })
            .select("id")
            .maybeSingle();
        }
      } else {
        if (type === "songs") {
          payload.budget = Number(payload.budget || 0);
          if (!Number.isFinite(payload.budget) || payload.budget <= 0) {
            throw new Error("Please enter a total song budget greater than $0.");
          }
        }

        if (type === "orders") {
          const allocations = payload.order_songs || [];

          if (!allocations.length) {
            throw new Error("Please add at least one song to this order.");
          }

          const totalVideos = allocations.reduce(
            (sum, item) =>
              sum + Number(item.expected_videos || 0),
            0
          );

          if (totalVideos < 1) {
            throw new Error("The order must contain at least one video.");
          }

          // Enforce each song's lifetime campaign budget across all orders.
          // The current order is excluded when editing it.
          const editingOrderId = wasEditing ? modal.item.id : null;
          const ratePerVideo = Number(payload.rate_per_video || 0);

          for (const allocation of allocations) {
            const song = songs.find((item) => item.id === allocation.song_id);
            if (!song) {
              throw new Error("One of the selected songs could not be found.");
            }

            const songBudget = Number(song.budget || 0);
            if (songBudget <= 0) {
              throw new Error(
                `Please set a total budget for "${song.name}" in the Songs section before creating an order.`
              );
            }

            const requestedAmount =
              Number(allocation.expected_videos || 0) * ratePerVideo;
            const remainingBudget = getSongBudgetRemaining(
              allocation.song_id,
              editingOrderId
            );

            if (requestedAmount > remainingBudget + 0.000001) {
              throw new Error(
                `The order exceeds the remaining budget for "${song.name}". ` +
                `Remaining: $${remainingBudget.toFixed(2)}. ` +
                `This order needs: $${requestedAmount.toFixed(2)}.`
              );
            }
          }

          payload.expected_videos = totalVideos;
          payload.song_id = allocations[0].song_id;
          payload.rate_per_video = Number(payload.rate_per_video || 0);
          payload.budget = Number(payload.budget || 0);
          payload.due_date = payload.due_date || null;

          delete payload.order_songs;

          if (!wasEditing) {
            payload.payment_status = "unpaid";
            payload.paid_at = null;
            payload.paid_by = null;
          }

          if (wasEditing) {
            result = await supabase
              .from("orders")
              .update(payload)
              .eq("id", modal.item.id)
              .select("id")
              .single();
          } else {
            payload.created_by = user.id;

            result = await supabase
              .from("orders")
              .insert(payload)
              .select("id")
              .single();
          }

          if (result.error) throw result.error;

          const savedOrderId = result.data?.id || modal.item.id;

          try {
            await saveOrderSongAllocations(
              savedOrderId,
              allocations
            );
          } catch (allocationError) {
            if (!wasEditing) {
              await supabase
                .from("orders")
                .delete()
                .eq("id", savedOrderId);
            }

            throw allocationError;
          }
        } else {
          if (type === "submissions") {
            payload.rate = Number(payload.rate || 0);
            payload.views = Number(payload.views || 0);
            payload.likes = Number(payload.likes || 0);

            delete payload.payment_status;
            delete payload.paid_at;

            const selectedOrder = orders.find(
              (order) => order.id === payload.order_id
            );

            if (!selectedOrder) {
              throw new Error("Please select a valid order.");
            }

            const allocations = getOrderSongAllocations(
              selectedOrder,
              orderSongs
            );

            let selectedSongId = payload.song_id;

            if (!selectedSongId && allocations.length === 1) {
              selectedSongId = allocations[0].song_id;
            }

            if (!selectedSongId) {
              throw new Error(
                "Please select which song this video belongs to."
              );
            }

            const allocation = allocations.find(
              (item) => item.song_id === selectedSongId
            );

            if (!allocation) {
              throw new Error(
                "This song is not included in the selected order."
              );
            }

            if (!wasEditing) {
              if (selectedOrder.payment_status !== "paid") {
                throw new Error("Only paid orders can receive submissions.");
              }

              if (getSongRemaining(selectedOrder.id, allocation) <= 0) {
                throw new Error(
                  "All expected videos for this song have already been submitted."
                );
              }
            }

            payload.song_id = selectedSongId;
          }

          if (wasEditing) {
            result = await supabase
              .from(type)
              .update(payload)
              .eq("id", modal.item.id);
          } else {
            payload.created_by = user.id;

            result = await supabase
              .from(type)
              .insert(payload);
          }
        }
      }

      if (result?.error) throw result.error;

      if (isManager && type === "submissions" && !result.data) {
        throw new Error(
          "Submission was not saved. Check your Supabase permissions and try again."
        );
      }

      if (isAdmin) {
        const label = entityLabels[type];
        const entityName =
          payload.name ||
          payload.username ||
          payload.video_url ||
          modal.item?.name ||
          modal.item?.username ||
          modal.item?.video_url ||
          label;

        await logActivity(
          wasEditing ? "Updated" : "Created",
          label,
          entityName,
          `${label} ${wasEditing ? "updated" : "created"} successfully.`
        );
      }

      closeModal();
      await loadData(profile?.role);
    } catch (error) {
      console.error("Save error:", error);
      alert(error.message || "Could not save record.");
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------
  // DELETE RECORD
  // --------------------------------

  async function deleteRecord(table, id) {
    if (!isAdmin) {
      alert("You do not have permission to delete records.");
      return;
    }

    const allowedTables = [
      "songs",
      "pages",
      "orders",
      "submissions",
    ];

    if (!allowedTables.includes(table)) {
      alert("Invalid record type.");
      return;
    }

    try {
      let linkedCount = 0;
      let linkedType = "";

      if (table === "songs") {
        const { count: legacyCount, error: legacyError } = await supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("song_id", id);

        if (legacyError) throw legacyError;

        const { count: allocationCount, error: allocationError } =
          await supabase
            .from("order_songs")
            .select("id", { count: "exact", head: true })
            .eq("song_id", id);

        if (allocationError) throw allocationError;

        linkedCount = Math.max(
          legacyCount || 0,
          allocationCount || 0
        );
        linkedType = "order";
      }

      if (table === "pages") {
        const { count, error } = await supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("page_id", id);

        if (error) throw error;

        linkedCount = count || 0;
        linkedType = "campaign";
      }

      if (table === "orders") {
        const { count, error } = await supabase
          .from("submissions")
          .select("id", { count: "exact", head: true })
          .eq("order_id", id);

        if (error) throw error;

        linkedCount = count || 0;
        linkedType = "video submission";
      }

      if (linkedCount > 0) {
        alert(
          `Cannot delete this record.\n\n` +
          `It is linked to ${linkedCount} ${linkedType}` +
          `${linkedCount === 1 ? "" : "s"}.\n\n` +
          `Remove or reassign the linked records first.`
        );
        return;
      }

      const entityName = getRecordName(table, id);
      const entityType = entityLabels[table] || table;

      const confirmed = window.confirm(
        `Are you sure you want to delete "${entityName}"?\n\n` +
        `This action cannot be undone.`
      );

      if (!confirmed) return;

      const { error } = await supabase
        .from(table)
        .delete()
        .eq("id", id);

      if (error) throw error;

      await logActivity(
        "Deleted",
        entityType,
        entityName,
        `${entityType} deleted.`
      );

      await loadData("admin");

      alert(`${entityType} deleted successfully.`);
    } catch (error) {
      console.error("Delete error:", error);
      alert(error.message || "Could not delete this record.");
    }
  }

  // --------------------------------
  // MARK ORDER AS PAID
  // --------------------------------

  async function updateOrderPayment(id) {
    if (!isAdmin && !isManager) {
      alert("You do not have permission to update payments.");
      return;
    }

    const order = orders.find((item) => item.id === id);

    if (!order) {
      alert("Order not found. Please refresh and try again.");
      return;
    }

    if (order.payment_status === "paid") {
      alert("This order is already marked as paid.");
      return;
    }

    if (!user) {
      alert("Please sign in again.");
      return;
    }

    const confirmed = window.confirm(
      `Mark this order as PAID?\n\n` +
      `Order: ${order.name}\n` +
      `Total: ${money(orderAmount(order, orderSongs))}\n\n` +
      `Only do this after the editor has actually been paid.`
    );

    if (!confirmed) return;

    try {
      const paidAt = new Date().toISOString();

      const { data, error } = await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          paid_at: paidAt,
          paid_by: user.id,
        })
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "Payment was not updated. Check your Supabase permissions and try again."
        );
      }

      await logActivity(
        "Payment Updated",
        "Payment",
        order.name || "Order payment",
        `Order payment marked as paid. Total: ${money(orderAmount(order, orderSongs))}.`
      );

      await loadData(profile?.role);
    } catch (error) {
      console.error("Order payment update error:", error);
      alert(error.message || "Could not update order payment.");
    }
  }

  // --------------------------------
  // DASHBOARD CALCULATIONS
  // --------------------------------

  const totalViews = useMemo(
    () =>
      submissions.reduce(
        (sum, item) => sum + Number(item.views || 0),
        0
      ),
    [submissions]
  );

  const totalLikes = useMemo(
    () =>
      submissions.reduce(
        (sum, item) => sum + Number(item.likes || 0),
        0
      ),
    [submissions]
  );

  const totalSpend = useMemo(
    () =>
      submissions.reduce(
        (sum, item) => sum + Number(item.rate || 0),
        0
      ),
    [submissions]
  );

  const paidTotal = useMemo(
    () =>
      orders
        .filter((order) => order.payment_status === "paid")
        .reduce(
          (sum, order) => sum + orderAmount(order, orderSongs),
          0
        ),
    [orders, orderSongs]
  );

  const unpaidTotal = useMemo(
    () =>
      orders
        .filter((order) => order.payment_status !== "paid")
        .reduce(
          (sum, order) => sum + orderAmount(order, orderSongs),
          0
        ),
    [orders, orderSongs]
  );

  const pendingTotal = 0;

  // --------------------------------
  // ACTIVITY LOG FILTER
  // --------------------------------

  const filteredActivityLogs = activityLogs.filter((item) => {
    const query = search.toLowerCase().trim();

    if (!query) return true;

    return [
      item.action,
      item.entity_type,
      item.entity_name,
      item.details,
      item.created_at,
    ].some((value) =>
      String(value || "").toLowerCase().includes(query)
    );
  });

  // --------------------------------
  // NAVIGATION
  // --------------------------------

  function handleSetActive(section) {
    if (section === "activity" && !isAdmin) {
      setActive("overview");
      return;
    }

    if (section === "submissions") {
      setActive("orders");
      return;
    }

    setActive(section);
    setSearch("");
  }

  const showSearch = [
    "orders",
    "songs",
    "pages",
    "payments",
    "activity",
  ].includes(active);

  // --------------------------------
  // LOGIN SCREEN
  // --------------------------------

  if (!user) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#090711",
          padding: 20,
          color: "#fff",
        }}
      >
        <form
          onSubmit={handleLogin}
          style={{
            width: "100%",
            maxWidth: 400,
            padding: 32,
            borderRadius: 18,
            background: "#151221",
            border: "1px solid #30283f",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 30,
            }}
          >
            <Activity size={30} color="#a78bfa" />

            <div>
              <h2 style={{ margin: 0 }}>7arcmedia</h2>
              <span style={{ color: "#a78bfa", fontSize: 12 }}>
                TRACKER
              </span>
            </div>
          </div>

          <h2 style={{ marginBottom: 8 }}>Welcome back</h2>

          <p style={{ color: "#aaa", marginBottom: 24 }}>
            Sign in to manage your campaigns.
          </p>

          <label style={{ display: "block", marginBottom: 16 }}>
            <span style={{ display: "block", marginBottom: 8 }}>
              Email
            </span>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email"
              style={{
                width: "100%",
                padding: 13,
                borderRadius: 8,
                border: "1px solid #393348",
                background: "#0d0b15",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </label>

          <label style={{ display: "block", marginBottom: 20 }}>
            <span style={{ display: "block", marginBottom: 8 }}>
              Password
            </span>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              style={{
                width: "100%",
                padding: 13,
                borderRadius: 8,
                border: "1px solid #393348",
                background: "#0d0b15",
                color: "#fff",
                boxSizing: "border-box",
              }}
            />
          </label>

          {authError && (
            <p style={{ color: "#ff7777", fontSize: 13 }}>
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            style={{
              width: "100%",
              padding: 14,
              border: 0,
              borderRadius: 8,
              background: "#8b5cf6",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {loggingIn ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  // --------------------------------
  // LOADING SCREEN
  // --------------------------------

  if (loading) {
    return (
      <div className="loading-screen">
        <Activity size={30} />
        <p>Loading 7arcmedia Tracker...</p>
      </div>
    );
  }

  // --------------------------------
  // ACCESS CONTROL
  // --------------------------------

  if (!canAccessDashboard) {
    return (
      <div className="loading-screen">
        <h2>Access denied</h2>
        <p>This account does not have tracker access.</p>

        {authError && (
          <p style={{ color: "#ff7777" }}>{authError}</p>
        )}

        <button className="primary-button" onClick={logout}>
          Sign out
        </button>
      </div>
    );
  }

  // --------------------------------
  // MAIN DASHBOARD
  // --------------------------------

  return (
    <div className="app-layout">
      <Sidebar
        sections={visibleSections}
        active={active}
        setActive={handleSetActive}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
        orders={orders}
        profile={profile || {}}
        logout={logout}
      />

      <main className="main-content">
        <Topbar
          title={titles[active]}
          setMobileMenu={setMobileMenu}
          refreshing={refreshing}
          loadData={() => loadData(profile?.role)}
          addButton={
            isAdmin && addButtons[active]
              ? addButtons[active]
              : null
          }
          openModal={openModal}
          active={active}
        />

        <div className="content-area">
          {isAdmin && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 22,
              }}
            >
              <button
                type="button"
                onClick={exportBackup}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "10px 14px",
                  border: "1px solid #51436d",
                  borderRadius: 8,
                  background: "#201a30",
                  color: "#fff",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                <Download size={16} />
                Download Backup
              </button>

              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                disabled={restoring}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "10px 14px",
                  border: "1px solid #51436d",
                  borderRadius: 8,
                  background: "#201a30",
                  color: "#fff",
                  cursor: restoring ? "not-allowed" : "pointer",
                  opacity: restoring ? 0.6 : 1,
                  fontWeight: 600,
                }}
              >
                <Upload size={16} />
                {restoring ? "Restoring..." : "Restore Backup"}
              </button>

              <input
                ref={backupInputRef}
                type="file"
                accept=".json,application/json"
                onChange={restoreBackup}
                style={{ display: "none" }}
              />
            </div>
          )}

          {showSearch && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                maxWidth: 420,
                marginBottom: 22,
                padding: "0 14px",
                border: "1px solid var(--border-color, #30283f)",
                borderRadius: 9,
                background: "var(--card-bg, #151221)",
              }}
            >
              <Search size={18} color="#999" />

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search records..."
                style={{
                  width: "100%",
                  padding: "13px 0",
                  border: 0,
                  outline: 0,
                  background: "transparent",
                  color: "inherit",
                }}
              />
            </div>
          )}

          {active === "overview" && (
            <Overview
              orders={orders}
              submissions={submissions}
              totalViews={totalViews}
              totalLikes={totalLikes}
              totalSpend={totalSpend}
              paidTotal={paidTotal}
              pendingTotal={pendingTotal}
              unpaidTotal={unpaidTotal}
              getOrder={getOrder}
              getPage={getPage}
              money={money}
              number={number}
              setActive={handleSetActive}
            />
          )}

          {active === "orders" && (
            <Orders
              orders={orders}
              orderSongs={orderSongs}
              submissions={submissions}
              songs={songs}
              search={search}
              getSong={getSong}
              getPage={getPage}
              getOrderSongs={getOrderSongs}
              getSongSubmissionCount={getSongSubmissionCount}
              getSongRemaining={getSongRemaining}
              getOrderRemaining={getOrderRemaining}
              getOrderStage={getOrderStage}
              openModal={openModal}
              deleteRecord={deleteRecord}
              money={money}
              number={number}
              isAdmin={isAdmin}
              isManager={isManager}
              updateOrderPayment={updateOrderPayment}
            />
          )}

          {active === "songs" && (
            <Songs
              songs={songs}
              orders={orders}
              orderSongs={orderSongs}
              submissions={submissions}
              search={search}
              openModal={openModal}
              deleteRecord={deleteRecord}
              number={number}
              isAdmin={isAdmin}
            />
          )}

          {active === "pages" && (
            <Pages
              pages={pages}
              orders={orders}
              submissions={submissions}
              search={search}
              openModal={openModal}
              deleteRecord={deleteRecord}
              money={money}
              number={number}
              isAdmin={isAdmin}
            />
          )}


          {active === "payments" && (
            <Payments
              orders={orders}
              search={search}
              getPage={getPage}
              updateOrderPayment={updateOrderPayment}
              money={money}
              isAdmin={isAdmin}
              isManager={isManager}
            />
          )}

          {active === "reports" && (
            <Reports
              submissions={submissions}
              orders={orders}
              songs={songs}
              pages={pages}
              reportPeriod={reportPeriod}
              setReportPeriod={setReportPeriod}
              money={money}
              number={number}
            />
          )}

          {active === "activity" && isAdmin && (
            <div>
              <div style={{ marginBottom: 18 }}>
                <h2 style={{ margin: "0 0 6px" }}>
                  Activity History
                </h2>
                <p style={{ color: "#999", margin: 0, fontSize: 13 }}>
                  Track important changes made in your tracker.
                </p>
              </div>

              <div
                style={{
                  background: "var(--card-bg, #151221)",
                  border: "1px solid var(--border-color, #30283f)",
                  borderRadius: 12,
                  overflowX: "auto",
                }}
              >
                {filteredActivityLogs.length === 0 ? (
                  <div
                    style={{
                      padding: 35,
                      textAlign: "center",
                      color: "#999",
                    }}
                  >
                    <History size={30} style={{ marginBottom: 10 }} />
                    <p style={{ margin: 0 }}>
                      {search
                        ? "No matching activity found."
                        : "No activity recorded yet."}
                    </p>
                  </div>
                ) : (
                  <table
                    style={{
                      width: "100%",
                      minWidth: 700,
                      borderCollapse: "collapse",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr style={{ background: "rgba(139, 92, 246, 0.08)" }}>
                        {[
                          "Action",
                          "Type",
                          "Record",
                          "Details",
                          "Date & Time",
                        ].map((heading) => (
                          <th
                            key={heading}
                            style={{
                              padding: "14px 16px",
                              color: "#aaa",
                              fontSize: 12,
                              fontWeight: 600,
                              borderBottom: "1px solid #30283f",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {filteredActivityLogs.map((item) => (
                        <tr key={item.id}>
                          <td
                            style={{
                              padding: "14px 16px",
                              borderBottom: "1px solid #292337",
                            }}
                          >
                            <span
                              style={{
                                display: "inline-block",
                                padding: "5px 9px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                background:
                                  item.action === "Deleted"
                                    ? "rgba(239, 68, 68, 0.12)"
                                    : item.action === "Payment Updated"
                                    ? "rgba(34, 197, 94, 0.12)"
                                    : "rgba(139, 92, 246, 0.14)",
                                color:
                                  item.action === "Deleted"
                                    ? "#f87171"
                                    : item.action === "Payment Updated"
                                    ? "#4ade80"
                                    : "#c4b5fd",
                              }}
                            >
                              {item.action}
                            </span>
                          </td>

                          <td
                            style={{
                              padding: "14px 16px",
                              borderBottom: "1px solid #292337",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {item.entity_type}
                          </td>

                          <td
                            style={{
                              padding: "14px 16px",
                              borderBottom: "1px solid #292337",
                              maxWidth: 220,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {item.entity_name || "—"}
                          </td>

                          <td
                            style={{
                              padding: "14px 16px",
                              borderBottom: "1px solid #292337",
                              color: "#aaa",
                              minWidth: 200,
                            }}
                          >
                            {item.details || "—"}
                          </td>

                          <td
                            style={{
                              padding: "14px 16px",
                              borderBottom: "1px solid #292337",
                              whiteSpace: "nowrap",
                              color: "#aaa",
                              fontSize: 12,
                            }}
                          >
                            {formatDate(item.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <p
                style={{
                  color: "#888",
                  fontSize: 12,
                  marginTop: 12,
                }}
              >
                Showing up to 500 recent activity records.
              </p>
            </div>
          )}
        </div>
      </main>

      {(isAdmin || isManager) && (
        <Modal
          modal={modal}
          closeModal={closeModal}
          saveRecord={saveRecord}
          form={form}
          updateForm={updateForm}
          songs={songs}
          pages={pages}
          orders={orders}
          orderSongs={orderSongs}
          submissions={submissions}
          getOrderSongs={getOrderSongs}
          getSongRemaining={getSongRemaining}
          getSongBudgetRemaining={getSongBudgetRemaining}
          saving={saving}
          isAdmin={isAdmin}
          isManager={isManager}
        />
      )}
    </div>
  );
}
