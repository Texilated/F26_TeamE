CREATE TABLE loan_history (
    id BIGSERIAL PRIMARY KEY,
    loan_id BIGINT NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
    customer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    admin_id BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL, -- e.g., 'LOAN_CREATED', 'RATE_UPDATED', 'BALANCE_UPDATED', 'TERMS_EDITED'
    field_name VARCHAR(100),          -- e.g., 'annual_interest_rate', 'remaining_balance'
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    summary TEXT NOT NULL,            -- Human-readable message for the bell dropdown & history list
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loan_history_customer_unread 
    ON loan_history (customer_id, is_read, created_at DESC);