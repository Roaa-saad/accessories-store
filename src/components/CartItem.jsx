
import React from "react";

const apiUrl = "https://accessories-backend-production.up.railway.app";

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23f4ebe6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='12' fill='%23999'%3ENo Image%3C/text%3E%3C/svg%3E";

const CartItem = ({ item }) => {
  if (!item) return null;

  let image = PLACEHOLDER_IMAGE;

  if (Array.isArray(item.images) && item.images.length > 0) {
    const firstImage = item.images[0];

    if (firstImage && typeof firstImage === "object" && firstImage.image_url) {
      image = firstImage.image_url;
    } else if (typeof firstImage === "string") {
      image = firstImage.startsWith("http")
        ? firstImage
        : `${apiUrl}/uploads/${firstImage}`;
    }
  }

  const originalPrice = Number(
    item.original_price ?? item.price ?? 0
  );

  const finalPrice = Number(
    item.final_price ?? originalPrice
  );

  const isFree = item.is_free === true;

  const hasDiscount = !isFree && finalPrice < originalPrice;

  const offerLabel =
    item.offer_label || "FREE PIECE";

  return (
    <div
      className="cart-item"
      style={{
        display: "flex",
        gap: "14px",
        alignItems: "center",
        background: "#fff",
        padding: "12px",
        borderRadius: "14px",
        boxShadow: "0 6px 20px rgba(0,0,0,0.04)",
      }}
    >
      <img
        src={image}
        alt={item.name || "Product"}
        loading="lazy"
        decoding="async"
        onError={(e) => {
          e.currentTarget.src = PLACEHOLDER_IMAGE;
        }}
        style={{
          width: "80px",
          height: "80px",
          objectFit: "cover",
          borderRadius: "12px",
          flexShrink: 0,
          background: "#f4ebe6",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          flex: 1,
        }}
      >
        <h4
          style={{
            margin: 0,
            fontSize: "15px",
            fontWeight: 500,
          }}
        >
          {item.name}
        </h4>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          {isFree ? (
            <>
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "#2e7d32",
                }}
              >
                FREE
              </span>

              <span
                style={{
                  fontSize: "13px",
                  color: "#999",
                  textDecoration: "line-through",
                }}
              >
                {originalPrice.toFixed(2)} EGP
              </span>
            </>
          ) : (
            <>
              <span
                style={{
                  fontSize: "14px",
                  color: "#555",
                  fontWeight: 600,
                }}
              >
                {finalPrice.toFixed(2)} EGP
              </span>

              {hasDiscount && (
                <span
                  style={{
                    fontSize: "13px",
                    color: "#999",
                    textDecoration: "line-through",
                  }}
                >
                  {originalPrice.toFixed(2)} EGP
                </span>
              )}
            </>
          )}
        </div>

        {isFree && (
          <span
            style={{
              fontSize: "12px",
              color: "#2e7d32",
              fontWeight: 600,
            }}
          >
            🎁 {offerLabel}
          </span>
        )}

        {hasDiscount && (
          <span
            style={{
              fontSize: "12px",
              color: "#b08b55",
              fontWeight: 600,
            }}
          >
            50% OFF - Special Offer
          </span>
        )}

        <span style={{ fontSize: "13px", color: "#888" }}>
          Qty: {item.quantity || 1}
        </span>
      </div>
    </div>
  );
};

export default CartItem;
