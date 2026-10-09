-- GrowthHub VAS platform - initial schema
-- Matches the approved database design (Step 3 of planning phase).

BEGIN;

CREATE TABLE IF NOT EXISTS services (
    id              SERIAL PRIMARY KEY,
    service_name    VARCHAR(100) NOT NULL,
    description     TEXT,
    price           NUMERIC(10,2) NOT NULL,
    billing_cycle   VARCHAR(20) NOT NULL DEFAULT 'daily',
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    phone_number    VARCHAR(20) UNIQUE NOT NULL,
    name            VARCHAR(100),
    age             INT,
    gender          VARCHAR(20),
    location        VARCHAR(100),
    category        VARCHAR(50),
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id              SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id),
    service_id      INT NOT NULL REFERENCES services(id),
    start_date      TIMESTAMPTZ NOT NULL DEFAULT now(),
    renewal_date    TIMESTAMPTZ NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_renewal
    ON subscriptions(renewal_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);

CREATE TABLE IF NOT EXISTS admin_users (
    id              SERIAL PRIMARY KEY,
    username        VARCHAR(50) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    role            VARCHAR(30) NOT NULL DEFAULT 'content_manager',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS content (
    id              SERIAL PRIMARY KEY,
    service_id      INT NOT NULL REFERENCES services(id),
    category        VARCHAR(50),
    message         TEXT NOT NULL CHECK (char_length(message) <= 320),
    created_by      INT REFERENCES admin_users(id),
    is_ai_generated BOOLEAN NOT NULL DEFAULT false,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    scheduled_date  DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_content_category_status
    ON content(category, approval_status);

CREATE TABLE IF NOT EXISTS ai_requests (
    id              SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id),
    question        TEXT,
    response        TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS billing_transactions (
    id                      SERIAL PRIMARY KEY,
    user_id                 INT NOT NULL REFERENCES users(id),
    subscription_id         INT REFERENCES subscriptions(id),
    amount                  NUMERIC(10,2) NOT NULL,
    transaction_reference   VARCHAR(100) UNIQUE NOT NULL,
    status                  VARCHAR(20) NOT NULL DEFAULT 'initiated',
    payment_date            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_billing_user ON billing_transactions(user_id);

CREATE TABLE IF NOT EXISTS sms_logs (
    id              SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id),
    message         TEXT NOT NULL,
    delivery_status VARCHAR(20) NOT NULL DEFAULT 'queued',
    sent_date       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the first VAS product so the platform is usable immediately.
INSERT INTO services (service_name, description, price, billing_cycle, status)
VALUES ('AI Assistant', 'Daily AI-generated personal development guidance by SMS', 0.50, 'daily', 'active')
ON CONFLICT DO NOTHING;

COMMIT;
