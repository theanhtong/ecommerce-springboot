CREATE TABLE users (
    id             BIGSERIAL PRIMARY KEY,
    email          VARCHAR(255) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    full_name      VARCHAR(100) NOT NULL,
    phone          VARCHAR(20),
    role           VARCHAR(20)  NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER','ADMIN')),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
    id                  UUID         PRIMARY KEY,
    user_id             BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash  VARCHAR(255) NOT NULL UNIQUE,
    user_agent          VARCHAR(500),
    ip_address          VARCHAR(45),
    expires_at          TIMESTAMPTZ  NOT NULL,
    revoked_at          TIMESTAMPTZ,
    last_used_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_user ON sessions (user_id, expires_at);

CREATE TABLE addresses (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_name   VARCHAR(100) NOT NULL,
    recipient_phone  VARCHAR(20)  NOT NULL,
    province         VARCHAR(100) NOT NULL,
    ward             VARCHAR(100) NOT NULL,
    street_address   VARCHAR(255) NOT NULL,
    is_default       BOOLEAN      NOT NULL DEFAULT FALSE,
    deleted_at       TIMESTAMPTZ,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_addresses_user ON addresses (user_id) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_addresses_default ON addresses (user_id) WHERE is_default AND deleted_at IS NULL;

CREATE TABLE categories (
    id    BIGSERIAL PRIMARY KEY,
    name  VARCHAR(100) NOT NULL,
    slug  VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE items (
    id           BIGSERIAL PRIMARY KEY,
    category_id  BIGINT       NOT NULL REFERENCES categories(id),
    name         VARCHAR(200) NOT NULL,
    slug         VARCHAR(220) NOT NULL UNIQUE,
    description  TEXT,
    gender       VARCHAR(10)  NOT NULL DEFAULT 'UNISEX' CHECK (gender IN ('MEN','WOMEN','UNISEX')),
    status       VARCHAR(20)  NOT NULL DEFAULT 'INACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_items_filter ON items (status, category_id, gender);

CREATE TABLE item_models (
    id          BIGSERIAL PRIMARY KEY,
    item_id     BIGINT       NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    sku         VARCHAR(50)  NOT NULL UNIQUE,
    color       VARCHAR(50)  NOT NULL,
    size        VARCHAR(10)  NOT NULL,
    price       BIGINT       NOT NULL CHECK (price >= 0),
    sort_order  INT          NOT NULL DEFAULT 0,
    status      VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (item_id, color, size)
);
CREATE INDEX idx_item_models_item ON item_models (item_id, sort_order);
CREATE INDEX idx_item_models_attr ON item_models (status, color, size, price);

CREATE TABLE inventories (
    model_id    BIGINT      PRIMARY KEY REFERENCES item_models(id) ON DELETE CASCADE,
    quantity    INT         NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE item_images (
    id          BIGSERIAL PRIMARY KEY,
    model_id    BIGINT       NOT NULL REFERENCES item_models(id) ON DELETE CASCADE,
    url         VARCHAR(500) NOT NULL,
    sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE cart_items (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id)       ON DELETE CASCADE,
    model_id    BIGINT NOT NULL REFERENCES item_models(id) ON DELETE CASCADE,
    quantity    INT    NOT NULL CHECK (quantity > 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, model_id)
);

CREATE TABLE orders (
    id                  BIGSERIAL PRIMARY KEY,
    code                VARCHAR(20)  NOT NULL UNIQUE,
    user_id             BIGINT       NOT NULL REFERENCES users(id),
    address_id          BIGINT       NOT NULL REFERENCES addresses(id),
    status              VARCHAR(20)  NOT NULL
                        CHECK (status IN ('PENDING','CONFIRMED','SHIPPING','DELIVERED','CANCELLED','RETURNED')),
    payment_method      VARCHAR(20)  NOT NULL CHECK (payment_method IN ('COD','BANK_QR')),
    payment_status      VARCHAR(20)  NOT NULL DEFAULT 'UNPAID'
                        CHECK (payment_status IN ('UNPAID','PAID','FAILED','REFUNDED')),
    subtotal            BIGINT       NOT NULL,
    shipping_fee        BIGINT       NOT NULL DEFAULT 30000,
    total               BIGINT       NOT NULL,
    note                VARCHAR(500),
    payment_expires_at  TIMESTAMPTZ,
    paid_at             TIMESTAMPTZ,
    cancel_reason       VARCHAR(255),
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_user   ON orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders (status, created_at DESC);

CREATE TABLE order_items (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT       NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    model_id    BIGINT       NOT NULL REFERENCES item_models(id),
    item_name   VARCHAR(200) NOT NULL,
    sku         VARCHAR(50)  NOT NULL,
    color       VARCHAR(50)  NOT NULL,
    size        VARCHAR(10)  NOT NULL,
    image_url   VARCHAR(500),
    unit_price  BIGINT       NOT NULL,
    quantity    INT          NOT NULL CHECK (quantity > 0),
    line_total  BIGINT       NOT NULL
);

CREATE TABLE payments (
    id                BIGSERIAL PRIMARY KEY,
    order_id          BIGINT       REFERENCES orders(id),
    provider          VARCHAR(20)  NOT NULL,
    provider_txn_id   VARCHAR(100) NOT NULL UNIQUE,
    amount            BIGINT       NOT NULL,
    transfer_content  VARCHAR(255),
    raw_payload       JSONB,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE order_status_history (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT      NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    from_status  VARCHAR(20),
    to_status    VARCHAR(20) NOT NULL,
    changed_by   BIGINT      REFERENCES users(id),
    note         VARCHAR(255),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE stock_movements (
    id          BIGSERIAL PRIMARY KEY,
    model_id    BIGINT      NOT NULL REFERENCES item_models(id),
    order_id    BIGINT      REFERENCES orders(id),
    change      INT         NOT NULL,
    reason      VARCHAR(30) NOT NULL
                CHECK (reason IN ('ORDER_PLACED','ORDER_CANCELLED','ORDER_RETURNED','ADMIN_ADJUST')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
