"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Heart,
  ImagePlus,
  MessageCircle,
  Pin,
  RefreshCw,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PraiseSendForm } from "./praise-send-form";

export type ReactionKind = "LIKE" | "LOVE" | "CELEBRATE" | "INSIGHTFUL";

export type SocialComment = {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: string;
};

export type SocialPost = {
  id: string;
  shareCode?: string | null;
  kind: "POST" | "LOCKET";
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  imageUrls: string[];
  isPinned: boolean;
  createdAt: string;
  counts: Record<ReactionKind, number>;
  myReaction: ReactionKind | null;
  comments: SocialComment[];
};

export type PraiseLogItem = {
  id: string;
  amount: number;
  reason: string;
  note: string | null;
  targetName: string;
  teamName: string;
  giverName: string;
};

const REACTIONS: Array<{ type: ReactionKind; emoji: string; label: string }> = [
  { type: "LIKE", emoji: "👍", label: "Thích" },
  { type: "LOVE", emoji: "❤️", label: "Tim" },
  { type: "CELEBRATE", emoji: "😂", label: "Haha" },
  { type: "INSIGHTFUL", emoji: "😢", label: "Khóc" },
];

const QUICK_ICONS = ["🌸", "🌟", "👏", "❤️", "🎉", "🏆", "💪", "📸"];

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), mime, quality));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Encodes a canvas cleanly with WebP (fallback JPEG), preserving crisp 1440px detail
 * while keeping payload lightweight and stripping all EXIF/GPS metadata.
 */
async function encodeCanvasSharp(canvas: HTMLCanvasElement): Promise<string> {
  const tryMime = async (mime: string, qualities: number[]) => {
    for (const q of qualities) {
      const blob = await canvasToBlob(canvas, mime, q);
      if (!blob) return null;
      if (mime === "image/webp" && blob.type !== "image/webp") return null;
      if (blob.size <= 380_000 || q === qualities[qualities.length - 1]) {
        return blobToDataUrl(blob);
      }
    }
    return null;
  };

  const webp = await tryMime("image/webp", [0.85, 0.78, 0.7]);
  if (webp) return webp;

  const jpeg = await tryMime("image/jpeg", [0.86, 0.78, 0.7]);
  if (jpeg) return jpeg;

  return canvas.toDataURL("image/jpeg", 0.82);
}

async function compressImageFile(file: File, maxDim = 1440): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas error");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    return await encodeCanvasSharp(canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function formatRelativeVi(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return "Vừa xong";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} phút trước`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} giờ trước`;
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export function PraiseHubClient({
  currentUserId,
  currentUserName,
  isTeacher,
  initialPosts,
  initialPostCursor,
  initialLocketCursor,
  praises,
  peers,
}: {
  currentUserId: string;
  currentUserName: string;
  isTeacher: boolean;
  initialPosts: SocialPost[];
  initialPostCursor: string | null;
  initialLocketCursor: string | null;
  praises: PraiseLogItem[];
  peers: Array<{ id: string; fullName: string; teamName: string }>;
}) {
  const [activeTab, setActiveTab] = useState<"POSTS" | "LOCKET">("POSTS");
  const [posts, setPosts] = useState<SocialPost[]>(initialPosts);
  const [postCursor, setPostCursor] = useState<string | null>(initialPostCursor);
  const [locketCursor, setLocketCursor] = useState<string | null>(initialLocketCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [locketFilter, setLocketFilter] = useState<"ALL" | "MINE">("ALL");
  const [shutterFlash, setShutterFlash] = useState(false);
  const [toast, setToast] = useState("");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Post composer
  const [postText, setPostText] = useState("");
  const [postImages, setPostImages] = useState<string[]>([]);
  const [pinPost, setPinPost] = useState(false);
  const [posting, setPosting] = useState(false);

  // Comments state
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Locket Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState("");
  const [locketPhoto, setLocketPhoto] = useState<string | null>(null);
  const [locketCaption, setLocketCaption] = useState("");
  const [postingLocket, setPostingLocket] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  useEffect(() => {
    const detectMobile = () => {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      const touch = navigator.maxTouchPoints > 0;
      const mobileUa = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent);
      setIsMobileDevice((coarse && touch) || mobileUa);
    };
    detectMobile();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async (mode: "user" | "environment" = facingMode) => {
    stopCamera();
    setCameraError("");
    if (!isMobileDevice) {
      setCameraError("Chức năng chụp ảnh chỉ hỗ trợ trên thiết bị di động.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Trình duyệt chưa hỗ trợ mở camera trực tiếp. Bạn có thể chọn ảnh từ máy.");
      return;
    }

    const tiers: MediaTrackConstraints[] = [
      { facingMode: { ideal: mode }, width: { ideal: 2560 }, height: { ideal: 2560 } },
      { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      { facingMode: mode },
    ];

    let stream: MediaStream | null = null;
    for (const videoConstraint of tiers) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: false,
        });
        break;
      } catch {
        // try next fallback tier
      }
    }

    if (!stream) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      } catch {
        setCameraError("Không truy cập được camera (hãy cấp quyền hoặc chọn ảnh từ máy).");
        return;
      }
    }

    streamRef.current = stream;
    setCameraActive(true);
    setLocketPhoto(null);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play();
      }
    }, 60);
  };

  useEffect(() => {
    if (activeTab !== "LOCKET") stopCamera();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  const snapLocketPhoto = async () => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video) return;

    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 160);

    // Prefer hardware sensor capture via ImageCapture API when available
    let source: CanvasImageSource = video;
    let srcW = video.videoWidth || 1080;
    let srcH = video.videoHeight || 1080;
    let bitmapToClose: ImageBitmap | null = null;

    try {
      const track = stream?.getVideoTracks()[0];
      const ImageCaptureCtor = (
        window as unknown as {
          ImageCapture?: new (t: MediaStreamTrack) => {
            takePhoto: () => Promise<Blob>;
          };
        }
      ).ImageCapture;
      if (track && ImageCaptureCtor && typeof createImageBitmap === "function") {
        const ic = new ImageCaptureCtor(track);
        const photoBlob = await ic.takePhoto();
        bitmapToClose = await createImageBitmap(photoBlob);
        source = bitmapToClose;
        srcW = bitmapToClose.width;
        srcH = bitmapToClose.height;
      }
    } catch {
      // Fallback gracefully to high-res video frame
    }

    try {
      const cropSize = Math.min(srcW, srcH);
      const sx = (srcW - cropSize) / 2;
      const sy = (srcH - cropSize) / 2;
      const outSize = Math.min(1440, cropSize);

      const canvas = document.createElement("canvas");
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if (facingMode === "user") {
        ctx.translate(outSize, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, sx, sy, cropSize, cropSize, 0, 0, outSize, outSize);

      const encoded = await encodeCanvasSharp(canvas);
      setLocketPhoto(encoded);
      stopCamera();
    } finally {
      bitmapToClose?.close();
    }
  };

  const loadMore = async (kind: "POST" | "LOCKET") => {
    const cursor = kind === "POST" ? postCursor : locketCursor;
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/posts?kind=${kind}&cursor=${encodeURIComponent(cursor)}`);
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.posts)) {
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const fresh = (json.posts as SocialPost[]).filter((p) => !existingIds.has(p.id));
          return [...prev, ...fresh];
        });
      }
      if (kind === "POST") setPostCursor(json.nextCursor ?? null);
      else setLocketCursor(json.nextCursor ?? null);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleUploadPostImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - postImages.length);
    if (files.length === 0) return;
    const compressed = await Promise.all(files.map((f) => compressImageFile(f)));
    setPostImages((prev) => [...prev, ...compressed].slice(0, 4));
    e.target.value = "";
  };

  const handleUploadLocketFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = await compressImageFile(file, 1440);
    stopCamera();
    setLocketPhoto(img);
    e.target.value = "";
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim() && postImages.length === 0) return;
    setPosting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "POST",
          content: postText.trim(),
          imageUrls: postImages,
          isPinned: pinPost,
        }),
      });
      const json = await res.json();
      if (res.ok && json.post) {
        const newPost: SocialPost = {
          id: json.post.id,
          shareCode: json.post.shareCode ?? null,
          kind: "POST",
          authorId: currentUserId,
          authorName: currentUserName,
          authorRole: isTeacher ? "TEACHER" : "STUDENT",
          content: postText.trim(),
          imageUrls: postImages,
          isPinned: isTeacher && pinPost,
          createdAt: new Date().toISOString(),
          counts: { LIKE: 0, LOVE: 0, CELEBRATE: 0, INSIGHTFUL: 0 },
          myReaction: null,
          comments: [],
        };
        setPosts((prev) => [newPost, ...prev]);
        setPostText("");
        setPostImages([]);
        setPinPost(false);
        showToast("Đã đăng bài lên bảng tin lớp!");
      } else {
        showToast(json.error || "Không thể đăng bài.");
      }
    } finally {
      setPosting(false);
    }
  };

  const handlePublishLocket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locketPhoto) return;
    setPostingLocket(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "LOCKET",
          content: locketCaption.trim(),
          imageUrls: [locketPhoto],
        }),
      });
      const json = await res.json();
      if (res.ok && json.post) {
        const newLocket: SocialPost = {
          id: json.post.id,
          shareCode: json.post.shareCode ?? null,
          kind: "LOCKET",
          authorId: currentUserId,
          authorName: currentUserName,
          authorRole: isTeacher ? "TEACHER" : "STUDENT",
          content: locketCaption.trim(),
          imageUrls: [locketPhoto],
          isPinned: false,
          createdAt: new Date().toISOString(),
          counts: { LIKE: 0, LOVE: 0, CELEBRATE: 0, INSIGHTFUL: 0 },
          myReaction: null,
          comments: [],
        };
        setPosts((prev) => [newLocket, ...prev]);
        setLocketPhoto(null);
        setLocketCaption("");
        showToast("Đã gửi ảnh lên Khoảng Khắc 12A6!");
      } else {
        showToast(json.error || "Không thể đăng Khoảng Khắc.");
      }
    } finally {
      setPostingLocket(false);
    }
  };

  const handleReact = async (postId: string, type: ReactionKind) => {
    // Optimistic update
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextCounts = { ...p.counts };
        let nextMy: ReactionKind | null = type;
        if (p.myReaction === type) {
          nextCounts[type] = Math.max(0, nextCounts[type] - 1);
          nextMy = null;
        } else {
          if (p.myReaction) nextCounts[p.myReaction] = Math.max(0, nextCounts[p.myReaction] - 1);
          nextCounts[type] = (nextCounts[type] ?? 0) + 1;
        }
        return { ...p, myReaction: nextMy, counts: nextCounts };
      })
    );

    const res = await fetch(`/api/posts/${postId}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    if (res.ok) {
      const json = await res.json();
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, myReaction: json.myReaction, counts: json.counts } : p))
      );
    }
  };

  const handleAddComment = async (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (commentDrafts[postId] ?? "").trim();
    if (!text) return;
    const optId = `opt-${Date.now()}`;
    const optComment: SocialComment = {
      id: optId,
      authorId: currentUserId,
      authorName: currentUserName,
      authorRole: isTeacher ? "TEACHER" : "STUDENT",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    setOpenComments((prev) => ({ ...prev, [postId]: true }));
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, optComment] } : p))
    );

    const res = await fetch(`/api/posts/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.comment) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.map((c) => (c.id === optId ? json.comment : c)) }
            : p
        )
      );
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: p.comments.filter((c) => c.id !== optId) } : p
        )
      );
      showToast("Không gửi được bình luận.");
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm("Xóa bài đăng này?")) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    await fetch(`/api/posts?id=${encodeURIComponent(postId)}`, { method: "DELETE" });
    showToast("Đã xóa bài đăng.");
  };

  const handleShare = async (post: SocialPost) => {
    let code = post.shareCode;
    if (!code) {
      try {
        const res = await fetch(`/api/posts/${post.id}/share`, { method: "POST" });
        const json = await res.json();
        if (res.ok && json.shareCode) {
          code = json.shareCode;
          setPosts((prev) =>
            prev.map((p) => (p.id === post.id ? { ...p, shareCode: code } : p))
          );
        }
      } catch {
        // ignore
      }
    }

    if (!code) {
      showToast("Không thể tạo link bảo mật lúc này.");
      return;
    }

    const shareUrl = `${window.location.origin}/s/${code}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Lớp 12A6 — ${post.authorName}`,
          text: post.content || "Xem khoảnh khắc từ Lớp 12A6",
          url: shareUrl,
        });
        return;
      }
    } catch {
      // fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`Đã sao chép link gọn & bảo mật (/s/${code})`);
    } catch {
      showToast(shareUrl);
    }
  };

  const feedPosts = posts.filter((p) => p.kind === "POST");
  const allLocketPosts = posts.filter((p) => p.kind === "LOCKET");
  const locketPosts =
    locketFilter === "MINE"
      ? allLocketPosts.filter((p) => p.authorId === currentUserId)
      : allLocketPosts;

  const renderReactionsAndComments = (post: SocialPost) => (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-pink-100/70 pt-3">
        <div className="flex flex-wrap items-center gap-1">
          {REACTIONS.map((r) => {
            const active = post.myReaction === r.type;
            const cnt = post.counts[r.type] ?? 0;
            return (
              <button
                key={r.type}
                type="button"
                onClick={() => handleReact(post.id, r.type)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-90 ${
                  active
                    ? "bg-pink-100 text-pink-700 ring-1 ring-pink-300"
                    : "bg-pink-50/50 text-slate-600 hover:bg-pink-50"
                }`}
              >
                <span>{r.emoji}</span>
                {cnt > 0 && <span className="tabular-nums">{cnt}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
            className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
          >
            <MessageCircle className="size-3.5" />
            <span>{post.comments.length}</span>
          </button>
          <button
            type="button"
            onClick={() => handleShare(post)}
            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
            title="Chia sẻ link bài đăng cho lớp khác"
          >
            <Share2 className="size-3.5" />
            <span>Chia sẻ</span>
          </button>
        </div>
      </div>

      {openComments[post.id] && (
        <div className="mt-3 space-y-2 border-t border-pink-100/60 pt-3">
          {post.comments.map((c) => (
            <div key={c.id} className="rounded-2xl bg-pink-50/40 px-3 py-2 text-xs">
              <span className="font-bold text-slate-900">{c.authorName}</span>
              {(c.authorRole === "TEACHER" || c.authorRole === "ADMIN") && (
                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                  GVCN
                </span>
              )}
              <p className="mt-0.5 text-slate-700">{c.content}</p>
            </div>
          ))}
          <form onSubmit={(e) => handleAddComment(post.id, e)} className="flex gap-1.5">
            <input
              type="text"
              value={commentDrafts[post.id] ?? ""}
              onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
              placeholder="Viết bình luận..."
              className="min-w-0 flex-1 rounded-xl border border-pink-100 bg-white px-3 py-2 text-xs outline-hidden focus:border-pink-300"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-3 py-2 text-white"
              aria-label="Gửi bình luận"
            >
              <Send className="size-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );

  return (
    <div className="anim-tab space-y-5">
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xl md:bottom-6">
          {toast}
        </div>
      )}

      {/* Header + 2-Tab Switcher */}
      <div className="lotus-banner rounded-3xl p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold">
              <Heart className="size-3.5 fill-current" />
              Vườn hoa &amp; Khoảnh khắc 12A6
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
              {activeTab === "POSTS" ? "Bảng tin & Lời khen GVCN" : "Khoảng Khắc 12A6"}
            </h1>
            <p className="mt-0.5 text-xs text-white/90">
              {activeTab === "POSTS"
                ? "Đăng bài, thả cảm xúc, bình luận và chia sẻ link bài đăng cho các lớp khác."
                : "Chụp ảnh trực tiếp trên web để lưu giữ khoảnh khắc cùng cả lớp."}
            </p>
          </div>

          <div className="inline-flex shrink-0 rounded-2xl bg-white/20 p-1 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setActiveTab("POSTS")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === "POSTS" ? "bg-white text-pink-600 shadow-xs" : "text-white hover:bg-white/10"
              }`}
            >
              <Sparkles className="size-3.5" />
              Bài đăng ({feedPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("LOCKET")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === "LOCKET" ? "bg-white text-pink-600 shadow-xs" : "text-white hover:bg-white/10"
              }`}
            >
              <Camera className="size-3.5" />
              Khoảng Khắc 12A6 ({locketPosts.length})
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: BÀI ĐĂNG & LỜI KHEN GVCN */}
      {activeTab === "POSTS" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            {/* Composer */}
            <form onSubmit={handleCreatePost} className="soft-card space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  {isTeacher ? "Đăng bài tuyên dương / thông báo của GVCN" : "Chia sẻ khoảnh khắc học tập"}
                </span>
                {isTeacher && (
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-pink-600">
                    <input
                      type="checkbox"
                      checked={pinPost}
                      onChange={(e) => setPinPost(e.target.checked)}
                      className="rounded accent-pink-500"
                    />
                    <Pin className="size-3.5" />
                    Ghim bài
                  </label>
                )}
              </div>

              <textarea
                rows={3}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Viết lời khen, thông báo hoặc cảm nghĩ..."
                className="w-full rounded-2xl border border-pink-100 bg-pink-50/25 p-3 text-sm outline-hidden focus:border-pink-300 focus:bg-white"
              />

              {/* Quick Emoji Icons */}
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setPostText((prev) => `${prev}${ic}`)}
                    className="rounded-xl bg-pink-50/70 px-2.5 py-1 text-sm transition hover:bg-pink-100 active:scale-90"
                  >
                    {ic}
                  </button>
                ))}
              </div>

              {postImages.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {postImages.map((url, idx) => (
                    <div key={idx} className="relative">
                      <img src={url} alt="" className="h-20 w-full rounded-xl object-cover" />
                      <button
                        type="button"
                        onClick={() => setPostImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-0.5 text-white"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100">
                  <ImagePlus className="size-4" />
                  <span>Tải ảnh ({postImages.length}/4)</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadPostImages}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  disabled={posting || (!postText.trim() && postImages.length === 0)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50"
                >
                  <Send className="size-3.5" />
                  <span>{posting ? "Đang đăng..." : "Đăng bài"}</span>
                </button>
              </div>
            </form>

            {/* Posts List */}
            {feedPosts.length === 0 ? (
              <div className="soft-card p-10 text-center text-xs text-slate-400">
                Chưa có bài đăng nào. Hãy đăng bài đầu tiên cho Lớp 12A6!
              </div>
            ) : (
              feedPosts.map((post) => {
                const authorIsTeacher = post.authorRole === "TEACHER" || post.authorRole === "ADMIN";
                const canDelete = post.authorId === currentUserId || isTeacher;
                return (
                  <article key={post.id} className="soft-card cv-auto p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-400 text-xs font-bold text-white">
                          {post.authorName.trim().split(" ").pop()?.charAt(0) ?? "A"}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900">{post.authorName}</span>
                            {authorIsTeacher && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                GVCN
                              </span>
                            )}
                            {post.isPinned && (
                              <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                                Ghim
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {new Date(post.createdAt).toLocaleString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Xóa bài"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>

                    {post.content && (
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                        {post.content}
                      </p>
                    )}

                    {post.imageUrls.length > 0 && (
                      <div
                        className={`mt-3 grid gap-2 ${
                          post.imageUrls.length === 1 ? "grid-cols-1" : "grid-cols-2"
                        }`}
                      >
                        {post.imageUrls.map((url, idx) => (
                          <img
                            key={idx}
                            src={url}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            onClick={() => setLightboxUrl(url)}
                            className="max-h-80 w-full cursor-pointer rounded-2xl border border-pink-100 object-cover transition hover:brightness-95"
                          />
                        ))}
                      </div>
                    )}

                    {renderReactionsAndComments(post)}
                  </article>
                );
              })
            )}

            {postCursor && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadMore("POST")}
                className="soft-card w-full py-3 text-xs font-bold text-pink-600 transition hover:bg-pink-50/50 disabled:opacity-50"
              >
                {loadingMore ? "Đang tải thêm..." : "Xem thêm bài viết cũ hơn"}
              </button>
            )}
          </div>

          {/* Right Column: Quick Peer Praise + Gold Praise Feed */}
          <div className="space-y-4">
            <PraiseSendForm peers={peers} />

            <div className="soft-card p-4 sm:p-5">
              <h2 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Sparkles className="size-4 text-pink-500" />
                Lượt khen việc tốt ({praises.length})
              </h2>
              {praises.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">Chưa có lượt tuyên dương nào.</p>
              ) : (
                <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
                  {praises.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-pink-100/80 bg-pink-50/35 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {p.targetName} <span className="font-normal text-slate-500">({p.teamName})</span>
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                          +{p.amount}đ
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700">&ldquo;{p.reason}{p.note ? ` — ${p.note}` : ""}&rdquo;</p>
                      <p className="mt-1 text-[10px] text-slate-400">Từ {p.giverName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KHOẢNG KHẮC 12A6 */}
      {activeTab === "LOCKET" && (
        <div className="space-y-5">
          {/* Desktop View-Only Notice vs Mobile Camera Studio */}
          {!isMobileDevice ? (
            <div className="soft-card mx-auto flex max-w-xl items-center gap-3.5 p-4 sm:p-5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100 via-rose-100 to-sky-100 text-pink-600">
                <Smartphone className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Khoảng Khắc 12A6</h2>
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                    Chụp ảnh chỉ hỗ trợ trên điện thoại
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Trên máy tính bạn có thể xem, thả cảm xúc, bình luận và chia sẻ ảnh cùng lớp. Hãy mở A6Class trên điện thoại để chụp ảnh chất lượng gốc!
                </p>
              </div>
            </div>
          ) : (
            <div className="soft-card mx-auto max-w-md p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Chụp Khoảng Khắc 12A6</h2>
                <p className="text-[11px] text-slate-500">Chụp trực tiếp khoảnh khắc gửi lên tường lớp</p>
              </div>
              {cameraActive && (
                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === "user" ? "environment" : "user";
                    setFacingMode(next);
                    void startCamera(next);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700"
                >
                  <RefreshCw className="size-3.5" />
                  Đổi cam
                </button>
              )}
            </div>

            <div className="relative aspect-square w-full overflow-hidden rounded-3xl border-2 border-pink-200/80 bg-slate-950">
              {shutterFlash && (
                <div className="pointer-events-none absolute inset-0 z-20 bg-white/90" />
              )}
              {locketPhoto ? (
                <img src={locketPhoto} alt="Ảnh Khoảng Khắc 12A6 vừa chụp" className="size-full object-cover" />
              ) : cameraActive ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`size-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-pink-100 via-rose-50 to-sky-100 p-6 text-center">
                  <Camera className="size-12 text-pink-400" />
                  <p className="text-xs font-semibold text-slate-700">
                    {cameraError || "Bấm Mở Camera để chụp trực tiếp khoảnh khắc lớp học"}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-4 py-2 text-xs font-bold text-white shadow-sm"
                    >
                      Mở Camera
                    </button>
                    <label className="cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-xs">
                      Chọn ảnh
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleUploadLocketFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {cameraActive && !locketPhoto && (
              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Tắt cam
                </button>
                <button
                  type="button"
                  onClick={snapLocketPhoto}
                  aria-label="Chụp ảnh"
                  className="flex size-14 items-center justify-center rounded-full border-4 border-pink-200 bg-gradient-to-br from-pink-400 to-rose-500 text-white shadow-lg transition active:scale-90"
                >
                  <Camera className="size-6" />
                </button>
              </div>
            )}

            {locketPhoto && (
              <form onSubmit={handlePublishLocket} className="mt-4 space-y-3">
                <input
                  type="text"
                  value={locketCaption}
                  onChange={(e) => setLocketCaption(e.target.value)}
                  placeholder="Viết chú thích ngắn cho bức ảnh..."
                  className="w-full rounded-xl border border-pink-100 bg-pink-50/30 px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-300 focus:bg-white"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLocketPhoto(null);
                      void startCamera(facingMode);
                    }}
                    className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    Chụp lại
                  </button>
                  <button
                    type="submit"
                    disabled={postingLocket}
                    className="flex-1 rounded-xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
                  >
                    {postingLocket ? "Đang gửi..." : "Đăng Khoảng Khắc"}
                  </button>
                </div>
              </form>
            )}
          </div>
          )}

          {/* Locket Filter */}
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-xl bg-pink-50/80 p-1 ring-1 ring-pink-100">
              <button
                type="button"
                onClick={() => setLocketFilter("ALL")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  locketFilter === "ALL" ? "bg-white text-pink-600 shadow-2xs" : "text-slate-500"
                }`}
              >
                Tất cả ({allLocketPosts.length})
              </button>
              <button
                type="button"
                onClick={() => setLocketFilter("MINE")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  locketFilter === "MINE" ? "bg-white text-pink-600 shadow-2xs" : "text-slate-500"
                }`}
              >
                Ảnh của tôi
              </button>
            </div>
          </div>

          {/* Locket 12A6 Wall */}
          {locketPosts.length === 0 ? (
            <div className="soft-card p-10 text-center text-xs text-slate-400">
              Chưa có khoảnh khắc nào. Hãy chụp bức ảnh đầu tiên của 12A6!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {locketPosts.map((post) => {
                const canDelete = post.authorId === currentUserId || isTeacher;
                return (
                  <article key={post.id} className="soft-card cv-auto overflow-hidden p-3.5">
                    <div className="relative aspect-square overflow-hidden rounded-[22px] bg-slate-100">
                      <img
                        src={post.imageUrls[0]}
                        alt={post.content || "Khoảng Khắc 12A6"}
                        loading="lazy"
                        decoding="async"
                        onClick={() => setLightboxUrl(post.imageUrls[0])}
                        className="size-full cursor-pointer object-cover transition duration-300 hover:scale-[1.02]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950/55 to-transparent" />
                      <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                        <span className="truncate rounded-full bg-slate-900/60 px-2.5 py-1 text-[11px] font-bold text-white">
                          {post.authorName} · {formatRelativeVi(post.createdAt)}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            className="shrink-0 rounded-full bg-slate-900/60 p-1.5 text-white hover:bg-rose-600"
                            aria-label="Xóa Khoảng Khắc"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                      {post.content && (
                        <div className="absolute inset-x-2.5 bottom-2.5 rounded-2xl bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-white">
                          {post.content}
                        </div>
                      )}
                    </div>

                    {renderReactionsAndComments(post)}
                  </article>
                );
              })}
            </div>
          )}

          {locketCursor && locketFilter === "ALL" && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => loadMore("LOCKET")}
              className="soft-card w-full py-3 text-xs font-bold text-pink-600 transition hover:bg-pink-50/50 disabled:opacity-50"
            >
              {loadingMore ? "Đang tải thêm..." : "Xem thêm Khoảng Khắc cũ hơn"}
            </button>
          )}
        </div>
      )}

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="Xem ảnh lớn"
            className="max-h-[90dvh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
