import { useEffect, useRef, useState } from "react";
import { ensureAnonymousAuth } from "../services/auth.js";
import {
  clearSiteNoticeInFirebase,
  formatNoticeExpiry,
  getReasonMeta,
  isNoticeActive,
  NOTICE_REASONS,
  NOTICE_TTLS,
  publishSiteNoticeInFirebase,
  subscribeToSiteNotice,
} from "../services/siteNotice.js";

const DEFAULT_PRESET_MESSAGES = new Set(NOTICE_REASONS.map((r) => r.defaultMessage).filter(Boolean));

export default function SiteNoticeScreen() {
  const [notice, setNotice] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1280
  );
  const [reason, setReason] = useState("closed");
  const [message, setMessage] = useState(NOTICE_REASONS[0].defaultMessage);
  const [ttl, setTtl] = useState("24h");
  const [editingExpiry, setEditingExpiry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "ok" | "err", text: string }
  const textareaRef = useRef(null);

  const isMobile = viewportWidth <= 700;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    ensureAnonymousAuth().catch(console.error);
    const unsubscribe = subscribeToSiteNotice((nextNotice) => {
      setNotice(nextNotice);
      setNowMs(Date.now());
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!notice?.active || notice?.expiresAt == null) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [notice?.active, notice?.expiresAt]);

  const active = isNoticeActive(notice, nowMs);

  const handleSelectReason = (nextKey) => {
    setReason(nextKey);
    const meta = getReasonMeta(nextKey);
    const trimmed = message.trim();
    if (!trimmed || DEFAULT_PRESET_MESSAGES.has(trimmed)) {
      setMessage(meta.defaultMessage);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (saving || !message.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await publishSiteNoticeInFirebase({
        reason,
        message,
        ttl,
        preserveExpiresAt:
          editingExpiry && editingExpiry.ttl === ttl ? editingExpiry.expiresAt : undefined,
      });
      setEditingExpiry(null);
      setFeedback({ type: "ok", text: "ההודעה פורסמה ומוצגת כעת ללקוחות באתר." });
    } catch (err) {
      console.error("Failed to publish site notice:", err);
      setFeedback({ type: "err", text: "פרסום ההודעה נכשל. בדקו חיבור והרשאות ונסו שוב." });
    } finally {
      setSaving(false);
    }
  };

  const handleEditActive = () => {
    if (!notice) return;
    const activeTtl = notice.ttl || "24h";
    setReason(notice.reason || "other");
    setMessage(notice.message || "");
    setTtl(activeTtl);
    setEditingExpiry({ ttl: activeTtl, expiresAt: notice.expiresAt ?? null });
    setFeedback(null);
    textareaRef.current?.focus();
    textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleClearActive = async () => {
    if (clearing) return;
    setClearing(true);
    setFeedback(null);
    try {
      await clearSiteNoticeInFirebase();
      setEditingExpiry(null);
      setFeedback({ type: "ok", text: "ההודעה בוטלה והוסרה מהאתר." });
    } catch (err) {
      console.error("Failed to clear site notice:", err);
      setFeedback({ type: "err", text: "ביטול ההודעה נכשל. נסו שוב." });
    } finally {
      setClearing(false);
    }
  };

  const selectedReasonMeta = getReasonMeta(reason);

  return (
    <div
      dir="rtl"
      style={{
        minHeight: "100vh",
        padding: isMobile ? "12px 12px 24px" : "14px 18px 32px",
        boxSizing: "border-box",
        background: "linear-gradient(180deg, #faf3ea 0%, #f5eadc 100%)",
        textAlign: "right",
      }}
    >
      {/* Shared Brand Header */}
      <header
        style={{
          maxWidth: 780,
          margin: "0 auto 16px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: isMobile ? "8px 12px" : "10px 16px",
          background: "#2b2118",
          color: "white",
          borderRadius: 18,
          boxShadow: "0 10px 24px rgba(43,33,24,0.18)",
        }}
      >
        <img
          src="/logo.png"
          alt="הנחשוניה"
          style={{ height: 42, width: 42, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
        />
        <span style={{ fontWeight: 900, fontSize: isMobile ? 16 : 18, color: "#f39a3d", lineHeight: 1.25 }}>
          הנחשוניה
          {isMobile ? <br /> : " | "}
          <span style={{ color: "#f3e3cf", fontWeight: 700, fontSize: isMobile ? 12.5 : 15 }}>
            בני דקלים | אוכלים טוב, עושים טוב!
          </span>
        </span>
        <a
          href="/"
          style={{
            marginInlineStart: "auto",
            padding: "7px 14px",
            borderRadius: 999,
            background: "rgba(243,227,207,0.14)",
            border: "1px solid rgba(243,227,207,0.3)",
            color: "#f3e3cf",
            textDecoration: "none",
            fontWeight: 800,
            fontSize: 13,
            whiteSpace: "nowrap",
          }}
        >
          צפייה באתר ←
        </a>
      </header>

      <div
        style={{
          maxWidth: 780,
          width: "100%",
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
      {/* Publish Notice Form Card */}
      <div
        style={{
          background: "white",
          border: "1px solid #ecdfd0",
          borderRadius: 24,
          boxShadow: "0 14px 36px rgba(43,33,24,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: isMobile ? "16px 16px 14px" : "20px 26px 16px",
            borderBottom: "1px solid #f3e3cf",
            background: "linear-gradient(180deg, #fffdf9 0%, #fcf6ee 100%)",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: "linear-gradient(135deg, #fdebe4 0%, #fff4e3 100%)",
              border: "1px solid #f9d7a7",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              flexShrink: 0,
            }}
          >
            📢
          </span>
          <div>
            <h2 style={{ margin: 0, fontSize: isMobile ? 18 : 20, fontWeight: 900, color: "#2b2118" }}>
              ניהול הודעת אתר ללקוחות
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "#7c6552", fontWeight: 600 }}>
              ההודעה תוצג מיד לכל מבקר באתר ותוסר אוטומטית בתום התוקף
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePublish}
          style={{
            padding: isMobile ? "18px 16px 20px" : "24px 26px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {/* Reason radio chips */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#2b2118" }}>סיבת ההודעה</div>
            <div role="radiogroup" aria-label="סיבת ההודעה" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {NOTICE_REASONS.map((item) => {
                const checked = reason === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => handleSelectReason(item.key)}
                    style={chipBtnStyle(checked)}
                  >
                    <span aria-hidden="true" style={radioDotStyle(checked)}>
                      {checked && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#e2552a" }} />}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: 12.5, color: "#7c6552", fontWeight: 600 }}>
              {selectedReasonMeta.blocksOrdering
                ? "⚠️ במצב \"סגור היום\" מסך ההזמנות מוחלף בעמוד הודעת סגירה עד לביטול או תום התוקף."
                : "ℹ️ במצב זה ההודעה מוצגת כבאנר בולט בראש עמוד ההזמנות והלקוחות יכולים להמשיך להזמין."}
            </div>
          </div>

          {/* Textarea */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label htmlFor="site-notice-textarea" style={{ fontSize: 15, fontWeight: 800, color: "#2b2118" }}>
              נוסח ההודעה ללקוחות
            </label>
            <textarea
              ref={textareaRef}
              id="site-notice-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="כתבו כאן את ההודעה שתוצג ללקוחות..."
              rows={4}
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: 16,
                border: "1.5px solid #ecdfd0",
                background: "#fffdfb",
                color: "#2b2118",
                fontSize: 15.5,
                fontWeight: 500,
                lineHeight: 1.6,
                resize: "vertical",
                fontFamily: "inherit",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* TTL radio chips */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#2b2118" }}>🕐 משך תוקף ההודעה</div>
            <div role="radiogroup" aria-label="משך תוקף ההודעה" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {NOTICE_TTLS.map((item) => {
                const checked = ttl === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => {
                      if (item.key !== ttl) {
                        setTtl(item.key);
                        setEditingExpiry(null);
                      }
                    }}
                    style={chipBtnStyle(checked)}
                  >
                    <span aria-hidden="true" style={radioDotStyle(checked)}>
                      {checked && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#e2552a" }} />}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {feedback && (
            <div
              role="status"
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 14,
                background: feedback.type === "ok" ? "#dcfce7" : "#fef2f2",
                color: feedback.type === "ok" ? "#15803d" : "#b91c1c",
                border: `1px solid ${feedback.type === "ok" ? "#bbf7d0" : "#fecaca"}`,
              }}
            >
              {feedback.text}
            </div>
          )}

          {/* Submit row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              paddingTop: 10,
              borderTop: "1px solid #f3e3cf",
            }}
          >
            <span style={{ fontSize: 13, color: "#7c6552", fontWeight: 600 }}>
              השינוי מתעדכן בזמן אמת אצל כל הלקוחות המחוברים.
            </span>
            <button
              type="submit"
              disabled={saving || !message.trim()}
              style={{
                border: "none",
                background:
                  saving || !message.trim()
                    ? "#d6ccc2"
                    : "linear-gradient(135deg, #e2552a 0%, #f06a32 100%)",
                color: "white",
                padding: "13px 28px",
                borderRadius: 16,
                fontSize: 16,
                fontWeight: 900,
                cursor: saving || !message.trim() ? "not-allowed" : "pointer",
                fontFamily: "inherit",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                boxShadow: saving || !message.trim() ? "none" : "0 12px 24px rgba(226,85,42,0.28)",
                width: isMobile ? "100%" : "auto",
                justifyContent: "center",
              }}
            >
              <span aria-hidden="true">📢</span>
              <span>{saving ? "מפרסם..." : "פרסם הודעה"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Currently Active Notice Card */}
      {active ? (
        <div
          style={{
            background: "white",
            border: "1.5px solid #f9d7a7",
            borderRadius: 24,
            boxShadow: "0 14px 36px rgba(43,33,24,0.08)",
            padding: isMobile ? "18px 16px" : "22px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            borderInlineStart: "6px solid #e2552a",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#2b2118" }}>
              📢 הודעה פעילה כרגע
            </h3>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#dcfce7",
                color: "#15803d",
                padding: "4px 12px",
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 800,
              }}
            >
              ● מוצגת כעת ללקוחות ({getReasonMeta(notice.reason).label})
            </span>
          </div>

          <div
            style={{
              background: "#fbf6ef",
              border: "1px solid #ecdfd0",
              borderRadius: 16,
              padding: "14px 16px",
              fontSize: 16,
              fontWeight: 700,
              color: "#2b2118",
              lineHeight: 1.65,
              whiteSpace: "pre-line",
            }}
          >
            {notice.message}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#fff4e3",
                border: "1px solid #f9d7a7",
                color: "#2b2118",
                padding: "7px 14px",
                borderRadius: 999,
                fontSize: 13.5,
                fontWeight: 800,
              }}
            >
              <span aria-hidden="true">🕐</span>
              <span>בתוקף עד: {formatNoticeExpiry(notice.expiresAt, nowMs)}</span>
            </span>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleEditActive}
                style={{
                  border: "1.5px solid #ecdfd0",
                  background: "white",
                  color: "#2b2118",
                  padding: "10px 18px",
                  borderRadius: 14,
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                ✏️ ערוך
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={handleClearActive}
                style={{
                  border: "1.5px solid #fecaca",
                  background: "#fef2f2",
                  color: "#b91c1c",
                  padding: "10px 18px",
                  borderRadius: 14,
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: clearing ? "not-allowed" : "pointer",
                  fontFamily: "inherit",
                }}
              >
                {clearing ? "מבטל..." : "🗑 בטל הודעה"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            background: "white",
            border: "1px dashed #e3d1bc",
            borderRadius: 20,
            padding: "18px 22px",
            color: "#7c6552",
            fontWeight: 700,
            fontSize: 14.5,
            textAlign: "center",
          }}
        >
          אין כרגע הודעה פעילה באתר — הלקוחות רואים את עמוד ההזמנות כרגיל.
        </div>
      )}
      </div>
    </div>
  );
}

function chipBtnStyle(checked) {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 16px",
    borderRadius: 14,
    border: checked ? "1.5px solid #e2552a" : "1.5px solid #ecdfd0",
    background: checked ? "linear-gradient(135deg, #fff2eb 0%, #ffe6d7 100%)" : "#fbf6ef",
    color: checked ? "#c8441d" : "#3a2c20",
    fontSize: 14.5,
    fontWeight: 700,
    cursor: "pointer",
    fontFamily: "inherit",
    boxShadow: checked ? "0 6px 16px rgba(226,85,42,0.14)" : "none",
  };
}

function radioDotStyle(checked) {
  return {
    width: 16,
    height: 16,
    borderRadius: "50%",
    border: `2px solid ${checked ? "#e2552a" : "#d6c4b0"}`,
    background: "white",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };
}
