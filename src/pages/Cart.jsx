import React, { useEffect, useMemo, useRef, useState } from "react";
import { getCart, checkout, removeFromCart, validateCoupon } from "../api/api";
import CartItem from "../components/CartItem";
import Navbar from "../components/Navbar";
import { useCart } from "../context/CartContext";

const BUY_X_GET_Y = {
  enabled: true,
  offers: [
    {
      id: "half-off",
      type: "half",
      name: "50% OFF",
    },
    {
      id: "buy3-get1",
      type: "free",
      name: "FREE",
    },
    {
      id: "buy5-get2",
      type: "progressive-free",
      name: "FREE",
    },
  ],
};

// Number of free pieces for the progressive offer:
// 5-6 paid pieces = 2 free, 7-8 = 3 free, 9-10 = 4 free, etc.
const getProgressiveFreeQuantity = (paidQuantity) =>
  paidQuantity >= 5 ? Math.floor((paidQuantity - 1) / 2) : 0;

const Cart = () => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const { updateCartCount } = useCart();

  const [form, setForm] = useState({
    name: "",
    email: "",
    address: "",
    phone: "",
    city: "",
    cityDisplay: "",
    discount_code: "",
    note: "",
    source: "",

  });

  const [errors, setErrors] = useState({});
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const checkoutAttemptRef = useRef({ fingerprint: "", token: "" });
  const [discountMessage, setDiscountMessage] = useState({ text: "", type: "" });
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    setLoading(true);
    const data = await getCart();
    setCart(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  const handleRemove = async (id) => {
    await removeFromCart(id);
    setCart((prev) => prev.filter((item) => item.product_id !== id));
    setAppliedCoupon(null);
    setDiscountMessage({ text: "", type: "" });
    updateCartCount();
  };

  // ✅ VALIDATION
  const validateForm = () => {
    const newErrors = {};

    // Name validation: minimum 2 characters, only letters and spaces
    if (!form.name.trim()) {
      newErrors.name = "Name is required";
    } else if (form.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    } else if (!/^[a-zA-Z\u0600-\u06FF\s]+$/.test(form.name)) {
      newErrors.name = "Name can only contain letters and spaces";
    }

    // Email validation: optional, but if provided must be valid
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Phone validation: exactly 11 digits (can include +, spaces, dashes, parentheses)
    if (!form.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else {
      const phoneDigits = form.phone.replace(/[\s\-+()]/g, '');
      if (!/^\d{11}$/.test(phoneDigits)) {
        newErrors.phone = "Phone number must be exactly 11 digits";
      }
    }

    // Address validation: minimum 10 characters
    if (!form.address.trim()) {
      newErrors.address = "Address is required";
    } else if (form.address.trim().length < 3) {
      newErrors.address = "Address must be at least 3 characters";
    }

    // City validation
    if (!form.city.trim()) {
      newErrors.city = "City is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Shipping charges based on city
const getShippingCharge = () => {
  const city = form.city;

  // Cairo & Giza
  if (
    city === "Cairo" ||
    city === "Giza"
  ) {
    return 75;
  }
    else if (
    city === "6th October" ||
    city === "Sheikh Zayed" ||
    city === "New Cairo" ||
    city === "Shorouk" 
  ) {
    return 80;
  }

  // New Cities
  else if (
    city === "Obour" ||
    city === "Badr" ||
    city === "New Capital"
  ) {
    return 80;
  }

  // Delta + Canal + Alexandria
  else if (
    city === "Beheira" ||
    city === "Kafr El Sheikh" ||
    city === "Gharbia" ||
    city === "Tanta" ||
    city === "Dakahlia" ||
    city === "Mansoura" ||
    city === "Damietta" ||
    city === "Port Said" ||
    city === "Ismailia" ||
    city === "Suez" ||
    city === "Sharqia" ||
    city === "Zagazig" ||
    city === "Qalyubia" ||
    city === "Monufia"
  ) {
    return 90;
  }
else if (city === "Alexandria") {
  return 90;
}
  // Upper Egypt
  else if (
    city === "Fayoum" ||
    city === "Beni Suef" ||
    city === "Minya" ||
    city === "Assiut" ||
    city === "Sohag" ||
    city === "Qena"
  ) {
    return 95;
  }

  // Hurghada
  else if (
    city === "Hurghada"
  ) {
    return 125;
  }

  // Aswan
  else if (
    city === "Aswan"
  ) {
    return 125;
  }

  // Marsa Matrouh
  else if (
    city === "Matrouh" ||
    city === "Marsa Matrouh"
  ) {
    return 130;
  }

  // North Coast + New Valley
  else if (
    city === "North Coast" ||
    city === "New Valley"
  ) {
    return 135;
  }

  // Red Sea + Arish + Sharm
  else if (
    city === "Red Sea" ||
    city === "Sharm El Sheikh" ||
    city === "Arish" ||
    city === "El Arish" ||
    city === "North Sinai" ||
    city === "South Sinai"
  ) {
    return 145;
  }

  return 90;
};
  const handleCheckout = async () => {
    if (isSubmitting || !cart.length) return;
    if (!validateForm()) return;

    const enteredCode = form.discount_code.trim().toUpperCase();
    if (
      enteredCode &&
      (!appliedCoupon || appliedCoupon.code !== enteredCode)
    ) {
      setDiscountMessage({
        text: "Please apply the coupon before confirming the order.",
        type: "invalid",
      });
      return;
    }

const groupedItems = {};

    processedItems.forEach((item) => {
      const key = `${item.product_id}_${item.original_price}_${item.final_price}_${item.is_free}`;

      if (!groupedItems[key]) {
        groupedItems[key] = {
          product_id: item.product_id,
          original_price: item.original_price,
          unit_price_after_discount: item.final_price,
          offer_label: item.offer_label || "",
          quantity: 0,
          is_free: item.is_free || false,
          discount_amount: item.discount_amount || 0,
          total_price_after_discount: 0,
        };
      }

      groupedItems[key].quantity += 1;
      groupedItems[key].total_price_after_discount += item.final_price;
    });

const checkoutFingerprint = JSON.stringify({
  name: form.name.trim(),
  email: form.email.trim().toLowerCase(),
  phone: form.phone.replace(/\D/g, ""),
  address: form.address.trim(),
  city: form.city,
  discount_code: form.discount_code.trim().toUpperCase(),
  note: form.note.trim(),
  source: form.source,
  items: Object.values(groupedItems),
  total_amount: grandTotal,
});

if (checkoutAttemptRef.current.fingerprint !== checkoutFingerprint) {
  checkoutAttemptRef.current = {
    fingerprint: checkoutFingerprint,
    token:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2)}`,
  };
}

setIsSubmitting(true);
try {
  const result = await checkout({
    ...form,
    items: Object.values(groupedItems),
    total_amount: grandTotal,
    shipping: shippingChargeFinal,
    checkout_token: checkoutAttemptRef.current.token
  });

  if (result) {
    setOrderNumber(result.order_id || result.orderId || Math.floor(Math.random() * 1000));
    setOrderSuccess(true);
    setCart([]);
    updateCartCount();
    setForm({
      name: "",
      email: "",
      address: "",
      phone: "",
      city: "",
      cityDisplay: "",
      discount_code: "",
      note: "",
      source: "",

    });
    setErrors({});
    setAppliedCoupon(null);
    setDiscountMessage({ text: "", type: "" });
    checkoutAttemptRef.current = { fingerprint: "", token: "" };
    window.scrollTo(0, 0);
  }
} catch (error) {
  console.error("Checkout failed:", error);
  const errorMessage = error.message || "Failed to create order. Please try again.";
  alert(errorMessage);
} finally {
  setIsSubmitting(false);
}
  };

  const processCartWithFreeItems = () => {
    const items = [];

    // Expand quantities so each physical piece can receive its own price.
    cart.forEach((item) => {
      const price =
        item.discount_price && Number(item.discount_price) > 0
          ? Number(item.discount_price)
          : Number(item.price || 0);

      for (let i = 0; i < Number(item.quantity || 0); i += 1) {
        items.push({
          ...item,
          original_price: price,
          final_price: price,
          discount_amount: 0,
          is_free: false,
        });
      }
    });

    const paidQuantity = items.length;

    if (!BUY_X_GET_Y.enabled || paidQuantity === 0) {
      return { items, offerMessage: "" };
    }

    // Evaluate each offer against the number of pieces in the cart.
    const offerCandidates = [
      {
        id: "half-off",
        discountedQuantity: Math.floor(paidQuantity / 3),
        freeQuantity: 0,
        discountRate: 0.5,
        message:
          Math.floor(paidQuantity / 3) > 0
            ? `BUY ${paidQuantity - Math.floor(paidQuantity / 3)}, GET ${Math.floor(paidQuantity / 3)} AT 50% OFF!`
            : "",
      },
      {
        id: "buy3-get1",
        discountedQuantity: 0,
        freeQuantity: Math.floor(paidQuantity / 3),
        discountRate: 0,
        message:
          Math.floor(paidQuantity / 3) > 0
            ? `BUY ${paidQuantity}, GET ${Math.floor(paidQuantity / 3)} FREE!`
            : "",
      },
      {
        id: "buy5-get2",
        discountedQuantity: 0,
        freeQuantity: getProgressiveFreeQuantity(paidQuantity),
        discountRate: 0,
        message:
          getProgressiveFreeQuantity(paidQuantity) > 0
            ? `BUY ${paidQuantity}, GET ${getProgressiveFreeQuantity(paidQuantity)} FREE!`
            : "",
      },
    ];

    // Apply only the offer that gives the customer the greatest saving.
    const sortedItems = items
      .map((item, index) => ({ ...item, _originalIndex: index }))
      .sort((a, b) => a.original_price - b.original_price);

    let bestCandidate = null;
    let bestDiscount = 0;
    let bestAdjustments = new Map();

    offerCandidates.forEach((candidate) => {
      const adjustments = new Map();
      let totalDiscount = 0;
      const numberOfAffectedPieces =
        candidate.freeQuantity + candidate.discountedQuantity;

      for (let i = 0; i < numberOfAffectedPieces; i += 1) {
        const item = sortedItems[i];
        if (!item) continue;

        if (i < candidate.freeQuantity) {
          totalDiscount += item.original_price;
          adjustments.set(item._originalIndex, {
            final_price: 0,
            discount_amount: item.original_price,
            is_free: true,
          });
        } else {
          const discount = item.original_price * candidate.discountRate;
          totalDiscount += discount;
          adjustments.set(item._originalIndex, {
            final_price: item.original_price - discount,
            discount_amount: discount,
            is_free: false,
          });
        }
      }

      if (totalDiscount > bestDiscount) {
        bestDiscount = totalDiscount;
        bestCandidate = candidate;
        bestAdjustments = adjustments;
      }
    });

    const processedItems = items.map((item, index) => ({
      ...item,
      ...(bestAdjustments.get(index) || {}),
      offer_label: bestCandidate?.message || "",
    }));

    return {
      items: processedItems,
      offerMessage: bestCandidate?.message || "",
      automaticOfferDiscount: bestDiscount,
    };
  };

  // Calculate prices
  const offerResult = useMemo(() => {
    return processCartWithFreeItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  const processedItems = offerResult.items;

  const subtotal = processedItems.reduce((sum, item) => {
    return sum + item.final_price;
  }, 0);

  const automaticOfferDiscount = Number(
    offerResult.automaticOfferDiscount || 0
  );

  const handleApplyCoupon = async () => {
    const code = form.discount_code.trim().toUpperCase();

    if (!code) {
      setAppliedCoupon(null);
      setDiscountMessage({ text: "Enter a coupon code first.", type: "invalid" });
      return;
    }

    setApplyingCoupon(true);
    setDiscountMessage({ text: "", type: "" });

    try {
      const result = await validateCoupon(code, subtotal);
      setAppliedCoupon(result);
      setForm((current) => ({ ...current, discount_code: result.code }));
      setDiscountMessage({
        text: `✓ ${result.message}`,
        type: "valid",
      });
    } catch (error) {
      setAppliedCoupon(null);
      setDiscountMessage({
        text: `✗ ${error.message || "Invalid coupon code"}`,
        type: "invalid",
      });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const discountCodeAmount = Number(appliedCoupon?.discount_amount || 0);
  const subtotalAfterDiscount = Math.max(subtotal - discountCodeAmount, 0);
  const shippingCharge = form.city ? getShippingCharge() : 0;
  const shippingChargeFinal =
  subtotalAfterDiscount >= 900 ? 0 : shippingCharge;

  const grandTotal = subtotalAfterDiscount + shippingChargeFinal;

  return (
    <>
      <Navbar cartCount={cart.length} />

      <div className="page cart-page">
        {/* 🌸 THANK YOU PAGE */}
        {orderSuccess ? (
          <div className="thank-you-box">
            <h1>Thank you for your order </h1>

            <p className="thank-you-text">
              Your order has been placed successfully 🤍
            </p>
            
            {orderNumber && (
              <p style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#c9ab7a',
                marginTop: '16px'
              }}>
                Order Number: #{String(orderNumber).padStart(3, '0')}
              </p>
            )}
          </div>
        ) : (
          <>
            <h1>Your Cart</h1>

            {!loading && offerResult.offerMessage && (
              <div
                className="cart-offer-message"
                style={{
                  margin: "12px 0 18px",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  background: "#fbf6ef",
                  color: "#8b6b3f",
                  textAlign: "center",
                  fontWeight: 600,
                  letterSpacing: "0.2px",
                }}
              >
                🎉 {offerResult.offerMessage}
              </div>
            )}

            {loading && <p>Loading your cart…</p>}

            {!loading && cart.length === 0 && (
              <p className="empty-cart">Your cart is empty 🤍</p>
            )}

            {!loading &&
  processedItems.map((item, index) => (
    <div key={index} className="cart-row">
      <CartItem item={item} isFree={item.is_free} />

      <button
        className="remove-btn"
        onClick={() => handleRemove(item.product_id)}
      >
        Remove
      </button>
    </div>
  ))}

      

            {/* TOTAL */}
            {cart.length > 0 && (
              <div className="cart-total">
                <div style={{ marginBottom: '10px', paddingBottom: '10px', fontSize: '18px' }}>
                  Subtotal: {subtotal.toFixed(2)} EGP
                  {subtotalAfterDiscount >= 950 && (
                      <div
                        style={{
                          marginBottom: "10px",
                          color: "#1e7923",
                          fontWeight: "600",
                          fontSize: "16px"
                        }}
                      >
                        🎉 Free Shipping Applied
                      </div>
                    )}
                </div>

                {automaticOfferDiscount > 0 && (
                  <div
                    style={{
                      marginBottom: "10px",
                      paddingBottom: "10px",
                      color: "#2e7d32",
                      fontSize: "18px",
                    }}
                  >
                    Bundle Offer Discount: -{automaticOfferDiscount.toFixed(2)} EGP
                  </div>
                )}

                {discountCodeAmount > 0 && (
                  <div style={{ marginBottom: '10px', paddingBottom: '10px', color: '#d4633f', fontSize: '18px' }}>
                    Discount ({form.discount_code?.toUpperCase()}): -{discountCodeAmount.toFixed(2)} EGP
                  </div>
                )}
                
                {form.city && shippingChargeFinal === 0 ? (
                  <div style={{ marginBottom: '10px', paddingBottom: '10px', fontSize: '18px', color: '#8b7355' }}>
                    Shipping: Free Shipping
                  </div>
                ) : form.city && shippingChargeFinal > 0 && (
                  <div style={{ marginBottom: '10px', paddingBottom: '10px', fontSize: '18px', color: '#8b7355' }}>
                    Shipping: {shippingChargeFinal} EGP
                  </div>
                )}
                
                <div style={{ 
                  paddingTop: '15px',
                  borderTop: '1px solid #e0d5cc',
                  marginTop: '10px',
                  fontSize: '20px'
                }}>
                  <strong>Total: {grandTotal.toFixed(2)} EGP</strong>
                </div>
              </div>
            )}

            {/* CHECKOUT */}
            {cart.length > 0 && (
              <div className="checkout-box">
                <h2>Checkout</h2>

                <input
                  placeholder="Name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
                {errors.name && (
                  <span className="form-error">{errors.name}</span>
                )}

                <input
                  placeholder="Email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                />
                {errors.email && (
                  <span className="form-error">{errors.email}</span>
                )}

                <input
                  placeholder="Address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                />
                {errors.address && (
                  <span className="form-error">{errors.address}</span>
                )}

                <select
                  value={form.cityDisplay}
                  onChange={(e) => {
                    setForm({ 
                      ...form, 
                      city: e.target.value,
                      cityDisplay: e.target.value
                    });
                  }}
                >
                  <option value="" disabled>Select your city</option>

                      
                      <option value="Cairo">Cairo</option>
                      <option value="Giza">Giza</option>

                      
                      <option value="6th October">6th October</option>
                      <option value="Sheikh Zayed">Sheikh Zayed</option>
                      <option value="New Cairo">New Cairo</option>
                      <option value="Shorouk">Shorouk</option>
                      <option value="Obour">Obour</option>
                      <option value="Badr">Badr</option>
                      <option value="New Capital">New Capital</option>


                      <option value="Alexandria">Alexandria</option>
                      <option value="Beheira">Beheira</option>
                      <option value="Kafr El Sheikh">Kafr El Sheikh</option>
                      <option value="Gharbia">Gharbia</option>
                      <option value="Tanta">Tanta</option>
                      <option value="Dakahlia">Dakahlia</option>
                      <option value="Mansoura">Mansoura</option>
                      <option value="Monufia">Monufia</option>
                      <option value="Qalyubia">Qalyubia</option>
                      <option value="Sharqia">Sharqia</option>
                      <option value="Zagazig">Zagazig</option>
                      <option value="Damietta">Damietta</option>
                      <option value="Port Said">Port Said</option>
                      <option value="Ismailia">Ismailia</option>
                      <option value="Suez">Suez</option>

                     
                      <option value="Fayoum">Fayoum</option>
                      <option value="Beni Suef">Beni Suef</option>
                      <option value="Minya">Minya</option>
                      <option value="Assiut">Assiut</option>
                      <option value="Sohag">Sohag</option>
                      <option value="Qena">Qena</option>
                      <option value="Luxor">Luxor</option>
                      <option value="Aswan">Aswan</option>

                     
                      <option value="Matrouh">Matrouh</option>
                      <option value="Red Sea">Red Sea</option>
                      <option value="New Valley">New Valley</option>
                      <option value="North Sinai">North Sinai</option>
                      <option value="South Sinai">South Sinai</option>
                </select>
                {errors.city && (
                  <span className="form-error">{errors.city}</span>
                )}

                <input
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                />
                <p style={{
                  fontSize: '13px',
                  color: '#8b7355',
                  margin: '4px 0 12px 0',
                  fontStyle: 'italic'
                }}>
                  Please provide a WhatsApp number
                </p>
                {errors.phone && (
                  <span className="form-error">{errors.phone}</span>
                )}

                <select
                  value={form.source}
                  onChange={(e) =>
                    setForm({ ...form, source: e.target.value })
                  }
                >
                  <option value="">How did you hear about us? (Optional)</option>
                  <option value="Instagram">Instagram</option>
                  <option value="TikTok">TikTok</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Ads">Ads</option>
                  <option value="Friend">Friend</option>
                  <option value="Other">Other</option>
                </select>


                <div
                  className="coupon-apply-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    width: "100%",
                    margin: "12px 0",
                  }}
                >
                  <input
                    placeholder="Discount Code (optional)"
                    value={form.discount_code}
                    style={{
                      flex: 1,
                      width: "auto",
                      minWidth: 0,
                      height: "48px",
                      margin: 0,
                      padding: "0 14px",
                      boxSizing: "border-box",
                    }}
                    onChange={(event) => {
                      setForm({
                        ...form,
                        discount_code: event.target.value.toUpperCase(),
                      });
                      setAppliedCoupon(null);
                      setDiscountMessage({ text: "", type: "" });
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flex: "0 0 105px",
                      width: "105px",
                      height: "48px",
                      margin: 0,
                      padding: "0 12px",
                      boxSizing: "border-box",
                      backgroundColor: "#b99a6b",
                      color: "#ffffff",
                      border: "1px solid #b99a6b",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: applyingCoupon ? "not-allowed" : "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {applyingCoupon ? "Applying..." : "Apply"}
                  </button>
                </div>
                {discountMessage.text && (
                  <p style={{
                    fontSize: '15px',
                    fontWeight: '500',
                    margin: '6px 0 12px 0',
                    color: discountMessage.type === 'valid' ? '#2e7d32' : '#d32f2f'
                  }}>
                    {discountMessage.text}
                  </p>
                )}

                <textarea
                  placeholder="Tell us your favorite perfume scent. If it’s a gift, add the recipient’s name and your special message"
                  value={form.note}
                  onChange={(e) =>
                    setForm({ ...form, note: e.target.value })
                  }
                  rows="3"
                />

                <button
                  className="confirm-btn"
                  type="button"
                  onClick={handleCheckout}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Placing Order..." : "Confirm Order"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default Cart;
