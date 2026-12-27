import { formatNoticeExpiry, getReasonMeta } from "../services/siteNotice.js";

const HERO_IMAGE_URL =
  "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?auto=format&fit=crop&w=1400&q=80";

export default function SiteNoticeBanner({
  notice,
  nowMs,
  isMobile = false,
  compact = false,
  onOpenContacts,
  onOpenCerts,
  onOpenPrivacy,
}) {
  if (!notice) return null;

  const reasonMeta = getReasonMeta(notice.reason);
  const expiryText = formatNoticeExpiry(notice.expiresAt, nowMs);

  // Non-blocking notice (or compact banner while customer has an active order/cart)
  if (!reasonMeta.blocksOrdering || compact) {
    return (
      <div
        role="status"
        style={{
          marginBottom: 12,
          borderRadius: 20,
          background: "linear-gradient(135deg, #fffdf9 0%, #fff4e3 100%)",
          border: "1.5px solid #f9d7a7",
          boxShadow: "0 10px 26px rgba(43, 33, 24, 0.08)",
          overflow: "hidden",
          direction: "rtl",
          textAlign: "right",
        }}
      >
        <div
          style={{
            height: 5,
            background: "linear-gradient(90deg, #e2552a 0%, #f39a3d 60%, #e2552a 100%)",
          }}
        />
        <div
          style={{
            padding: isMobile ? "14px 16px" : "16px 20px",
            display: "flex",
            alignItems: isMobile ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12, flex: "1 1 260px" }}>
            <span
              aria-hidden="true"
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "#fdebe4",
                border: "1px solid #f9d7a7",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              ⚠️
            </span>
            <div>
              <div style={{ fontWeight: 900, fontSize: isMobile ? 15 : 16, color: "#2b2118", marginBottom: 2 }}>
                עדכון חשוב · {reasonMeta.label}
              </div>
              <div style={{ fontWeight: 600, fontSize: isMobile ? 14 : 15, color: "#3a2c20", lineHeight: 1.55, whiteSpace: "pre-line" }}>
                {notice.message}
              </div>
            </div>
          </div>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #f9d7a7",
              color: "#2b2118",
              padding: "6px 12px",
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 800,
              whiteSpace: "nowrap",
            }}
          >
            <span aria-hidden="true">🕐</span>
            <span>בתוקף עד: {expiryText}</span>
          </span>
        </div>
      </div>
    );
  }

  // Blocking notice (closed today): full customer landing view matching the approved mockup
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        direction: "rtl",
      }}
    >
      {/* Hero strip */}
      <div
        style={{
          position: "relative",
          borderRadius: 24,
          overflow: "hidden",
          minHeight: isMobile ? 180 : 220,
          display: "flex",
          alignItems: "flex-end",
          padding: isMobile ? "18px 18px" : "24px 28px",
          backgroundColor: "#2b2118",
          backgroundImage: `linear-gradient(105deg, rgba(43,33,24,0.88) 0%, rgba(43,33,24,0.62) 55%, rgba(226,85,42,0.26) 100%), url("${HERO_IMAGE_URL}")`,
          backgroundSize: "cover",
          backgroundPosition: "center 45%",
          boxShadow: "0 14px 36px rgba(43,33,24,0.14)",
          textAlign: "right",
        }}
      >
        <div style={{ maxWidth: 620, display: "flex", flexDirection: "column", gap: 6 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              alignSelf: "flex-start",
              background: "rgba(243,154,61,0.22)",
              border: "1px solid rgba(243,154,61,0.55)",
              color: "#ffe3b8",
              padding: "4px 12px",
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 800,
            }}
          >
            🍔 הפודטראק הקהילתי של בני דקלים
          </span>
          <div
            style={{
              fontSize: isMobile ? 22 : 30,
              fontWeight: 900,
              lineHeight: 1.2,
              color: "white",
              textShadow: "0 3px 16px rgba(0,0,0,0.35)",
            }}
          >
            הנחשוניה — אוכלים טוב, עושים טוב!
          </div>
          <div style={{ color: "#f3e3cf", fontSize: isMobile ? 13.5 : 15, fontWeight: 500 }}>
            נתראה בקרוב בפודטראק.
          </div>
        </div>
      </div>

      {/* Prominent centered notice card */}
      <div style={{ display: "flex", justifyContent: "center", padding: isMobile ? "6px 0 10px" : "14px 8px 18px" }}>
        <article
          aria-label="הודעת אתר פעילה"
          style={{
            width: "100%",
            maxWidth: 680,
            background: "white",
            borderRadius: 24,
            border: "1.5px solid #f9d7a7",
            boxShadow: "0 24px 56px rgba(43,33,24,0.12)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: 7,
              background: "linear-gradient(90deg, #e2552a 0%, #f39a3d 55%, #e2552a 100%)",
            }}
          />
          <div
            style={{
              padding: isMobile ? "24px 18px 22px" : "32px 30px 28px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                background: "linear-gradient(145deg, #fff5e5 0%, #fde6d8 100%)",
                border: "1.5px solid #f9d7a7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 32,
                boxShadow: "0 10px 24px rgba(226,85,42,0.14)",
              }}
            >
              📢
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: isMobile ? 22 : 27,
                fontWeight: 900,
                color: "#2b2118",
              }}
            >
              ⚠️ עדכון חשוב
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: isMobile ? 16.5 : 19,
                lineHeight: 1.7,
                fontWeight: 600,
                color: "#3a2c20",
                maxWidth: 540,
                whiteSpace: "pre-line",
              }}
            >
              {notice.message}
            </p>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#fff4e3",
                border: "1px solid #f9d7a7",
                color: "#2b2118",
                padding: "9px 18px",
                borderRadius: 999,
                fontSize: isMobile ? 13.5 : 14.5,
                fontWeight: 800,
              }}
            >
              <span aria-hidden="true">🕐</span>
              <span>ההודעה בתוקף עד: {expiryText}</span>
            </div>

            {onOpenContacts && (
              <div
                style={{
                  width: "100%",
                  marginTop: 8,
                  paddingTop: 16,
                  borderTop: "1px dashed #ecdfd0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  textAlign: "right",
                }}
              >
                <div style={{ fontSize: 13.5, color: "#7c6552", fontWeight: 600 }}>
                  <strong style={{ color: "#2b2118", display: "block", fontSize: 14 }}>
                    מחכים לכם בפתיחה הבאה!
                  </strong>
                  לשאלות או בירורים על שעות פתיחה ומשלוחים אפשר לפנות לצוות.
                </div>
                <button
                  type="button"
                  onClick={onOpenContacts}
                  style={{
                    border: "1.5px solid #ecdfd0",
                    background: "#fbf6ef",
                    color: "#2b2118",
                    padding: "9px 16px",
                    borderRadius: 12,
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  📞 צור קשר
                </button>
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Footer links */}
      <footer
        style={{
          borderTop: "1px solid #ecdfd0",
          padding: "14px 10px 6px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          fontSize: 13.5,
          color: "#7c6552",
        }}
      >
        <span style={{ fontWeight: 700, color: "#544030" }}>
          הנחשוניה | בני דקלים — אוכלים טוב, עושים טוב!
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          {onOpenContacts && (
            <button type="button" onClick={onOpenContacts} style={footerLinkBtnStyle}>
              📞 צור קשר
            </button>
          )}
          {onOpenCerts && (
            <button type="button" onClick={onOpenCerts} style={footerLinkBtnStyle}>
              📜 תעודות כשרות
            </button>
          )}
          {onOpenPrivacy && (
            <button type="button" onClick={onOpenPrivacy} style={footerLinkBtnStyle}>
              🔒 מדיניות פרטיות
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

const footerLinkBtnStyle = {
  background: "none",
  border: "none",
  padding: 0,
  color: "#544030",
  fontWeight: 700,
  fontSize: 13.5,
  cursor: "pointer",
  fontFamily: "inherit",
};
