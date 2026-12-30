"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Grid3X3,
  Heart,
  ImagePlus,
  Images,
  LayoutGrid,
  Maximize2,
  MessageCircle,
  Pause,
  Pin,
  Play,
  RefreshCw,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Timer,
  Trash2,
  User,
  X,
  Zap,
  ZapOff,
} from "lucide-react";
import { PraiseSendForm } from "./praise-send-form";
import { InstallAppGate } from "@/components/layout/install-app-gate";
import { LotusReactionIcon } from "@/components/lotus-icons";
import {
  LocketCameraArtIcon,
  LocketGridArtIcon,
  LocketShareArtIcon,
  LocketChatArtIcon,
  LocketTrashArtIcon,
  LocketGalleryArtIcon,
  LocketFlipArtIcon,
  LocketRecapArtIcon,
} from "@/components/ui/locket-icons";

export type ReactionKind = "LIKE" | "LOVE" | "CELEBRATE" | "INSIGHTFUL";

export type SocialComment = {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  authorAvatarUrl?: string | null;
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
  authorAvatarUrl?: string | null;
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

const REACTIONS: Array<{ type: ReactionKind; label: string }> = [
  { type: "LIKE", label: "Thích" },
  { type: "LOVE", label: "Tim" },
  { type: "CELEBRATE", label: "Haha" },
  { type: "INSIGHTFUL", label: "Cảm động" },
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
async function encodeCanvasSharp(canvas: HTMLCanvasElement, quality = 0.84): Promise<string> {
  const tryMime = async (mime: string, qualities: number[]) => {
    for (const q of qualities) {
      const blob = await canvasToBlob(canvas, mime, q);
      if (!blob) return null;
      if (mime === "image/webp" && blob.type !== "image/webp") return null;
      if (blob.size <= 140_000 || q === qualities[qualities.length - 1]) {
        return blobToDataUrl(blob);
      }
    }
    return null;
  };

  const webp = await tryMime("image/webp", [quality, 0.74, 0.66]);
  if (webp) return webp;

  const jpeg = await tryMime("image/jpeg", [quality, 0.74, 0.66]);
  if (jpeg) return jpeg;

  return canvas.toDataURL("image/jpeg", quality);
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

function AvatarCircle({
  name,
  avatarUrl,
  className = "size-9 text-xs",
}: {
  name: string;
  avatarUrl?: string | null;
  className?: string;
}) {
  const initial = name.trim().split(" ").pop()?.charAt(0) ?? "A";
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`shrink-0 rounded-full object-cover ring-1 ring-white/25 ${className}`}
      />
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 font-black text-white shadow-2xs ${className}`}
    >
      {initial}
    </span>
  );
}

export function PraiseHubClient({
  currentUserId,
  currentUserName,
  currentUserAvatarUrl = null,
  isTeacher,
  initialPosts,
  initialPostCursor,
  initialLocketCursor,
  praises,
  peers,
}: {
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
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
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});

  const toggleLikeComment = (commentId: string) => {
    setLikedComments((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    const prevPosts = posts;
    setPosts((cur) =>
      cur.map((p) =>
        p.id === postId ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) } : p
      )
    );
    try {
      const res = await fetch(
        `/api/posts/${postId}/comment?commentId=${encodeURIComponent(commentId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setPosts(prevPosts);
        showToast("Không xóa được bình luận.");
        return;
      }
      showToast("Đã xóa bình luận.");
    } catch {
      setPosts(prevPosts);
      showToast("Lỗi mạng khi xóa bình luận.");
    }
  };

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
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [deviceTier, setDeviceTier] = useState<"FLAGSHIP" | "MID" | "BUDGET">("MID");
  const [locketPanel, setLocketPanel] = useState<"CAMERA" | "HISTORY">("HISTORY");
  const [locketViewMode, setLocketViewMode] = useState<"SNAP" | "GRID">("SNAP");
  const [snapIndex, setSnapIndex] = useState(0);
  const [flashOn, setFlashOn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<1 | 1.5 | 2>(1);
  const [hwZoomSupported, setHwZoomSupported] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [timerSec, setTimerSec] = useState<0 | 3 | 5>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number } | null>(null);
  const [chatPostId, setChatPostId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [sendStage, setSendStage] = useState<"IDLE" | "FLYING_WIND" | "LAUNCH" | "DONE">("IDLE");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [contextPost, setContextPost] = useState<SocialPost | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingSnap, setIsDraggingSnap] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<
    Array<{
      id: number;
      type: ReactionKind;
      originX: number;
      originY: number;
      tx: number;
      ty: number;
      rot: number;
      scale: number;
      delay: number;
      duration: number;
    }>
  >([]);
  const [profileAuthor, setProfileAuthor] = useState<{
    id: string;
    name: string;
    role: string;
    avatarUrl?: string | null;
  } | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [recapIdx, setRecapIdx] = useState(0);
  const [recapPlaying, setRecapPlaying] = useState(true);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatBadgeRef = useRef<HTMLButtonElement | null>(null);
  const [chatBadgePop, setChatBadgePop] = useState(false);
  const [flyingComment, setFlyingComment] = useState<{
    id: number;
    text: string;
    startX: number;
    startY: number;
    dx: number;
    dy: number;
  } | null>(null);
  const [flyOutDir, setFlyOutDir] = useState<"UP" | "DOWN" | null>(null);
  const cameraSwipeStartYRef = useRef<number | null>(null);
  const [cameraDragY, setCameraDragY] = useState(0);

  const triggerSnapStep = (dir: "NEXT" | "PREV", total: number, currentIdx: number) => {
    if (flyOutDir) return;
    if (dir === "PREV" && currentIdx === 0 && isMobileDevice) {
      triggerHaptic(10);
      setFlyOutDir("DOWN");
      setTimeout(() => {
        setFlyOutDir(null);
        setDragOffset({ x: 0, y: 0 });
        setLocketPanel("CAMERA");
        void startCamera(facingMode);
      }, 190);
      return;
    }
    if (total <= 1 && !(dir === "NEXT" && isMobileDevice)) return;
    triggerHaptic(10);
    setFlyOutDir(dir === "NEXT" ? "UP" : "DOWN");
    setTimeout(() => {
      if (dir === "NEXT" && currentIdx >= total - 1 && isMobileDevice) {
        setFlyOutDir(null);
        setDragOffset({ x: 0, y: 0 });
        setLocketPanel("CAMERA");
        void startCamera(facingMode);
        return;
      }
      setSnapIndex(dir === "NEXT" ? (currentIdx + 1) % total : (currentIdx - 1 + total) % total);
      setFlyOutDir(null);
      setDragOffset({ x: 0, y: 0 });
    }, 190);
  };

  useEffect(() => {
    const detectHardware = () => {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      const touch = navigator.maxTouchPoints > 0;
      const mobileUa = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent);
      const mobile = (coarse && touch) || mobileUa;
      setIsMobileDevice(mobile);
      setLocketPanel(mobile ? "CAMERA" : "HISTORY");

      const cores = navigator.hardwareConcurrency ?? 4;
      const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
      const dpr = window.devicePixelRatio ?? 1;
      if (cores >= 6 || mem >= 6 || (dpr >= 3 && cores >= 4)) {
        setDeviceTier("FLAGSHIP");
      } else if (cores <= 2 || mem <= 2) {
        setDeviceTier("BUDGET");
      } else {
        setDeviceTier("MID");
      }
    };
    detectHardware();
  }, []);

  const [entryWelcome, setEntryWelcome] = useState<"WAIT" | "PLAY" | "FADE_OUT" | "DONE">("WAIT");
  const [momentWelcomePhase, setMomentWelcomePhase] = useState<"SPLASH" | "FADE_OUT" | "DONE">("DONE");
  const momentTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setEntryWelcome("DONE");
      return;
    }
    let t0: ReturnType<typeof setTimeout>;
    let t1: ReturnType<typeof setTimeout>;
    let t2: ReturnType<typeof setTimeout>;
    // Wait until page is loaded & settled on a frame before starting welcome animation
    const raf = requestAnimationFrame(() => {
      t0 = setTimeout(() => {
        setEntryWelcome("PLAY");
        t1 = setTimeout(() => setEntryWelcome("FADE_OUT"), 1500);
        t2 = setTimeout(() => setEntryWelcome("DONE"), 1850);
      }, 320);
    });
    return () => {
      cancelAnimationFrame(raf);
      if (t0) clearTimeout(t0);
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, []);

  const tryEnterMobileFullscreen = () => {
    if (!isMobileDevice || typeof document === "undefined") return;
    try {
      const standalone =
        window.matchMedia?.("(display-mode: standalone)").matches ||
        (navigator as { standalone?: boolean }).standalone === true;
      if (standalone || document.fullscreenElement) return;
      const el = document.documentElement;
      if (el.requestFullscreen) {
        void el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
      }
    } catch {
      // iOS Safari or restricted in-app webviews do not allow requestFullscreen; 100dvh handles layout cleanly.
    }
  };

  const exitMobileFullscreen = () => {
    if (typeof document === "undefined") return;
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const enterKhoangKhac = () => {
    tryEnterMobileFullscreen();
    momentTimersRef.current.forEach(clearTimeout);
    momentTimersRef.current = [];
    setActiveTab("LOCKET");
    if (isMobileDevice) {
      setLocketPanel("CAMERA");
      void startCamera(facingMode);
    } else {
      setLocketPanel("HISTORY");
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setMomentWelcomePhase("DONE");
      return;
    }
    setMomentWelcomePhase("SPLASH");
    const t1 = setTimeout(() => setMomentWelcomePhase("FADE_OUT"), 1450);
    const t2 = setTimeout(() => setMomentWelcomePhase("DONE"), 1800);
    momentTimersRef.current = [t1, t2];
  };

  const triggerHaptic = (ms = 12) => {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported devices
    }
  };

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
    const hadStream = Boolean(streamRef.current);
    stopCamera();
    setCameraError("");
    if (!isMobileDevice) {
      setCameraError("Chức năng chụp ảnh chỉ hỗ trợ trên thiết bị di động.");
      return;
    }
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setCameraError("Camera yêu cầu kết nối HTTPS bảo mật để hoạt động.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      const isInApp = /FBAN|FBAV|Zalo|Line|Instagram/i.test(navigator.userAgent);
      setCameraError(
        isInApp
          ? "Trình duyệt trong app chưa hỗ trợ camera trực tiếp. Hãy mở bằng Safari/Chrome hoặc chọn ảnh từ máy."
          : "Trình duyệt chưa hỗ trợ mở camera trực tiếp. Bạn có thể chọn ảnh từ máy."
      );
      return;
    }

    // Android Camera2 HAL needs a brief release window when flipping front <-> rear
    if (hadStream) {
      await new Promise((r) => setTimeout(r, 90));
    }

    const targetWidth =
      deviceTier === "FLAGSHIP" ? 1920 : deviceTier === "BUDGET" ? 960 : 1280;

    const tiers: MediaTrackConstraints[] = [
      // Letting OS choose native portrait/landscape height avoids iOS OverconstrainedError
      { facingMode: { ideal: mode }, width: { ideal: targetWidth } },
      { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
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
        setCameraError("Không truy cập được camera (hãy cấp quyền trong Cài đặt hoặc chọn ảnh từ máy).");
        return;
      }
    }

    streamRef.current = stream;
    setZoomLevel(1);
    setHwZoomSupported(false);
    const track = stream.getVideoTracks()[0];
    if (track && typeof track.getCapabilities === "function") {
      try {
        const caps = track.getCapabilities() as MediaTrackCapabilities & { zoom?: { max: number } };
        if (caps.zoom && caps.zoom.max >= 2) {
          setHwZoomSupported(true);
        }
        await track.applyConstraints({
          advanced: [
            {
              focusMode: "continuous",
              exposureMode: "continuous",
              whiteBalanceMode: "continuous",
            } as unknown as MediaTrackConstraintSet,
          ],
        });
      } catch {
        // ignore unsupported advanced constraints
      }
    }

    setCameraActive(true);
    setLocketPhoto(null);

    // Attach & play synchronously on the mounted <video> so iOS Safari keeps the user-gesture token
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.setAttribute("playsinline", "true");
      videoEl.muted = true;
      videoEl.srcObject = stream;
      try {
        await videoEl.play();
      } catch {
        // autoplay attribute handles playback on browsers that block immediate play()
      }
    }
  };

  useEffect(() => {
    if (activeTab !== "LOCKET") stopCamera();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Attach warmed-up camera stream as soon as <video> mounts after welcome splash
  useEffect(() => {
    const videoEl = videoRef.current;
    const stream = streamRef.current;
    if (cameraActive && stream && videoEl && videoEl.srcObject !== stream) {
      videoEl.setAttribute("playsinline", "true");
      videoEl.muted = true;
      videoEl.srcObject = stream;
      void videoEl.play().catch(() => {});
    }
  }, [cameraActive, momentWelcomePhase, locketPanel]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  const toggleFlash = async () => {
    const next = !flashOn;
    setFlashOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as MediaTrackConstraintSet],
        });
      } catch {
        // Front camera or unsupported device: screen-flash fallback on snap
      }
    }
  };

  const snapLocketPhoto = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.readyState < 2 || video.videoWidth === 0) {
      showToast("Camera đang khởi động, thử lại sau 1 giây.");
      return;
    }

    setShutterFlash(true);
    triggerHaptic(14);
    setTimeout(() => setShutterFlash(false), flashOn ? 240 : 140);

    // Instant capture directly from live high-res video stream (< 50ms, zero 1-2s stall)
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const effectiveZoom = hwZoomSupported ? 1 : zoomLevel;
    const cropSize = Math.min(srcW, srcH) / effectiveZoom;
    const sx = (srcW - cropSize) / 2;
    const sy = (srcH - cropSize) / 2;
    const maxOut = deviceTier === "FLAGSHIP" ? 1440 : 1200;
    const qualityOut = deviceTier === "FLAGSHIP" ? 0.84 : 0.8;
    const outSize = Math.min(maxOut, Math.round(cropSize));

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
    ctx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, outSize, outSize);

    const encoded = await encodeCanvasSharp(canvas, qualityOut);
    setLocketPhoto(encoded);
    stopCamera();
  };

  const cycleZoom = async () => {
    const next: 1 | 1.5 | 2 = zoomLevel === 1 ? 1.5 : zoomLevel === 1.5 ? 2 : 1;
    setZoomLevel(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && hwZoomSupported) {
      try {
        await track.applyConstraints({
          advanced: [{ zoom: next } as MediaTrackConstraintSet],
        });
      } catch {
        // fallback to software crop zoom
      }
    }
  };

  const handleTapFocus = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cameraActive || locketPhoto) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setFocusPoint({ x: xPct, y: yPct });
    setTimeout(() => setFocusPoint(null), 850);

    const track = streamRef.current?.getVideoTracks()[0];
    if (track) {
      try {
        await track.applyConstraints({
          advanced: [
            {
              focusMode: "continuous",
              pointsOfInterest: [{ x: xPct / 100, y: yPct / 100 }],
            } as unknown as MediaTrackConstraintSet,
          ],
        });
      } catch {
        // ignore on devices without pointsOfInterest
      }
    }
  };

  const triggerShutter = () => {
    if (!cameraActive) {
      void startCamera(facingMode);
      return;
    }
    if (countdown !== null) return;
    if (timerSec === 0) {
      void snapLocketPhoto();
      return;
    }
    let left: number = timerSec;
    setCountdown(left);
    const iv = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(iv);
        setCountdown(null);
        void snapLocketPhoto();
      } else {
        setCountdown(left);
      }
    }, 1000);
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
          authorAvatarUrl: currentUserAvatarUrl,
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
    if (!locketPhoto || postingLocket) return;
    setPostingLocket(true);
    setSendStage("FLYING_WIND");
    triggerHaptic(18);
    setUploadProgress(28);
    const progTimer = setInterval(() => {
      setUploadProgress((p) => (p !== null && p < 86 ? p + 12 : p));
    }, 180);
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
        clearInterval(progTimer);
        setUploadProgress(100);
        const newLocket: SocialPost = {
          id: json.post.id,
          shareCode: json.post.shareCode ?? null,
          kind: "LOCKET",
          authorId: currentUserId,
          authorName: currentUserName,
          authorRole: isTeacher ? "TEACHER" : "STUDENT",
          authorAvatarUrl: currentUserAvatarUrl,
          content: locketCaption.trim(),
          imageUrls: [locketPhoto],
          isPinned: false,
          createdAt: new Date().toISOString(),
          counts: { LIKE: 0, LOVE: 0, CELEBRATE: 0, INSIGHTFUL: 0 },
          myReaction: null,
          comments: [],
        };
        setPosts((prev) => [newLocket, ...prev]);

        // Phase 2: Plane launches away after upload completes
        setSendStage("LAUNCH");
        setTimeout(() => {
          // Phase 3: Green-pink checkmark pops in to mark completion
          setSendStage("DONE");
          triggerHaptic(14);
          setTimeout(() => {
            // Phase 4: Jump straight to the newly published Locket post
            stopCamera();
            setLocketPhoto(null);
            setLocketCaption("");
            setUploadProgress(null);
            setSendStage("IDLE");
            setPostingLocket(false);
            setLocketFilter("ALL");
            setSnapIndex(0);
            setLocketViewMode("SNAP");
            setLocketPanel("HISTORY");
            showToast("Đã gửi ảnh lên Khoảnh khắc 12A6!");
          }, 560);
        }, 290);
        return;
      } else {
        showToast(json.error || "Không thể đăng Khoảnh khắc.");
      }
    } catch {
      showToast("Lỗi kết nối khi gửi ảnh.");
    }
    clearInterval(progTimer);
    setSendStage("IDLE");
    setUploadProgress(null);
    setPostingLocket(false);
  };

  const spawnEmojiBurst = (
    type: ReactionKind,
    ev?: React.MouseEvent<HTMLElement>
  ) => {
    const base = Date.now() + Math.floor(Math.random() * 1000);
    const rect = ev?.currentTarget?.getBoundingClientRect();
    const vw = typeof window !== "undefined" ? window.innerWidth : 390;
    const vh = typeof window !== "undefined" ? window.innerHeight : 844;
    const originX = rect ? rect.left + rect.width / 2 : vw * 0.65;
    const originY = rect ? rect.top + rect.height / 2 : vh * 0.78;

    const burst = Array.from({ length: 16 }, (_, idx) => {
      const targetX = vw * (0.08 + Math.random() * 0.84);
      const targetY = vh * (0.08 + Math.random() * 0.56);
      return {
        id: base + idx,
        type,
        originX,
        originY,
        tx: Math.round(targetX - originX),
        ty: Math.round(targetY - originY),
        rot: Math.round(-36 + Math.random() * 72),
        scale: Number((0.85 + Math.random() * 0.85).toFixed(2)),
        delay: Math.round((idx % 5) * 45 + Math.random() * 45),
        duration: Math.round(1050 + Math.random() * 550),
      };
    });

    setFloatingEmojis((prev) => [...prev, ...burst]);
    setTimeout(() => {
      const ids = new Set(burst.map((b) => b.id));
      setFloatingEmojis((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 1900);
  };

  const handleReact = async (
    postId: string,
    type: ReactionKind,
    ev?: React.MouseEvent<HTMLElement>
  ) => {
    triggerHaptic(10);
    spawnEmojiBurst(type, ev);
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

  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const syncKeyboard = () => {
      const inset = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)));
      setKeyboardInset(inset > 80 ? inset : 0);
    };
    vv.addEventListener("resize", syncKeyboard);
    vv.addEventListener("scroll", syncKeyboard);
    return () => {
      vv.removeEventListener("resize", syncKeyboard);
      vv.removeEventListener("scroll", syncKeyboard);
    };
  }, []);

  const triggerSendLocketComment = (
    postId: string,
    originEl: HTMLElement | null
  ) => {
    const text = (commentDrafts[postId] ?? "").trim();
    if (!text) return;
    triggerHaptic(12);
    const originRect = originEl?.getBoundingClientRect();
    const badgeRect = chatBadgeRef.current?.getBoundingClientRect();
    if (originRect && badgeRect) {
      const startX = originRect.left + originRect.width / 2;
      const startY = originRect.top + originRect.height / 2;
      const endX = badgeRect.left + badgeRect.width / 2;
      const endY = badgeRect.top + badgeRect.height / 2;
      const id = Date.now();
      setFlyingComment({
        id,
        text,
        startX,
        startY,
        dx: Math.round(endX - startX),
        dy: Math.round(endY - startY),
      });
      setTimeout(() => {
        setChatBadgePop(true);
        setTimeout(() => setChatBadgePop(false), 360);
      }, 880);
      setTimeout(() => {
        setFlyingComment((cur) => (cur?.id === id ? null : cur));
      }, 1000);
    }
    void handleAddComment(postId);
  };

  const handleAddComment = async (postId: string, e?: React.FormEvent) => {
    e?.preventDefault();
    const text = (commentDrafts[postId] ?? "").trim();
    if (!text) return;
    const optId = `opt-${Date.now()}`;
    const optComment: SocialComment = {
      id: optId,
      authorId: currentUserId,
      authorName: currentUserName,
      authorRole: isTeacher ? "TEACHER" : "STUDENT",
      authorAvatarUrl: currentUserAvatarUrl,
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

  const handleDeletePost = (postId: string) => {
    setConfirmDeleteId(postId);
  };

  const confirmDeleteAction = async () => {
    const postId = confirmDeleteId;
    if (!postId) return;
    setConfirmDeleteId(null);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    await fetch(`/api/posts?id=${encodeURIComponent(postId)}`, { method: "DELETE" });
    triggerHaptic(15);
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

  useEffect(() => {
    if (!recapOpen || !recapPlaying || locketPosts.length <= 1) return;
    const iv = setInterval(() => {
      setRecapIdx((i) => (i + 1) % locketPosts.length);
    }, 2400);
    return () => clearInterval(iv);
  }, [recapOpen, recapPlaying, locketPosts.length]);

  const renderReactionsAndComments = (post: SocialPost) => {
    const activeReactionKinds = REACTIONS.filter((r) => (post.counts[r.type] ?? 0) > 0);
    const totalReactions = REACTIONS.reduce((acc, r) => acc + (post.counts[r.type] ?? 0), 0);

    return (
      <>
        {/* Facebook-style Reaction & Comment Summary Row */}
        {(totalReactions > 0 || post.comments.length > 0) && (
          <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              {totalReactions > 0 && (
                <>
                  <span className="flex -space-x-1">
                    {activeReactionKinds.slice(0, 3).map((r) => (
                      <span
                        key={r.type}
                        className="inline-flex rounded-full bg-white ring-1 ring-white"
                      >
                        <LotusReactionIcon type={r.type} className="size-4" />
                      </span>
                    ))}
                  </span>
                  <span className="font-semibold text-slate-600 tabular-nums">{totalReactions}</span>
                </>
              )}
            </div>
            {post.comments.length > 0 && (
              <button
                type="button"
                onClick={() => setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
                className="font-semibold text-slate-500 hover:underline"
              >
                {post.comments.length} bình luận
              </button>
            )}
          </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-pink-100/70 pt-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {REACTIONS.map((r) => {
              const active = post.myReaction === r.type;
              const cnt = post.counts[r.type] ?? 0;
              return (
                <button
                  key={r.type}
                  type="button"
                  onClick={(ev) => handleReact(post.id, r.type, ev)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-90 ${
                    active
                      ? "bg-pink-100 text-pink-700 ring-1 ring-pink-300"
                      : "bg-pink-50/50 text-slate-600 hover:bg-pink-50"
                  }`}
                >
                  <LotusReactionIcon type={r.type} className="size-4" />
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
              <span>Bình luận</span>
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
          <div className="mt-3 space-y-2.5 border-t border-pink-100/60 pt-3">
            {post.comments.length === 0 ? (
              <p className="py-2 text-center text-[11px] text-slate-400">
                Chưa có bình luận nào. Hãy bình luận đầu tiên!
              </p>
            ) : (
              post.comments.map((c, idx) => {
                const shortName = c.authorName.trim().split(" ").pop() ?? c.authorName;
                const canDel = c.authorId === currentUserId || post.authorId === currentUserId || isTeacher;
                const isLiked = Boolean(likedComments[c.id]);
                return (
                  <div
                    key={c.id}
                    style={{ animationDelay: `${Math.min(idx * 30, 150)}ms` }}
                    className="chat-bubble-in flex items-start gap-2"
                  >
                    <AvatarCircle
                      name={c.authorName}
                      avatarUrl={c.authorAvatarUrl}
                      className="mt-0.5 size-8 text-[11px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="inline-block max-w-full rounded-2xl bg-slate-100/95 px-3.5 py-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900">{c.authorName}</span>
                          {(c.authorRole === "TEACHER" || c.authorRole === "ADMIN") && (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">
                              GVCN
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap break-words leading-relaxed text-slate-800">
                          {c.content}
                        </p>
                      </div>
                      <div className="mt-1 flex items-center gap-3 px-2 text-[11px] font-semibold text-slate-400">
                        <span>{formatRelativeVi(c.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => toggleLikeComment(c.id)}
                          className={`inline-flex items-center gap-0.5 ${isLiked ? "react-pop text-pink-600" : "text-slate-500 hover:text-pink-500"}`}
                        >
                          <Heart className={`size-3 ${isLiked ? "fill-pink-500 text-pink-500" : ""}`} />
                          <span>{isLiked ? "Đã thích" : "Thích"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: `@${shortName} `,
                            }))
                          }
                          className="text-slate-500 hover:text-pink-600"
                        >
                          Trả lời
                        </button>
                        {canDel && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteComment(post.id, c.id)}
                            className="text-rose-500 hover:text-rose-600"
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            <form onSubmit={(e) => handleAddComment(post.id, e)} className="flex items-center gap-2 pt-1">
              <AvatarCircle
                name={currentUserName}
                avatarUrl={currentUserAvatarUrl}
                className="size-8 text-[11px]"
              />
              <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 ring-1 ring-slate-200/70 focus-within:bg-white focus-within:ring-pink-300">
                <input
                  type="text"
                  value={commentDrafts[post.id] ?? ""}
                  onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                  placeholder="Viết bình luận..."
                  className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-hidden"
                />
                <button
                  type="submit"
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-pink-400 to-rose-400 text-white transition hover:brightness-105 active:scale-90"
                  aria-label="Gửi bình luận"
                >
                  <Send className="size-3.5" />
                </button>
              </div>
            </form>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="lotus-canvas min-h-dvh px-3 py-4 sm:px-6 sm:py-6">
      {/* Post-load Welcome Animation (starts only after route settles) */}
      {entryWelcome !== "DONE" && (
        <div
          onClick={() => setEntryWelcome("DONE")}
          className={`fixed inset-0 z-[130] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#FFF8FB] px-6 text-center select-none ${
            entryWelcome === "FADE_OUT" ? "locket-splash-out pointer-events-none" : ""
          }`}
        >
          {entryWelcome !== "WAIT" && (
            <>
              <div className="flex flex-col items-center gap-2.5 sm:gap-3">
                <span
                  style={{ "--word-tilt": "-3deg", animationDelay: "30ms" } as React.CSSProperties}
                  className="locket-word-pop text-4xl font-black tracking-tight text-pink-500 sm:text-6xl"
                >
                  VƯỜN HOA
                </span>
                <span
                  style={{ "--word-tilt": "2.5deg", animationDelay: "130ms" } as React.CSSProperties}
                  className="locket-word-pop text-4xl font-black tracking-tight text-rose-500 sm:text-6xl"
                >
                  KHOẢNH KHẮC
                </span>
                <span
                  style={{ "--word-tilt": "-2deg", animationDelay: "230ms" } as React.CSSProperties}
                  className="locket-word-pop rounded-full bg-amber-100 px-6 py-1 text-3xl font-black tracking-wide text-amber-600 sm:text-5xl"
                >
                  12A6
                </span>
              </div>
              <p className="mt-8 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Chạm để vào ngay
              </p>
            </>
          )}
        </div>
      )}

      {/* Diagonal Staggered Welcome Animation when entering Khoảnh khắc 12A6 */}
      {activeTab === "LOCKET" && momentWelcomePhase !== "DONE" && (
        <div
          onClick={() => setMomentWelcomePhase("DONE")}
          className={`fixed inset-0 z-[130] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#FFF8FB] px-6 select-none ${
            momentWelcomePhase === "FADE_OUT" ? "locket-splash-out pointer-events-none" : ""
          }`}
        >
          <div className="flex w-full max-w-xs flex-col gap-3 sm:max-w-sm">
            <span
              style={{ "--word-tilt": "-3deg", animationDelay: "30ms" } as React.CSSProperties}
              className="locket-word-pop self-start text-4xl font-black tracking-tight text-pink-500 sm:text-6xl"
            >
              Khoảng
            </span>
            <span
              style={{ "--word-tilt": "2.5deg", animationDelay: "140ms" } as React.CSSProperties}
              className="locket-word-pop self-center pl-6 text-4xl font-black tracking-tight text-rose-500 sm:pl-10 sm:text-6xl"
            >
              Khắc
            </span>
            <span
              style={{ "--word-tilt": "-2deg", animationDelay: "250ms" } as React.CSSProperties}
              className="locket-word-pop self-end rounded-full bg-amber-100 px-6 py-1 text-3xl font-black tracking-wide text-amber-600 sm:text-5xl"
            >
              12A6
            </span>
          </div>
          <p className="mt-10 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Chạm để vào ngay
          </p>
        </div>
      )}

      <InstallAppGate />
      <div className={`locket-stage-unblur mx-auto max-w-5xl space-y-4 ${activeTab === "POSTS" ? "pb-28" : ""}`}>
        {/* Standalone Top Bar (Adapts cleanly when in dedicated Khoảnh khắc 12A6 mode) */}
        <div className="flex items-center justify-between gap-2">
          {activeTab === "LOCKET" ? (
            isMobileDevice && locketPanel === "HISTORY" ? (
              <button
                type="button"
                onClick={() => {
                  setLocketPanel("CAMERA");
                  void startCamera(facingMode);
                }}
                className="glass-btn-pink locket-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
              >
                <ArrowLeft className="size-3.5" />
                <Camera className="size-3.5" />
                <span>Chụp ảnh</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  exitMobileFullscreen();
                  setActiveTab("POSTS");
                }}
                className="glass-btn locket-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-pink-600"
              >
                <ArrowLeft className="size-3.5" />
                <span>Vườn hoa</span>
              </button>
            )
          ) : (
            <Link
              href="/dashboard"
              className="glass-btn locket-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-slate-700"
            >
              <ArrowLeft className="size-3.5" />
              <span>Về Trang chủ</span>
            </Link>
          )}

          {activeTab === "LOCKET" ? (
            <div className="flex items-center gap-2">
              {locketPosts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRecapIdx(0);
                    setRecapPlaying(true);
                    setRecapOpen(true);
                  }}
                  className="glass-btn-pink locket-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                >
                  <Film className="size-3.5" />
                  <span>Recap 12A6</span>
                </button>
              )}
              <Link
                href="/dashboard"
                onClick={exitMobileFullscreen}
                className="glass-btn locket-press inline-flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-xs font-bold text-slate-700"
              >
                Trang chủ
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={enterKhoangKhac}
              className="glass-btn-sky locket-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold sm:hidden"
            >
              <Camera className="size-3.5" />
              <span>Chụp ảnh ({locketPosts.length})</span>
            </button>
          )}
        </div>

        {toast && (
          <div className="locket-toast-down fixed top-4 left-1/2 z-[120] flex items-center gap-2 rounded-full bg-white/95 px-4 py-2.5 text-xs font-bold text-slate-800 shadow-lg ring-1 ring-pink-200">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
            <span>{toast}</span>
          </div>
        )}

      {/* Header + 2-Tab Switcher (Hidden in dedicated Khoảnh khắc 12A6 mode) */}
      {activeTab === "POSTS" && (
      <div className="lotus-banner rounded-3xl p-5 text-white shadow-[0_10px_28px_rgba(236,72,153,0.2)] sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold">
              <Heart className="size-3.5 fill-current" />
              Vườn hoa &amp; Khoảnh khắc 12A6
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
              Bảng tin &amp; Việc tốt
            </h1>
            <p className="mt-0.5 text-xs text-white/95">
              Chia sẻ khoảnh khắc đẹp, gửi lời khen và lan tỏa năng lượng tích cực cả lớp.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center rounded-full bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white">
            <span>{feedPosts.length} bài đăng · {locketPosts.length} khoảnh khắc</span>
          </div>
        </div>
      </div>
      )}

      {/* TAB 1: BÀI ĐĂNG & LỜI KHEN GVCN */}
      {activeTab === "POSTS" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            {/* Composer */}
            <form onSubmit={handleCreatePost} className="soft-card space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  {isTeacher ? "Đăng bài tuyên dương / thông báo của GVCN" : "Chia sẻ khoảnh khắc học tập"}
                </span>
                {isTeacher && (
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-pink-600">
                    <input
                      type="checkbox"
                      checked={pinPost}
                      onChange={(e) => setPinPost(e.target.checked)}
                      className="size-3.5 rounded accent-pink-500"
                    />
                    <Pin className="size-3" />
                    <span>Ghim bài</span>
                  </label>
                )}
              </div>

              <textarea
                rows={3}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Viết lời khen, việc tốt hoặc cảm nghĩ của bạn..."
                className="w-full rounded-2xl border border-pink-100 bg-pink-50/30 p-3 text-sm outline-hidden transition-colors focus:border-pink-300 focus:bg-white"
              />

              {/* Quick Emoji Icons — single scrollable row with hidden scrollbar */}
              <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {QUICK_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setPostText((prev) => `${prev}${ic}`)}
                    className="glass-btn flex size-10 shrink-0 items-center justify-center rounded-xl text-base active:scale-95"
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
                        aria-label="Xóa ảnh"
                        onClick={() => setPostImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-slate-900/75 text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="glass-btn-sky inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold">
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
                  className="glass-btn-pink inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-55"
                >
                  <Send className="size-3.5" />
                  <span>{posting ? "Đang đăng..." : "Đăng bài"}</span>
                </button>
              </div>
            </form>

            {/* Posts List */}
            {feedPosts.length === 0 ? (
              <div className="soft-card p-10 text-center">
                <Sparkles className="mx-auto mb-2 size-7 text-pink-400" />
                <p className="text-sm font-bold text-slate-700">Chưa có bài đăng nào</p>
                <p className="mt-1 text-xs text-slate-400">
                  Hãy đăng bài đầu tiên hoặc gửi một bông hoa việc tốt cho bạn bè!
                </p>
              </div>
            ) : (
              feedPosts.map((post) => {
                const authorIsTeacher = post.authorRole === "TEACHER" || post.authorRole === "ADMIN";
                const canDelete = post.authorId === currentUserId || isTeacher;
                return (
                  <article key={post.id} className="soft-card cv-auto p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <AvatarCircle
                          name={post.authorName}
                          avatarUrl={post.authorAvatarUrl}
                          className="size-10 text-xs"
                        />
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

      {/* TAB 2: KHOẢNH KHẮC 12A6 (DEDICATED CAMERA OR HISTORY VIEW) */}
      {activeTab === "LOCKET" && momentWelcomePhase !== "SPLASH" && (
        <div className="space-y-4">
          {/* Desktop View-Only Pill */}
          {!isMobileDevice && (
            <div className="soft-card mx-auto flex max-w-md items-center gap-3 p-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 via-pink-100 to-sky-100 text-pink-600">
                <Smartphone className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  Máy tính chỉ hỗ trợ xem Khoảnh khắc 12A6
                </p>
                <p className="text-[11px] text-slate-500">
                  Mở A6Class trên điện thoại để chụp ảnh bằng camera chất lượng gốc.
                </p>
              </div>
            </div>
          )}

          {/* MOBILE CAMERA STUDIO (Shown ONLY when locketPanel === "CAMERA" — Fullscreen Dark Locket Studio) */}
          {isMobileDevice && locketPanel === "CAMERA" && (
            <div
              onTouchStart={(e) => {
                tryEnterMobileFullscreen();
                if (keyboardInset > 0 || locketPhoto) return;
                const t = e.touches[0];
                if (t) cameraSwipeStartYRef.current = t.clientY;
              }}
              onTouchMove={(e) => {
                if (cameraSwipeStartYRef.current === null || keyboardInset > 0 || locketPhoto) return;
                const t = e.touches[0];
                if (!t) return;
                const dy = t.clientY - cameraSwipeStartYRef.current;
                if (dy < 0 && locketPosts.length > 0) {
                  setCameraDragY(Math.max(-280, dy));
                }
              }}
              onTouchEnd={(e) => {
                if (cameraSwipeStartYRef.current === null || keyboardInset > 0 || locketPhoto) return;
                const t = e.changedTouches[0];
                const dy = t ? t.clientY - cameraSwipeStartYRef.current : 0;
                cameraSwipeStartYRef.current = null;
                setCameraDragY(0);
                if (dy < -55 && locketPosts.length > 0) {
                  triggerHaptic(10);
                  stopCamera();
                  setSnapIndex(0);
                  setLocketPanel("HISTORY");
                }
              }}
              style={{
                ...(keyboardInset > 0 ? { paddingBottom: `${keyboardInset + 10}px` } : {}),
                transform: cameraDragY < 0 ? `translate3d(0, ${cameraDragY}px, 0)` : "translate3d(0, 0, 0)",
                transition: cameraDragY < 0 ? "none" : "transform 200ms cubic-bezier(.22,1,.36,1)",
              }}
              className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col justify-between overflow-hidden overscroll-none touch-none bg-[#0E0D10] px-4 pt-[max(14px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] text-white will-change-transform"
            >
              {/* Locket Top Bar */}
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      exitMobileFullscreen();
                      setActiveTab("POSTS");
                    }}
                    className="locket-press flex items-center gap-1.5 rounded-full bg-white/10 py-1 pr-3 pl-1 text-xs font-bold text-white/90 ring-1 ring-white/15"
                  >
                    <AvatarCircle
                      name={currentUserName}
                      avatarUrl={currentUserAvatarUrl}
                      className="size-7 text-[11px]"
                    />
                    <span>Vườn hoa</span>
                  </button>
                </div>

                <span className="rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-bold text-white/95 ring-1 ring-white/20">
                  12A6
                </span>

                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setLocketPanel("HISTORY");
                  }}
                  aria-label="Mở lịch sử Khoảnh khắc"
                  className="locket-press flex size-9 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 hover:bg-white/15"
                >
                  <LocketGridArtIcon className="size-5" />
                </button>
              </div>

              {/* Squircle Camera Viewfinder */}
              <div
                onClick={handleTapFocus}
                className={`relative mx-auto my-auto aspect-square w-full overflow-hidden rounded-[36px] bg-[#18161D] ring-2 ring-pink-400/50 shadow-[0_0_44px_-12px_rgba(244,114,182,0.45)] transition-all duration-200 ${
                  keyboardInset > 0 ? "max-w-[230px]" : "max-w-[380px]"
                }`}
              >
                {shutterFlash && (
                  <div className="pointer-events-none absolute inset-0 z-30 bg-white/95" />
                )}

                {/* Always-mounted <video> for instant iOS Safari user-gesture playback */}
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  style={
                    !hwZoomSupported && zoomLevel > 1
                      ? {
                          transform: `${facingMode === "user" ? "scaleX(-1) " : ""}scale(${zoomLevel})`,
                        }
                      : undefined
                  }
                  className={`size-full transform-gpu object-cover transition-transform duration-150 ${
                    cameraActive && !locketPhoto ? "block" : "hidden"
                  } ${
                    facingMode === "user" && (hwZoomSupported || zoomLevel === 1) ? "-scale-x-100" : ""
                  }`}
                />

                {/* 3x3 Rule-of-Thirds Grid */}
                {cameraActive && !locketPhoto && showGrid && (
                  <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3">
                    <div className="border-b border-r border-white/25" />
                    <div className="border-b border-r border-white/25" />
                    <div className="border-b border-white/25" />
                    <div className="border-b border-r border-white/25" />
                    <div className="border-b border-r border-white/25" />
                    <div className="border-b border-white/25" />
                    <div className="border-r border-white/25" />
                    <div className="border-r border-white/25" />
                    <div />
                  </div>
                )}

                {/* Tap-to-focus Reticle */}
                {focusPoint && (
                  <div
                    style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
                    className="pointer-events-none absolute z-20 size-14 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-pink-400 shadow-sm"
                  />
                )}

                {/* Countdown Overlay */}
                {countdown !== null && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25">
                    <span className="text-6xl font-black text-pink-300 drop-shadow-lg">
                      {countdown}
                    </span>
                  </div>
                )}

                {/* Top Camera Toolbar (Flash / Grid / Timer — no backdrop-blur over video for 60fps!) */}
                {cameraActive && !locketPhoto && (
                  <div
                    className="absolute inset-x-3.5 top-3.5 z-10 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={toggleFlash}
                      aria-label="Bật tắt đèn flash"
                      className={`flex size-9 items-center justify-center rounded-full transition ${
                        flashOn ? "bg-pink-500 text-white shadow-sm" : "bg-black/55 text-white"
                      }`}
                    >
                      {flashOn ? <Zap className="size-4 fill-current" /> : <ZapOff className="size-4" />}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowGrid((g) => !g)}
                        aria-label="Bật tắt lưới 3x3"
                        className={`flex size-9 items-center justify-center rounded-full transition ${
                          showGrid ? "bg-pink-500 text-white shadow-sm" : "bg-black/55 text-white"
                        }`}
                      >
                        <Grid3X3 className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 5 : 0))}
                        aria-label="Hẹn giờ chụp"
                        className={`inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition ${
                          timerSec > 0 ? "bg-pink-500 text-white shadow-sm" : "bg-black/55 text-white"
                        }`}
                      >
                        <Timer className="size-3.5" />
                        {timerSec > 0 && <span>{timerSec}s</span>}
                      </button>
                    </div>
                  </div>
                )}

                {/* Bottom Zoom Pill inside Viewfinder */}
                {cameraActive && !locketPhoto && (
                  <div
                    className="absolute bottom-3.5 left-1/2 z-10 -translate-x-1/2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={cycleZoom}
                      className="rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-pink-600 shadow-sm active:scale-95"
                    >
                      {zoomLevel}x
                    </button>
                  </div>
                )}

                {locketPhoto && (
                  <>
                    <img
                      src={locketPhoto}
                      alt="Ảnh Khoảnh khắc 12A6 vừa chụp"
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-x-4 bottom-4 z-10">
                      <input
                        type="text"
                        value={locketCaption}
                        onChange={(e) => setLocketCaption(e.target.value)}
                        placeholder="Thêm chú thích..."
                        className="w-full rounded-full bg-black/65 px-4 py-2 text-center text-xs font-medium text-white placeholder:text-white/65 outline-hidden ring-1 ring-white/25 focus:ring-pink-400"
                      />
                    </div>
                  </>
                )}

                {!cameraActive && !locketPhoto && (
                  <div className="flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#1C1824] via-[#17151C] to-[#131822] p-6 text-center">
                    <div className="flex size-16 items-center justify-center rounded-full bg-white/10 text-pink-400 ring-1 ring-white/15">
                      <Camera className="size-8" />
                    </div>
                    <p className="text-xs font-semibold text-white/80">
                      {cameraError || "Chạm để mở camera chất lượng gốc 12A6"}
                    </p>
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg transition active:scale-95"
                    >
                      Mở Camera
                    </button>
                  </div>
                )}
              </div>

              {/* Locket Bottom Shutter Controls */}
              {locketPhoto ? (
                <form onSubmit={handlePublishLocket} className="space-y-2.5 px-2">
                  {uploadProgress !== null && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: `${uploadProgress}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 transition-all duration-200"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-3 items-center gap-3">
                    <div className="flex justify-start">
                      <button
                        type="button"
                        onClick={() => {
                          setLocketPhoto(null);
                          void startCamera(facingMode);
                        }}
                        className="locket-press rounded-full bg-white/10 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/15"
                      >
                        Chụp lại
                      </button>
                    </div>
                    <div className="flex justify-center">
                      <button
                        type="submit"
                        disabled={postingLocket || sendStage !== "IDLE"}
                        className={`locket-press relative flex size-[72px] items-center justify-center overflow-hidden rounded-full text-white shadow-[0_0_26px_rgba(244,114,182,0.55)] ring-4 ring-white/25 transition-colors duration-300 ${
                          sendStage === "DONE"
                            ? "bg-gradient-to-br from-emerald-400 to-teal-500"
                            : "bg-gradient-to-br from-pink-400 via-rose-400 to-sky-400"
                        }`}
                        aria-label="Gửi Khoảnh khắc"
                      >
                        {sendStage === "FLYING_WIND" && (
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-start pl-2.5 opacity-60">
                            <span className="h-0.5 w-3 rounded-full bg-white/80" />
                          </span>
                        )}
                        {sendStage === "DONE" ? (
                          <Check className="locket-check-pop size-7 stroke-[3]" />
                        ) : (
                          <Send
                            className={`size-6 -translate-x-0.5 translate-y-0.5 ${
                              sendStage === "FLYING_WIND"
                                ? "locket-plane-wind"
                                : sendStage === "LAUNCH"
                                  ? "locket-send-fly"
                                  : ""
                            }`}
                          />
                        )}
                      </button>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setLocketPhoto(null);
                          setLocketCaption("");
                          void startCamera(facingMode);
                        }}
                        className="locket-press rounded-full bg-white/10 px-4 py-2.5 text-xs font-bold text-white/75 ring-1 ring-white/10"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-around px-2">
                  <label className="locket-press flex size-12 cursor-pointer items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 hover:bg-white/20">
                    <LocketGalleryArtIcon className="size-6" />
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleUploadLocketFile}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={triggerShutter}
                    aria-label="Chụp Khoảnh khắc"
                    className="flex size-[74px] items-center justify-center rounded-full bg-white shadow-[0_0_26px_rgba(244,114,182,0.55)] ring-[4px] ring-pink-400 transition active:scale-90"
                  >
                    <span className="size-[58px] rounded-full bg-gradient-to-br from-pink-50 via-white to-sky-50 ring-1 ring-pink-200/70" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = facingMode === "user" ? "environment" : "user";
                      setFacingMode(next);
                      if (cameraActive) void startCamera(next);
                    }}
                    aria-label="Đổi camera"
                    className="locket-press flex size-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 hover:bg-white/20"
                  >
                    <LocketFlipArtIcon className="size-6" />
                  </button>
                </div>
              )}

              {/* Open History View — swipe UP gesture hint (hidden when keyboard open) */}
              {keyboardInset === 0 && (
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setSnapIndex(0);
                  setLocketPanel("HISTORY");
                }}
                className="locket-press mt-2 flex w-full flex-col items-center gap-0.5 py-1 text-xs font-bold text-white/85 hover:text-white"
              >
                <span className="h-1 w-9 rounded-full bg-white/35 mb-0.5" />
                <span>Vuốt lên xem lịch sử ({locketPosts.length})</span>
              </button>
              )}
            </div>
          )}

          {/* HISTORY VIEW (Shown on Desktop, OR on Mobile ONLY when locketPanel === "HISTORY") */}
          {(!isMobileDevice || locketPanel === "HISTORY") && (
          <>
          {/* Filter & View Mode Bar */}
          <div className="mx-auto flex max-w-md items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-pink-50/90 p-1 ring-1 ring-pink-100">
              <button
                type="button"
                onClick={() => {
                  setLocketFilter("ALL");
                  setSnapIndex(0);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  locketFilter === "ALL" ? "bg-white text-pink-600 shadow-2xs" : "text-slate-500"
                }`}
              >
                Tất cả ({allLocketPosts.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocketFilter("MINE");
                  setSnapIndex(0);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  locketFilter === "MINE" ? "bg-white text-pink-600 shadow-2xs" : "text-slate-500"
                }`}
              >
                Ảnh của tôi
              </button>
            </div>

            <div className="inline-flex rounded-full bg-pink-50 p-1 ring-1 ring-pink-100">
              <button
                type="button"
                onClick={() => setLocketViewMode("SNAP")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  locketViewMode === "SNAP"
                    ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                Locket
              </button>
              <button
                type="button"
                onClick={() => setLocketViewMode("GRID")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  locketViewMode === "GRID"
                    ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                Lưới
              </button>
            </div>
          </div>

          {/* Friend Circle Story Strip (Desktop or Grid mode — hidden in mobile SNAP so full card + dock fit cleanly) */}
          {allLocketPosts.length > 0 && (locketViewMode === "GRID" || !isMobileDevice) && (() => {
            const seen = new Map<
              string,
              { id: string; name: string; avatarUrl: string | null; firstIdx: number; count: number }
            >();
            allLocketPosts.forEach((p, idx) => {
              const cur = seen.get(p.authorId);
              if (cur) {
                cur.count += 1;
                if (!cur.avatarUrl && p.authorAvatarUrl) cur.avatarUrl = p.authorAvatarUrl;
              } else {
                seen.set(p.authorId, {
                  id: p.authorId,
                  name: p.authorName,
                  avatarUrl: p.authorAvatarUrl ?? null,
                  firstIdx: idx,
                  count: 1,
                });
              }
            });
            const authors = Array.from(seen.values());
            return (
              <div className="mx-auto flex max-w-3xl items-center gap-2.5 overflow-x-auto px-1 py-1">
                {authors.map((a) => {
                  const shortName = a.name.trim().split(" ").pop() ?? a.name;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setLocketFilter("ALL");
                        setSnapIndex(a.firstIdx);
                        setLocketViewMode("SNAP");
                      }}
                      className="locket-press flex shrink-0 flex-col items-center gap-1"
                    >
                      <span className="relative flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 via-rose-400 to-sky-400 p-[2px] shadow-2xs">
                        {a.avatarUrl ? (
                          <img
                            src={a.avatarUrl}
                            alt={a.name}
                            className="size-full rounded-full bg-white object-cover"
                          />
                        ) : (
                          <span className="flex size-full items-center justify-center rounded-full bg-white text-xs font-black text-pink-600">
                            {shortName.charAt(0)}
                          </span>
                        )}
                        <span className="absolute -right-0.5 -bottom-0.5 rounded-full bg-amber-400 px-1 text-[9px] font-black text-slate-950 ring-2 ring-white">
                          {a.count}
                        </span>
                      </span>
                      <span className="max-w-[54px] truncate text-[10px] font-bold text-slate-600">
                        {shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* KHOẢNH KHẮC 12A6 HISTORY: SNAP VIEW OR GRID VIEW */}
          {locketPosts.length === 0 ? (
            <div className="soft-card mx-auto max-w-md space-y-3 p-10 text-center text-xs text-slate-400">
              <p>Chưa có khoảnh khắc nào. Hãy chụp bức ảnh đầu tiên của 12A6!</p>
              {isMobileDevice && (
                <button
                  type="button"
                  onClick={() => {
                    setLocketPanel("CAMERA");
                    void startCamera(facingMode);
                  }}
                  className="locket-press inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-400 to-rose-400 px-4 py-2 text-xs font-bold text-white shadow-sm"
                >
                  <Camera className="size-3.5" />
                  <span>Mở Camera chụp ngay</span>
                </button>
              )}
            </div>
          ) : locketViewMode === "SNAP" ? (
            (() => {
              const total = locketPosts.length;
              const safeIdx = Math.min(snapIndex, total - 1);
              const post = locketPosts[safeIdx];
              const next1Post = total > 1 ? locketPosts[(safeIdx + 1) % total] : null;
              const prev1Post = total > 1 ? locketPosts[(safeIdx - 1 + total) % total] : null;
              const next2Post = total > 2 ? locketPosts[(safeIdx + 2) % total] : null;
              const dragProgress = Math.min(1, Math.abs(dragOffset.y) / 95);
              const revealProgress = flyOutDir ? 1 : dragProgress;
              const isSwipingDown = dragOffset.y > 0 || flyOutDir === "DOWN";
              const isAtEndOnMobile = isMobileDevice && safeIdx >= total - 1 && !isSwipingDown;
              const isAtStartOnMobile = isMobileDevice && safeIdx === 0 && isSwipingDown;
              const revealPost = isSwipingDown ? (isAtStartOnMobile ? null : prev1Post) : (isAtEndOnMobile ? null : next1Post);
              const canDelete = post.authorId === currentUserId || isTeacher;
              const totalReactions = locketPosts.reduce(
                (acc, p) => acc + Object.values(p.counts).reduce((a, b) => a + b, 0),
                0
              );
              const contributorCounts = new Map<string, { name: string; count: number }>();
              for (const p of locketPosts) {
                const cur = contributorCounts.get(p.authorId);
                if (cur) cur.count += 1;
                else contributorCounts.set(p.authorId, { name: p.authorName, count: 1 });
              }
              const topContributors = Array.from(contributorCounts.values())
                .sort((a, b) => b.count - a.count)
                .slice(0, 3);

              // MOBILE: True Native CSS Full-Page Vertical Scroll-Snap (Locket / TikTok 120-240Hz!)
              if (isMobileDevice) {
                const activeSnapPost = locketPosts[Math.min(snapIndex, total - 1)] ?? post;
                return (
                  <div className="locket-slide-up fixed inset-0 z-[100] bg-[#0A0A0C] text-white">
                    {/* Minimal Locket Top Bar — ONLY 3 balanced controls (Left · Center · Right) */}
                    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 pt-[max(14px,env(safe-area-inset-top))] pb-2">
                      <span className="pointer-events-auto rounded-full bg-[#1D1C22]/95 px-3 py-1.5 text-xs font-bold text-white/80 ring-1 ring-white/12 tabular-nums">
                        {safeIdx + 1}/{total}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          setLocketFilter(locketFilter === "ALL" ? "MINE" : "ALL");
                          setSnapIndex(0);
                        }}
                        className="locket-press pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1D1C22]/95 px-4 py-1.5 text-xs font-bold text-white ring-1 ring-white/12"
                      >
                        <span className="size-1.5 rounded-full bg-pink-400" />
                        <span>{locketFilter === "ALL" ? "Tất cả ▾" : "Của tôi ▾"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (locketPosts.length > 0) {
                            setRecapIdx(0);
                            setRecapPlaying(true);
                            setRecapOpen(true);
                          }
                        }}
                        aria-label="Xem Recap 12A6"
                        className="locket-press pointer-events-auto flex size-[38px] items-center justify-center rounded-full bg-[#1D1C22]/95 ring-1 ring-white/12"
                      >
                        <Film className="size-4 text-pink-300" />
                      </button>
                    </div>

                    {/* Native Full-Page Vertical Scroll-Snap Feed */}
                    <div
                      onScroll={(e) => {
                        const el = e.currentTarget;
                        if (!el.clientHeight) return;
                        const nextIdx = Math.max(0, Math.min(total - 1, Math.round(el.scrollTop / el.clientHeight)));
                        if (nextIdx !== snapIndex) setSnapIndex(nextIdx);
                      }}
                      className="h-[100dvh] w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {locketPosts.map((p) => {
                        const pCanDelete = p.authorId === currentUserId || isTeacher;
                        return (
                          <section
                            key={p.id}
                            className="flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col items-center justify-center gap-3.5 px-4 pt-[max(62px,env(safe-area-inset-top))] pb-[max(96px,env(safe-area-inset-bottom))]"
                          >
                            {/* Photo Card + Author Pill tightly grouped (no dead black gap) */}
                            <div className="flex w-full max-w-[392px] flex-col items-center gap-3">
                              <div className="relative aspect-square w-full overflow-hidden rounded-[36px] bg-[#18161D] ring-1 ring-white/15">
                                <img
                                  src={p.imageUrls[0]}
                                  alt={p.content || "Khoảnh khắc 12A6"}
                                  loading="lazy"
                                  decoding="async"
                                  onClick={() => setLightboxUrl(p.imageUrls[0])}
                                  className="size-full object-cover"
                                />
                                {pCanDelete && (
                                  <button
                                    type="button"
                                    aria-label="Xóa ảnh"
                                    onClick={(ev) => {
                                      ev.stopPropagation();
                                      setConfirmDeleteId(p.id);
                                    }}
                                    className="locket-press absolute top-3 right-3 flex size-9 items-center justify-center rounded-full bg-black/55 ring-1 ring-white/15"
                                  >
                                    <LocketTrashArtIcon className="size-4" />
                                  </button>
                                )}
                                {p.content && (
                                  <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex justify-center">
                                    <span className="max-w-full rounded-full bg-black/65 px-4 py-1.5 text-center text-xs font-medium text-white">
                                      {p.content}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Author Pill right below photo */}
                              <button
                                type="button"
                                onClick={() =>
                                  setProfileAuthor({
                                    id: p.authorId,
                                    name: p.authorName,
                                    role: p.authorRole,
                                    avatarUrl: p.authorAvatarUrl,
                                  })
                                }
                                className="inline-flex items-center gap-2 rounded-full bg-[#1D1C22] px-3.5 py-1.5 ring-1 ring-white/10"
                              >
                                <AvatarCircle
                                  name={p.authorName}
                                  avatarUrl={p.authorAvatarUrl}
                                  className="size-6 text-[11px]"
                                />
                                <span className="text-xs font-bold text-white">{p.authorName}</span>
                                <span className="text-[11px] text-white/55">· {formatRelativeVi(p.createdAt)}</span>
                              </button>

                              {/* Reply & Quick Reactions */}
                              <div className="flex w-full items-center gap-2 rounded-full bg-[#1D1C22] px-3.5 py-1.5 ring-1 ring-white/10">
                                <input
                                  type="text"
                                  value={commentDrafts[p.id] ?? ""}
                                  onChange={(e) =>
                                    setCommentDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      triggerSendLocketComment(p.id, e.currentTarget);
                                    }
                                  }}
                                  placeholder="Trả lời..."
                                  className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-white/45 outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={(ev) => triggerSendLocketComment(p.id, ev.currentTarget)}
                                  disabled={!(commentDrafts[p.id] ?? "").trim()}
                                  aria-label="Gửi bình luận"
                                  className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                                    (commentDrafts[p.id] ?? "").trim()
                                      ? "bg-pink-500 text-white"
                                      : "bg-white/10 text-white/40"
                                  }`}
                                >
                                  <Send className="size-3.5" />
                                </button>
                                <div className="flex shrink-0 items-center gap-1">
                                  {REACTIONS.map((r) => {
                                    const active = p.myReaction === r.type;
                                    return (
                                      <button
                                        key={r.type}
                                        type="button"
                                        onClick={(ev) => handleReact(p.id, r.type, ev)}
                                        className={`flex size-8 items-center justify-center rounded-full ${
                                          active ? "bg-pink-500/35 ring-1.5 ring-pink-400" : "bg-white/5"
                                        }`}
                                        title={`${r.label} (${p.counts[r.type] ?? 0})`}
                                      >
                                        <LotusReactionIcon type={r.type} className="size-4" />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </section>
                        );
                      })}
                    </div>

                    {/* Fixed Locket 3-Button Bottom Dock (Grid | Camera | Chat) */}
                    {keyboardInset === 0 && (
                      <div className="fixed inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-20 flex justify-center px-4">
                        <div className="flex w-fit items-center gap-3 rounded-full bg-[#1D1C22]/95 px-3 py-1.5 shadow-2xl ring-1 ring-white/12">
                          <button
                            type="button"
                            onClick={() => setLocketViewMode("GRID")}
                            aria-label="Xem dạng lưới"
                            className="locket-press flex size-12 items-center justify-center rounded-full bg-white/10"
                          >
                            <LocketGridArtIcon className="size-6" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLocketPanel("CAMERA");
                              void startCamera(facingMode);
                            }}
                            aria-label="Về Camera chụp ảnh"
                            className="locket-press flex size-[54px] items-center justify-center rounded-full bg-white ring-[3.5px] ring-pink-400"
                          >
                            <LocketCameraArtIcon className="size-7" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setChatPostId(activeSnapPost.id)}
                            aria-label="Mở bình luận"
                            className="locket-press relative flex size-12 items-center justify-center rounded-full bg-white/10"
                          >
                            <LocketChatArtIcon className="size-6" />
                            {activeSnapPost.comments.length > 0 && (
                              <span className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-pink-500 text-[11px] font-bold text-white tabular-nums">
                                {activeSnapPost.comments.length}
                              </span>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  style={
                    isMobileDevice && keyboardInset > 0
                      ? { paddingBottom: `${keyboardInset + 10}px` }
                      : undefined
                  }
                  className={
                    isMobileDevice
                      ? "fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col justify-between overflow-hidden overscroll-none touch-none bg-[#0F0D13] bg-[radial-gradient(circle_at_50%_42%,rgba(244,114,182,0.16),rgba(56,189,248,0.08)_50%,transparent_75%)] px-4 pt-[max(12px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] text-white"
                      : "mx-auto grid max-w-3xl grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,300px)] lg:justify-center"
                  }
                  onTouchStart={isMobileDevice ? tryEnterMobileFullscreen : undefined}
                >
                <div
                  className={
                    isMobileDevice
                      ? "flex h-full w-full flex-col justify-between"
                      : "w-full rounded-[34px] bg-[#0F0D13] bg-[radial-gradient(circle_at_50%_40%,rgba(244,114,182,0.14),transparent_70%)] p-3.5 text-white shadow-2xl ring-1 ring-white/10 sm:p-4"
                  }
                >
                  {/* Top Bar */}
                  <div className="mb-2 flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      {isMobileDevice && (
                        <button
                          type="button"
                          onClick={() => {
                            setLocketPanel("CAMERA");
                            void startCamera(facingMode);
                          }}
                          className="locket-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/15 backdrop-blur-md hover:bg-white/15"
                        >
                          <LocketCameraArtIcon className="size-4" />
                          <span>Chụp</span>
                        </button>
                      )}
                      <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] font-bold text-white/60">
                        {safeIdx + 1}/{total}
                      </span>
                    </div>

                    {isMobileDevice && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocketFilter(locketFilter === "ALL" ? "MINE" : "ALL");
                          setSnapIndex(0);
                        }}
                        className="locket-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/15 backdrop-blur-md"
                      >
                        <span className="size-1.5 rounded-full bg-pink-400" />
                        <span>{locketFilter === "ALL" ? "Tất cả ▾" : "Của tôi ▾"}</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      {isMobileDevice && locketPosts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRecapIdx(0);
                            setRecapPlaying(true);
                            setRecapOpen(true);
                          }}
                          aria-label="Xem Recap 12A6"
                          className="locket-press flex size-8 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 hover:bg-white/20"
                        >
                          <LocketRecapArtIcon className="size-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          aria-label="Xóa Khoảnh khắc"
                          className="locket-press flex size-8 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 hover:bg-rose-600/80"
                        >
                          <LocketTrashArtIcon className="size-4" />
                        </button>
                      )}
                      <button
                        ref={chatBadgeRef}
                        type="button"
                        onClick={() => setChatPostId(post.id)}
                        className={`locket-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-pink-200 ring-1 ring-white/15 backdrop-blur-md transition-transform duration-200 hover:bg-white/20 ${
                          chatBadgePop ? "scale-125 bg-pink-500/40 ring-2 ring-pink-400" : ""
                        }`}
                      >
                        <LocketChatArtIcon className="size-4" />
                        <span className="tabular-nums">{post.comments.length}</span>
                      </button>
                    </div>
                  </div>

                  {/* Layered Stacked Squircle Deck (touch-none locks page scroll while dragging) */}
                  <div className="relative mx-auto my-auto aspect-square w-full max-w-[360px] touch-none select-none pb-2 sm:max-w-none sm:pb-3">
                    {/* Back Card 2 */}
                    {next2Post && !isSwipingDown && !isAtEndOnMobile && (
                      <div
                        style={{
                          transform: `translate3d(0, ${18 - revealProgress * 9}px, 0) scale(${0.88 + revealProgress * 0.06})`,
                          opacity: 0.25 + revealProgress * 0.3,
                        }}
                        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[34px] bg-[#1F1D24] ring-1 ring-white/10 will-change-transform ${
                          isDraggingSnap ? "" : "transition-transform duration-200 ease-out"
                        }`}
                      >
                        <img
                          src={next2Post.imageUrls[0]}
                          alt=""
                          decoding="async"
                          className="size-full object-cover"
                        />
                      </div>
                    )}

                    {/* Back Card 1 (Matches exact direction: prev1Post when swiping right, next1Post when swiping left, or Camera card at the end) */}
                    {revealPost ? (
                      <div
                        style={{
                          transform: `translate3d(0, ${10 * (1 - revealProgress)}px, 0) scale(${0.94 + revealProgress * 0.06})`,
                          opacity: 0.55 + revealProgress * 0.45,
                        }}
                        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[34px] bg-[#1F1D24] shadow-xl ring-1 ring-white/20 will-change-transform ${
                          isDraggingSnap ? "" : "transition-transform duration-200 ease-out"
                        }`}
                      >
                        <img
                          src={revealPost.imageUrls[0]}
                          alt=""
                          decoding="async"
                          className="size-full object-cover"
                        />
                      </div>
                    ) : isMobileDevice ? (
                      <div
                        style={{
                          transform: `translate3d(0, ${10 * (1 - revealProgress)}px, 0) scale(${0.94 + revealProgress * 0.06})`,
                          opacity: 0.65 + revealProgress * 0.35,
                        }}
                        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[34px] bg-[#18161D] ring-1 ring-pink-400/35 will-change-transform"
                      >
                        <LocketCameraArtIcon className="size-12" />
                        <span className="text-xs font-bold text-white/80">Vuốt tiếp để mở Camera</span>
                      </div>
                    ) : null}

                    {/* Active Top Card (key={post.id} ensures new card mounts in-place instead of sliding back from offscreen) */}
                    <div
                      key={post.id}
                      onTouchStart={(e) => {
                        if (flyOutDir) return;
                        e.stopPropagation();
                        const t = e.touches[0];
                        if (!t) return;
                        touchStartRef.current = { x: t.clientX, y: t.clientY };
                        setIsDraggingSnap(true);
                        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = setTimeout(() => {
                          triggerHaptic(20);
                          setContextPost(post);
                          setIsDraggingSnap(false);
                          setDragOffset({ x: 0, y: 0 });
                        }, 440);
                      }}
                      onTouchMove={(e) => {
                        if (flyOutDir) return;
                        e.stopPropagation();
                        if (!touchStartRef.current) return;
                        const t = e.touches[0];
                        if (!t) return;
                        const dx = t.clientX - touchStartRef.current.x;
                        const dy = t.clientY - touchStartRef.current.y;
                        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                          if (longPressTimerRef.current) {
                            clearTimeout(longPressTimerRef.current);
                            longPressTimerRef.current = null;
                          }
                        }
                        setDragOffset({
                          x: 0,
                          y: Math.max(-180, Math.min(180, dy)),
                        });
                      }}
                      onTouchEnd={(e) => {
                        e.stopPropagation();
                        if (longPressTimerRef.current) {
                          clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = null;
                        }
                        const { y } = dragOffset;
                        touchStartRef.current = null;
                        setIsDraggingSnap(false);

                        if ((total > 1 || isMobileDevice) && y < -48) {
                          triggerSnapStep("NEXT", total, safeIdx);
                        } else if ((total > 1 || isMobileDevice) && y > 48) {
                          triggerSnapStep("PREV", total, safeIdx);
                        } else {
                          setDragOffset({ x: 0, y: 0 });
                        }
                      }}
                      style={{
                        transform:
                          flyOutDir === "UP"
                            ? "translate3d(0, -118%, 0) scale(0.96)"
                            : flyOutDir === "DOWN"
                              ? "translate3d(0, 118%, 0) scale(0.96)"
                              : dragOffset.y !== 0
                                ? `translate3d(0, ${dragOffset.y}px, 0) scale(${1 - Math.min(0.05, Math.abs(dragOffset.y) / 2400)})`
                                : undefined,
                        opacity: flyOutDir ? 0 : 1,
                      }}
                      className={`relative z-10 size-full touch-none overscroll-none overflow-hidden rounded-[34px] bg-[#1F1D24] shadow-[0_24px_48px_rgba(0,0,0,0.65)] ring-1 ring-white/20 select-none will-change-transform ${
                        isDraggingSnap ? "" : "transition-transform duration-200 ease-out"
                      }`}
                    >
                      <img
                        key={post.id}
                        src={post.imageUrls[0]}
                        alt={post.content || "Khoảnh khắc 12A6"}
                        decoding="async"
                        draggable={false}
                        onClick={() => setLightboxUrl(post.imageUrls[0])}
                        className="size-full cursor-pointer object-cover"
                      />
                      {total > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              triggerSnapStep("PREV", total, safeIdx);
                            }}
                            aria-label="Ảnh trước"
                            className="locket-press absolute left-2.5 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white backdrop-blur-xs hover:bg-black/70 md:flex"
                          >
                            <ChevronLeft className="size-5" />
                          </button>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              triggerSnapStep("NEXT", total, safeIdx);
                            }}
                            aria-label="Ảnh tiếp theo"
                            className="locket-press absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white backdrop-blur-xs hover:bg-black/70 md:flex"
                          >
                            <ChevronRight className="size-5" />
                          </button>
                        </>
                      )}
                      {post.content && (
                        <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex justify-center">
                          <span className="max-w-full rounded-full bg-black/55 px-4 py-1.5 text-center text-xs font-medium text-white backdrop-blur-md">
                            {post.content}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Author + Relative Time Pill (Dark Frosted Locket Style) */}
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setProfileAuthor({
                          id: post.authorId,
                          name: post.authorName,
                          role: post.authorRole,
                          avatarUrl: post.authorAvatarUrl ?? null,
                        })
                      }
                      className="locket-press inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-white ring-1 ring-white/12 backdrop-blur-md hover:bg-white/15"
                    >
                      <AvatarCircle
                        name={post.authorName}
                        avatarUrl={post.authorAvatarUrl}
                        className="size-5 text-[10px]"
                      />
                      <span className="text-xs font-bold text-white">{post.authorName}</span>
                      <span className="text-[11px] text-white/55">· {formatRelativeVi(post.createdAt)}</span>
                    </button>
                  </div>

                  {/* Inline Reply + Quick Emoji Reactions (Zero-blur dark pill for instant swipe/typing speed) */}
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-full bg-[#1D1C22] px-3 py-1.5 ring-1 ring-white/10">
                    <input
                      type="text"
                      value={commentDrafts[post.id] ?? ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          triggerSendLocketComment(post.id, e.currentTarget);
                        }
                      }}
                      placeholder="Trả lời..."
                      className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-white/45 outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={(ev) => triggerSendLocketComment(post.id, ev.currentTarget)}
                      disabled={!(commentDrafts[post.id] ?? "").trim()}
                      aria-label="Gửi bình luận"
                      className={`locket-press flex size-8 shrink-0 items-center justify-center rounded-full transition ${
                        (commentDrafts[post.id] ?? "").trim()
                          ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm"
                          : "bg-white/10 text-white/40"
                      }`}
                    >
                      <Send className="size-3.5" />
                    </button>
                    {REACTIONS.map((r) => {
                      const active = post.myReaction === r.type;
                      return (
                        <button
                          key={r.type}
                          type="button"
                          onClick={(ev) => handleReact(post.id, r.type, ev)}
                          className={`locket-press flex size-9 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ${
                            active
                              ? "scale-110 bg-pink-500/35 ring-2 ring-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.55)]"
                              : "bg-white/5 hover:scale-105 hover:bg-white/15"
                          }`}
                          title={`${r.label} (${post.counts[r.type] ?? 0})`}
                        >
                          <LotusReactionIcon type={r.type} className="size-6" />
                        </button>
                      );
                    })}
                  </div>

                  {/* Bottom Dock — Exact Locket 3-button balanced pill (Grid | Camera | Chat) */}
                  {!(isMobileDevice && keyboardInset > 0) && (
                  <div className="mx-auto mt-3 flex w-fit items-center gap-3 rounded-full bg-[#1D1C22] px-3 py-1.5 ring-1 ring-white/10">
                    <button
                      type="button"
                      onClick={() => setLocketViewMode("GRID")}
                      aria-label="Xem dạng lưới"
                      className="locket-press flex size-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                    >
                      <LocketGridArtIcon className="size-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isMobileDevice) {
                          setLocketPanel("CAMERA");
                          void startCamera(facingMode);
                        } else {
                          showToast("Mở trên điện thoại để chụp Khoảnh khắc 12A6!");
                        }
                      }}
                      aria-label="Về Camera chụp ảnh"
                      className="locket-press flex size-[54px] items-center justify-center rounded-full bg-white ring-[3.5px] ring-pink-400"
                    >
                      <LocketCameraArtIcon className="size-7" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatPostId(post.id)}
                      aria-label="Mở bình luận"
                      className="locket-press relative flex size-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                    >
                      <LocketChatArtIcon className="size-6" />
                      {post.comments.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-pink-500 text-[11px] font-bold text-white tabular-nums">
                          {post.comments.length}
                        </span>
                      )}
                    </button>
                  </div>
                  )}
                </div>

                {/* Desktop Companion Panel: Class Pulse, Mini Album & Top Sharers */}
                <aside className="hidden space-y-4 lg:block">
                  <div className="soft-card space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">Nhịp sống 12A6</span>
                      <span className="rounded-full bg-pink-50 px-2.5 py-0.5 text-[10px] font-bold text-pink-600">
                        {total} khoảnh khắc
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="rounded-2xl bg-pink-50/70 p-2.5">
                        <p className="text-lg font-black text-pink-600 tabular-nums">{totalReactions}</p>
                        <p className="text-[10px] font-semibold text-slate-500">Lượt cảm xúc</p>
                      </div>
                      <div className="rounded-2xl bg-sky-50/80 p-2.5">
                        <p className="text-lg font-black text-sky-600 tabular-nums">{contributorCounts.size}</p>
                        <p className="text-[10px] font-semibold text-slate-500">Bạn tham gia</p>
                      </div>
                    </div>
                  </div>

                  <div className="soft-card space-y-2.5 p-4">
                    <p className="text-xs font-extrabold text-slate-900">Album vừa chụp</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {locketPosts.slice(0, 6).map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSnapIndex(idx)}
                          className={`locket-press aspect-square overflow-hidden rounded-xl ring-2 transition ${
                            idx === safeIdx ? "ring-pink-500" : "ring-transparent opacity-80 hover:opacity-100"
                          }`}
                        >
                          <img src={m.imageUrls[0]} alt="" loading="lazy" className="size-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="soft-card space-y-2.5 p-4">
                    <p className="text-xs font-extrabold text-slate-900">Gương mặt năng nổ</p>
                    <div className="space-y-1.5">
                      {topContributors.map((c, i) => (
                        <div key={c.name} className="flex items-center justify-between rounded-xl bg-amber-50/50 px-3 py-2 text-xs">
                          <span className="truncate font-bold text-slate-800">
                            #{i + 1} {c.name}
                          </span>
                          <span className="shrink-0 font-extrabold text-amber-600">{c.count} ảnh</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </aside>
                </div>
              );
            })()
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {locketPosts.map((post, idx) => {
                const canDelete = post.authorId === currentUserId || isTeacher;
                return (
                  <article key={post.id} className="soft-card cv-auto overflow-hidden p-3.5">
                    <div className="relative aspect-square overflow-hidden rounded-[22px] bg-slate-100">
                      <img
                        src={post.imageUrls[0]}
                        alt={post.content || "Khoảnh khắc 12A6"}
                        loading="lazy"
                        decoding="async"
                        onClick={() => {
                          setSnapIndex(idx);
                          setLocketViewMode("SNAP");
                        }}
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
                            aria-label="Xóa Khoảnh khắc"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                      {post.content && (
                        <div className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-slate-900/70 px-3 py-1 text-center text-xs font-medium text-white">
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
              className="soft-card mx-auto block w-full max-w-md py-3 text-xs font-bold text-pink-600 transition hover:bg-pink-50/50 disabled:opacity-50"
            >
              {loadingMore ? "Đang tải thêm..." : "Xem thêm Khoảnh khắc cũ hơn"}
            </button>
          )}
          </>
          )}
        </div>
      )}

      {/* Locket Facebook-Style Comment & Reply Sheet */}
      {chatPostId && (() => {
        const chatPost = posts.find((p) => p.id === chatPostId);
        if (!chatPost) return null;
        const chatReactionsTotal = REACTIONS.reduce((acc, r) => acc + (chatPost.counts[r.type] ?? 0), 0);
        const isDarkChat = activeTab === "LOCKET";
        return (
          <div
            style={keyboardInset > 0 ? { paddingBottom: `${keyboardInset}px` } : undefined}
            className="anim-backdrop fixed inset-0 z-[105] flex items-end justify-center bg-black/65 p-0 sm:items-center sm:p-4"
            onClick={() => setChatPostId(null)}
          >
            <div
              className={`anim-sheet flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-[28px] ${
                isDarkChat
                  ? "bg-[#141318] text-white ring-1 ring-white/12"
                  : "bg-white text-slate-900 ring-1 ring-pink-200/70"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className={`flex items-center justify-between border-b px-4 py-3 ${
                  isDarkChat ? "border-white/10" : "border-pink-100/80"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {chatPost.imageUrls[0] && (
                    <img
                      src={chatPost.imageUrls[0]}
                      alt=""
                      className={`size-10 shrink-0 rounded-xl object-cover ring-1 ${
                        isDarkChat ? "ring-white/15" : "ring-pink-100"
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <AvatarCircle
                        name={chatPost.authorName}
                        avatarUrl={chatPost.authorAvatarUrl}
                        className="size-5 text-[11px]"
                      />
                      <span
                        className={`truncate text-xs font-extrabold ${
                          isDarkChat ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {chatPost.authorName}
                      </span>
                    </div>
                    <p className={`text-[11px] ${isDarkChat ? "text-white/55" : "text-slate-400"}`}>
                      {formatRelativeVi(chatPost.createdAt)}
                      {chatPost.content ? ` · "${chatPost.content}"` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setChatPostId(null)}
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                    isDarkChat
                      ? "bg-white/10 text-white/80 hover:bg-white/20"
                      : "bg-slate-100 text-slate-600 hover:bg-pink-50 hover:text-pink-600"
                  }`}
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Reaction Bar */}
              <div
                className={`flex items-center justify-between border-b px-4 py-2 ${
                  isDarkChat
                    ? "border-white/8 bg-[#191820]"
                    : "border-pink-50 bg-pink-50/35"
                }`}
              >
                <div className="flex items-center gap-1">
                  {REACTIONS.map((r) => {
                    const active = chatPost.myReaction === r.type;
                    const cnt = chatPost.counts[r.type] ?? 0;
                    return (
                      <button
                        key={r.type}
                        type="button"
                        onClick={(ev) => handleReact(chatPost.id, r.type, ev)}
                        className={`locket-press inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${
                          isDarkChat
                            ? active
                              ? "bg-pink-500/30 text-pink-200 ring-1 ring-pink-400/70"
                              : "bg-white/8 text-white/75"
                            : active
                              ? "bg-pink-100 text-pink-700 ring-1 ring-pink-300"
                              : "bg-white text-slate-600 ring-1 ring-slate-200/70"
                        }`}
                      >
                        <LotusReactionIcon type={r.type} className="size-4" />
                        {cnt > 0 && <span className="tabular-nums">{cnt}</span>}
                      </button>
                    );
                  })}
                </div>
                <span className={`text-[11px] font-semibold ${isDarkChat ? "text-white/50" : "text-slate-400"}`}>
                  {chatReactionsTotal} · {chatPost.comments.length} bl
                </span>
              </div>

              {/* Animated Messenger/Locket-style Comment Thread (Left friends / Right mine, grouped!) */}
              <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
                {chatPost.comments.length === 0 ? (
                  <p className={`py-8 text-center text-xs ${isDarkChat ? "text-white/45" : "text-slate-400"}`}>
                    Chưa có bình luận nào. Hãy mở bát cho bức ảnh này!
                  </p>
                ) : (
                  chatPost.comments.map((c, idx) => {
                    const isMine = c.authorId === currentUserId;
                    const prev = chatPost.comments[idx - 1];
                    const sameAsPrev = prev && prev.authorId === c.authorId;
                    const next = chatPost.comments[idx + 1];
                    const sameAsNext = next && next.authorId === c.authorId;
                    const shortName = c.authorName.trim().split(" ").pop() ?? c.authorName;
                    return (
                      <div
                        key={c.id}
                        style={{ animationDelay: `${Math.min(idx * 35, 180)}ms` }}
                        className={`chat-bubble-in flex items-end gap-2 ${isMine ? "flex-row-reverse" : ""} ${
                          sameAsPrev ? "mt-0.5" : "mt-2.5"
                        }`}
                      >
                        {!isMine && (
                          <div className="w-8 shrink-0">
                            {!sameAsNext && (
                              <AvatarCircle
                                name={c.authorName}
                                avatarUrl={c.authorAvatarUrl}
                                className="size-8 text-[11px]"
                              />
                            )}
                          </div>
                        )}
                        <div className={`flex max-w-[78%] flex-col ${isMine ? "items-end" : "items-start"}`}>
                          {!isMine && !sameAsPrev && (
                            <div className="mb-1 flex items-center gap-1.5 px-2 text-[11px]">
                              <span className={`font-bold ${isDarkChat ? "text-white/75" : "text-slate-600"}`}>
                                {c.authorName}
                              </span>
                              {(c.authorRole === "TEACHER" || c.authorRole === "ADMIN") && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                                    isDarkChat ? "bg-amber-400/20 text-amber-200" : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  GVCN
                                </span>
                              )}
                            </div>
                          )}
                          <div
                            className={`rounded-2xl px-3.5 py-2 text-[13px] leading-snug ${
                              isMine
                                ? `bg-gradient-to-br from-pink-400 to-rose-400 text-white shadow-sm ${
                                    sameAsNext ? "rounded-br-md" : "rounded-br-xs"
                                  }`
                                : `${isDarkChat ? "bg-[#24232E] text-white" : "bg-slate-100 text-slate-900"} ${
                                    sameAsNext ? "rounded-bl-md" : "rounded-bl-xs"
                                  }`
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{c.content}</p>
                          </div>
                          {!sameAsNext && (() => {
                            const canDel = c.authorId === currentUserId || chatPost.authorId === currentUserId || isTeacher;
                            const isLiked = Boolean(likedComments[c.id]);
                            return (
                              <div
                                className={`mt-1 flex items-center gap-3 px-2 text-[11px] font-medium ${
                                  isDarkChat ? "text-white/50" : "text-slate-400"
                                }`}
                              >
                                <span>{formatRelativeVi(c.createdAt)}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleLikeComment(c.id)}
                                  className={`inline-flex items-center gap-0.5 ${
                                    isLiked
                                      ? "react-pop text-pink-400"
                                      : isDarkChat
                                        ? "text-white/60 hover:text-pink-300"
                                        : "text-slate-500 hover:text-pink-500"
                                  }`}
                                >
                                  <Heart className={`size-3 ${isLiked ? "fill-pink-500 text-pink-500" : ""}`} />
                                  <span>{isLiked ? "Đã thích" : "Thích"}</span>
                                </button>
                                {!isMine && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCommentDrafts((prevMap) => ({
                                        ...prevMap,
                                        [chatPost.id]: `@${shortName} `,
                                      }))
                                    }
                                    className={isDarkChat ? "text-pink-300 hover:text-pink-200" : "text-pink-500 hover:text-pink-600"}
                                  >
                                    Trả lời
                                  </button>
                                )}
                                {canDel && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteComment(chatPost.id, c.id)}
                                    className="text-rose-400 hover:text-rose-300"
                                  >
                                    Xóa
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Sticky Composer */}
              <div
                className={`border-t px-4 py-3 pb-[max(14px,env(safe-area-inset-bottom))] ${
                  isDarkChat
                    ? "border-white/10 bg-[#141318]"
                    : "border-pink-100/80 bg-white"
                }`}
              >
                <div className="flex items-center gap-2">
                  <AvatarCircle
                    name={currentUserName}
                    avatarUrl={currentUserAvatarUrl}
                    className="size-8 text-[11px]"
                  />
                  <div
                    className={`flex min-w-0 flex-1 items-center gap-1.5 rounded-full px-3.5 py-2 ring-1 ${
                      isDarkChat
                        ? "bg-[#22212B] ring-white/10 focus-within:ring-pink-400/60"
                        : "bg-slate-100 ring-slate-200/70 focus-within:bg-white focus-within:ring-pink-300"
                    }`}
                  >
                    <input
                      type="text"
                      value={commentDrafts[chatPost.id] ?? ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [chatPost.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleAddComment(chatPost.id);
                        }
                      }}
                      placeholder="Viết bình luận..."
                      className={`min-w-0 flex-1 bg-transparent text-xs outline-hidden ${
                        isDarkChat
                          ? "text-white placeholder:text-white/45"
                          : "text-slate-800 placeholder:text-slate-400"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(chatPost.id)}
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-pink-500 text-white active:scale-90"
                      aria-label="Gửi bình luận"
                    >
                      <Send className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Member Profile Sheet */}
      {profileAuthor && (() => {
        const memberMoments = allLocketPosts.filter((p) => p.authorId === profileAuthor.id);
        const isMemberTeacher = profileAuthor.role === "TEACHER" || profileAuthor.role === "ADMIN";
        return (
          <div
            className="anim-backdrop fixed inset-0 z-[105] flex items-end justify-center bg-slate-950/45 p-3 sm:items-center"
            onClick={() => setProfileAuthor(null)}
          >
            <div
              className="anim-sheet soft-card w-full max-w-sm rounded-[28px] bg-white p-5 text-slate-900 shadow-2xl ring-1 ring-pink-200/70"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AvatarCircle
                    name={profileAuthor.name}
                    avatarUrl={profileAuthor.avatarUrl}
                    className="size-12 text-base"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{profileAuthor.name}</p>
                    <p className="text-[11px] font-semibold text-pink-600">
                      {isMemberTeacher ? "Giáo viên chủ nhiệm" : "Thành viên Lớp 12A6"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileAuthor(null)}
                  className="rounded-full bg-pink-50 p-1.5 text-slate-600"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-pink-50/70 px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <User className="size-4 text-pink-500" />
                  Khoảnh khắc đã chia sẻ
                </span>
                <span className="text-sm font-extrabold text-pink-600">{memberMoments.length}</span>
              </div>
              {memberMoments.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = locketPosts.findIndex((p) => p.authorId === profileAuthor.id);
                    if (idx >= 0) {
                      setSnapIndex(idx);
                      setLocketViewMode("SNAP");
                    }
                    setProfileAuthor(null);
                  }}
                  className="locket-press mt-3 w-full rounded-full bg-gradient-to-r from-pink-400 to-rose-400 py-2.5 text-xs font-bold text-white shadow-sm"
                >
                  Xem khoảnh khắc mới nhất
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Recap 12A6 Slideshow Modal */}
      {recapOpen && locketPosts.length > 0 && (() => {
        const safeRecapIdx = Math.min(recapIdx, locketPosts.length - 1);
        const item = locketPosts[safeRecapIdx];
        return (
          <div
            className="anim-backdrop fixed inset-0 z-[108] flex items-center justify-center bg-slate-950/85 p-3"
            onClick={() => setRecapOpen(false)}
          >
            <div
              className="locket-viewer-in soft-card w-full max-w-md rounded-[32px] bg-white p-4 text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Story Progress Bars */}
              <div className="mb-3 flex gap-1">
                {locketPosts.slice(0, 12).map((p, idx) => (
                  <div key={p.id} className="h-1 flex-1 overflow-hidden rounded-full bg-pink-100">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-400 transition-all duration-300 ${
                        idx < safeRecapIdx ? "w-full" : idx === safeRecapIdx ? "w-full opacity-90" : "w-0"
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="size-4 text-pink-500" />
                  <span className="text-xs font-extrabold text-slate-900">
                    Recap Khoảnh khắc 12A6 ({safeRecapIdx + 1}/{locketPosts.length})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRecapPlaying((p) => !p)}
                    className="locket-press rounded-full bg-pink-50 p-1.5 text-pink-600"
                    aria-label={recapPlaying ? "Tạm dừng" : "Phát"}
                  >
                    {recapPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecapOpen(false)}
                    className="locket-press rounded-full bg-slate-100 p-1.5 text-slate-600"
                    aria-label="Đóng Recap"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative aspect-square overflow-hidden rounded-[28px] bg-slate-100">
                <img
                  key={item.id}
                  src={item.imageUrls[0]}
                  alt={item.content || "Recap 12A6"}
                  className="locket-crossfade size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setRecapIdx((i) => (i - 1 + locketPosts.length) % locketPosts.length)}
                  className="absolute inset-y-0 left-0 w-1/3"
                  aria-label="Ảnh trước"
                />
                <button
                  type="button"
                  onClick={() => setRecapIdx((i) => (i + 1) % locketPosts.length)}
                  className="absolute inset-y-0 right-0 w-1/3"
                  aria-label="Ảnh tiếp theo"
                />
                {item.content && (
                  <div className="pointer-events-none absolute inset-x-4 bottom-3 flex justify-center">
                    <span className="rounded-full bg-black/65 px-4 py-1.5 text-center text-xs font-medium text-white">
                      {item.content}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-800">
                  {item.authorName} · <span className="font-normal text-slate-400">{formatRelativeVi(item.createdAt)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleShare(item)}
                  className="locket-press inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-600"
                >
                  <Share2 className="size-3.5" />
                  <span>Chia sẻ</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Custom Confirm Delete Modal (Replaces native window.confirm) */}
      {confirmDeleteId && (
        <div
          className="anim-backdrop fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="locket-viewer-in soft-card w-full max-w-xs rounded-[28px] bg-white p-5 text-center shadow-2xl ring-1 ring-pink-200/80"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-1 ring-rose-100">
              <AlertTriangle className="size-6" />
            </div>
            <h3 className="mt-3 text-sm font-extrabold text-slate-900">Xóa nội dung này?</h3>
            <p className="mt-1 text-xs text-slate-500">
              Hành động này sẽ xóa vĩnh viễn bài đăng/khoảnh khắc và không thể khôi phục.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="locket-press rounded-full bg-slate-100 py-2.5 text-xs font-bold text-slate-700"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirmDeleteAction}
                className="locket-press rounded-full bg-gradient-to-r from-rose-500 to-pink-500 py-2.5 text-xs font-bold text-white shadow-sm"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Long-Press Context Menu for Khoảnh khắc */}
      {contextPost && (
        <div
          className="anim-backdrop fixed inset-0 z-[112] flex items-end justify-center bg-slate-950/45 p-3 sm:items-center"
          onClick={() => setContextPost(null)}
        >
          <div
            className="anim-sheet soft-card w-full max-w-xs space-y-1.5 rounded-[26px] bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-pink-200/80"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-3 py-1 text-[11px] font-bold text-slate-400">
              {contextPost.authorName} · {formatRelativeVi(contextPost.createdAt)}
            </p>
            <button
              type="button"
              onClick={() => {
                setLightboxUrl(contextPost.imageUrls[0]);
                setContextPost(null);
              }}
              className="locket-press flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-pink-50"
            >
              <Maximize2 className="size-4 text-pink-500" />
              <span>Xem toàn màn hình</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void handleShare(contextPost);
                setContextPost(null);
              }}
              className="locket-press flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-sky-50"
            >
              <Share2 className="size-4 text-sky-500" />
              <span>Chia sẻ link gọn</span>
            </button>
            {(contextPost.authorId === currentUserId || isTeacher) && (
              <button
                type="button"
                onClick={() => {
                  const id = contextPost.id;
                  setContextPost(null);
                  handleDeletePost(id);
                }}
                className="locket-press flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="size-4" />
                <span>Xóa khoảnh khắc</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Lightbox (Fullscreen Photo Viewer) */}
      {lightboxUrl && (
        <div
          className="anim-backdrop fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Đóng ảnh"
            className="locket-press absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Xem ảnh lớn"
            className="locket-viewer-in max-h-[90dvh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
      {/* Flying Comment Bubble -> Top-Right Chat Badge */}
      {flyingComment && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[136] overflow-hidden"
        >
          <span
            key={flyingComment.id}
            style={
              {
                left: `${flyingComment.startX}px`,
                top: `${flyingComment.startY}px`,
                "--dx": `${flyingComment.dx}px`,
                "--dy": `${flyingComment.dy}px`,
              } as React.CSSProperties
            }
            className="locket-comment-fly absolute inline-flex max-w-[160px] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg ring-2 ring-white/60"
          >
            <LocketChatArtIcon className="size-3.5 shrink-0" />
            <span className="truncate">{flyingComment.text}</span>
          </span>
        </div>
      )}

      {/* Fullscreen Floating Emoji Burst Layer */}
      {floatingEmojis.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[135] overflow-hidden"
        >
          {floatingEmojis.map((item) => (
            <span
              key={item.id}
              style={
                {
                  left: `${item.originX}px`,
                  top: `${item.originY}px`,
                  "--tx": `${item.tx}px`,
                  "--ty": `${item.ty}px`,
                  "--rot": `${item.rot}deg`,
                  "--sc": String(item.scale),
                  "--delay": `${item.delay}ms`,
                  "--dur": `${item.duration}ms`,
                } as React.CSSProperties
              }
              className="locket-emoji-spread absolute -translate-x-1/2 -translate-y-1/2"
            >
              <LotusReactionIcon type={item.type} className="size-8 drop-shadow-md" />
            </span>
          ))}
        </div>
      )}
      {/* Vườn Hoa 2-Button Floating Pill Bar (Bài đăng | Khoảnh khắc) */}
      {(activeTab === "POSTS" || (activeTab === "LOCKET" && locketViewMode === "GRID")) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
          <nav
            aria-label="Chuyển đổi Vườn Hoa"
            className="tammi-glass pointer-events-auto relative grid w-full max-w-[300px] grid-cols-2 items-center rounded-full p-1"
          >
            <span
              aria-hidden="true"
              style={{
                width: "calc(50% - 4px)",
                transform: `translate3d(${activeTab === "POSTS" ? "0%" : "100%"}, 0, 0)`,
              }}
              className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-gradient-to-b from-pink-100/95 via-pink-200/80 to-sky-100/80 shadow-[0_2px_0_rgba(244,114,182,0.35),inset_0_1.5px_0_rgba(255,255,255,0.95)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
            />
            <button
              type="button"
              onClick={() => {
                exitMobileFullscreen();
                setActiveTab("POSTS");
              }}
              className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-extrabold transition-colors active:scale-95 ${
                activeTab === "POSTS" ? "text-pink-600" : "text-slate-600"
              }`}
            >
              <Sparkles className="size-4 shrink-0" />
              <span>Bài đăng</span>
            </button>
            <button
              type="button"
              onClick={enterKhoangKhac}
              className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-extrabold transition-colors active:scale-95 ${
                activeTab === "LOCKET" ? "text-pink-600" : "text-slate-600"
              }`}
            >
              <Camera className="size-4 shrink-0" />
              <span>Khoảnh khắc</span>
            </button>
          </nav>
        </div>
      )}
      </div>
    </div>
  );
}
