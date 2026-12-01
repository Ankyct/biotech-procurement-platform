CREATE TABLE IF NOT EXISTS procurement_orders (
    id BIGINT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    vendor_id BIGINT NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL CHECK (
        status IN ('CONFIRMED', 'PREPARING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED')
    )
);

INSERT INTO procurement_orders (id, customer_id, vendor_id, item_name, status)
SELECT 1001, 1, 2, 'PCR Kit', 'CONFIRMED'
WHERE NOT EXISTS (SELECT 1 FROM procurement_orders WHERE id = 1001);
