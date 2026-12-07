
const params = new URLSearchParams(window.location.search);
const order_id = params.get("order_id");

let paymentCheckInterval = null;


// ========================================
// HÀM HIỂN THỊ THÔNG BÁO
// ========================================

function show(message) {

    const notice = document.querySelector(".notice");

    if (!notice) {
        return;
    }

    notice.textContent = `${message}`;
    notice.style.display = "block";

    clearTimeout(window.noticeTimer);

    window.noticeTimer = setTimeout(function () {
        notice.style.display = "none";
    }, 3000);
}


// ========================================
// ĐỊNH DẠNG TIỀN
// ========================================

function formatMoney(amount) {

    return Number(amount || 0).toLocaleString("vi-VN") + "đ";

}


// ========================================
// HIỂN THỊ TRẠNG THÁI THANH TOÁN
// ========================================

function updatePaymentStatus(order) {

    const paymentBox = document.querySelector(".sepay-payment");

    const statusText = document.querySelector(".payment-status-text");

    if (!paymentBox || !statusText) {
        return;
    }

    if (
        order.payment_method !==
        "Chuyển khoản - Thanh toán trước khi nhận hàng"
    ) {
        paymentBox.style.display = "none";
        clearInterval(paymentCheckInterval);
        return;
    }

    paymentBox.style.display = "block";

    // ĐÃ THANH TOÁN
    if (order.payment_status === "Đã thanh toán") {

        statusText.textContent = "Thanh toán thành công!";

        statusText.style.color = "#16a34a";

        document.querySelector(".sepay-status i").className =
            "fas fa-circle-check";

        document.querySelector(".sepay-status i").style.color =
            "#16a34a";

        document.querySelector(".sepay-qr").style.display = "none";

        clearInterval(paymentCheckInterval);

        return;
    }

    // ĐƠN HÀNG ĐÃ HỦY
    if (order.status === "Đã hủy") {

        statusText.textContent = "Đơn hàng đã bị hủy";

        statusText.style.color = "#dc2626";

        document.querySelector(".sepay-status i").className =
            "fas fa-circle-xmark";

        document.querySelector(".sepay-qr").style.display = "none";

        clearInterval(paymentCheckInterval);

        return;
    }

    // CHƯA THANH TOÁN
    statusText.textContent = "Đang chờ thanh toán";

    statusText.style.color = "#d97706";

    document.querySelector(".sepay-status i").className =
        "fas fa-clock";

    document.querySelector(".sepay-qr").style.display = "block";

    document.querySelector("#sepayAmount").textContent =
        formatMoney(order.total);

    document.querySelector("#sepayCode").textContent =
        order.payment_code || "";

    // TẠO QR THANH TOÁN THEO MÃ ĐƠN HÀNG
    const amount = Number(order.total);

    const paymentCode = order.payment_code;

    if (!paymentCode || !Number.isFinite(amount) || amount <= 0) {

        document.querySelector("#sepayQR").style.display = "none";

        show("Không thể tạo mã QR thanh toán.");

        return;
    }

    const qrUrl =
        `https://img.vietqr.io/image/MB-0383577505-compact2.png` +
        `?amount=${amount}` +
        `&addInfo=${encodeURIComponent(paymentCode)}` +
        `&accountName=${encodeURIComponent("NGUYEN NGOC PHUONG VY")}`;

    document.querySelector("#sepayQR").src = qrUrl;

    document.querySelector("#sepayQR").style.display = "block";

}


// ========================================
// HIỂN THỊ THÔNG TIN ĐƠN HÀNG
// ========================================

function displayOrder(order) {

    document.querySelector(".order-id").textContent =
        `Mã Đơn: ${order.order_id}`;

    document.querySelector(".receiver").textContent =
        `${order.ho} ${order.ten}`;

    document.querySelector(".email").textContent =
        `${order.email}`;

    document.querySelector(".phone").textContent =
        `${order.phone}`;

    document.querySelector(".address").textContent =
        `${order.address}, ${order.district}, ${order.city}`;

    document.querySelector(".payment-method").textContent =
        `${order.payment_method}`;

    document.querySelector(".shipping-method-info").textContent =
        `${order.shipping_method}`;

    document.querySelector(".order-time").textContent =
        order.created_at
            ? order.created_at.replace("T", " ").slice(0, 16)
            : "";

    // ========================================
    // VOUCHER
    // ========================================

    const voucherRow =
        document.querySelector(".voucher-row");

    const voucherCode =
        document.querySelector(".voucher-code");

    if (order.voucher_code && order.voucher_code.trim() !== "") {

        voucherCode.textContent = order.voucher_code;

    } else {

        voucherRow.style.display = "none";

    }

    // ========================================
    // GIẢM GIÁ
    // ========================================

    const discountRow =
        document.querySelector(".discount-row");

    const voucherDiscount =
        document.querySelector(".voucher-discount");

    const discount = Number(order.discount) || 0;

    if (discount > 0) {

        voucherDiscount.textContent =
            `-${formatMoney(discount)}`;

    } else {

        discountRow.style.display = "none";

    }

    // ========================================
    // TỔNG TIỀN
    // ========================================

    document.querySelector(".total-money").textContent =
        formatMoney(order.total);

    // ========================================
    // THANH TOÁN SEPAY
    // ========================================

    updatePaymentStatus(order);

}


// ========================================
// TẢI THÔNG TIN ĐƠN HÀNG
// ========================================

function loadOrder() {

    fetch(`/orders/${order_id}`)
        .then(res => {

            if (!res.ok) {
                throw new Error("Không thể tải đơn hàng");
            }

            return res.json();

        })
        .then(data => {

            if (!data || data.length === 0) {

                show("Không tìm thấy đơn hàng.");

                clearInterval(paymentCheckInterval);

                return;

            }

            displayOrder(data[0]);

        })
        .catch(error => {

            show("Không thể tải thông tin đơn hàng.");

        });

}


// ========================================
// KIỂM TRA MÃ ĐƠN HÀNG
// ========================================

if (!order_id) {

    show("Không tìm thấy mã đơn hàng.");

} else {

    // TẢI ĐƠN HÀNG LẦN ĐẦU
    loadOrder();

    // TỰ ĐỘNG KIỂM TRA THANH TOÁN MỖI 5 GIÂY
    paymentCheckInterval = setInterval(function () {

        loadOrder();

    }, 5000);

}


// ========================================
// LẤY SẢN PHẨM TRONG ĐƠN HÀNG
// ========================================

if (order_id) {

    fetch(`/order-products/${order_id}`)
        .then(res => res.json())
        .then(products => {

            const productItem =
                document.querySelector(".product-item");

            if (!productItem) {
                return;
            }

            productItem.innerHTML = "";

            if (!products || products.length === 0) {

                productItem.innerHTML = `
                    <p>Không có sản phẩm trong đơn hàng.</p>
                `;

                show("Không có sản phẩm trong đơn hàng.");

                return;

            }

            products.forEach(product => {

                const price =
                    Number(product.price) || 0;

                const quantity =
                    Number(product.quantity) || 0;

                const productTotal =
                    price * quantity;

                // GIÁ CŨ
                let priceOld = "";

                if (
                    product.price_old &&
                    Number(product.price_old) > 0
                ) {

                    priceOld = `
                        <div class="product-old-price">

                            <span class="gia-cu-label">
                                Giá cũ:
                            </span>

                            <span class="gia-cu-number">
                                ${Number(product.price_old)
                            .toLocaleString("vi-VN")}đ
                            </span>

                        </div>
                    `;

                }

                productItem.innerHTML += `
                    <div class="product-row">

                        <div class="product-info">

                            <img
                                src="${product.image}"
                                alt="${product.product_name}"
                            >

                            <div class="product-detail">

                                <div class="product-name">
                                    ${product.product_name}
                                </div>

                                <div class="product-qty">
                                    Size: ${product.size}
                                </div>

                                <div class="product-qty">
                                    Số lượng: ${quantity}
                                </div>

                                ${priceOld}

                            </div>

                        </div>

                        <div class="product-price">
                            ${productTotal.toLocaleString("vi-VN")}đ
                        </div>

                    </div>
                `;

            });

        })
        .catch(error => {

            show("Không thể tải sản phẩm trong đơn hàng.");

        });

}
