CREATE TABLE loan_history (
    id BIGSERIAL PRIMARY KEY,
    loan_id BIGINT NOT NULL REFERENCES loans (id) ON DELETE CASCADE,
    customer_id BIGINT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    admin_id BIGINT REFERENCES admin (id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL,
    field_name VARCHAR(100),
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    summary TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loan_history_customer_unread
    ON loan_history (customer_id, is_read, created_at DESC);