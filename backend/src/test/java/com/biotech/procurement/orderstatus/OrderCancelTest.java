package com.biotech.procurement.orderstatus;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:cancel-test",
    "spring.sql.init.mode=always"
})
@Transactional
class OrderCancelTest {

    @Autowired
    private OrderStatusRepository orders;

    @Autowired
    private JdbcClient jdbc;

    private void insertOrder(long id, long customerId, String status) {
        jdbc.sql("""
                INSERT INTO procurement_orders (id, customer_id, vendor_id, item_name, status)
                VALUES (:id, :customerId, 2, 'PCR Kit', :status)
                """)
            .param("id", id)
            .param("customerId", customerId)
            .param("status", status)
            .update();
    }

    private String statusOf(long id) {
        return jdbc.sql("SELECT status FROM procurement_orders WHERE id = :id")
            .param("id", id).query(String.class).single();
    }

    @Test
    void cancelsAnUnshippedOrder() {
        insertOrder(9001, 1, "CONFIRMED");
        insertOrder(9002, 1, "PREPARING");

        assertTrue(orders.cancel(9001, 1));
        assertTrue(orders.cancel(9002, 1));
        assertEquals("CANCELED", statusOf(9001));
        assertEquals("CANCELED", statusOf(9002));
    }

    @Test
    void refusesToCancelShippedOrDeliveredOrders() {
        insertOrder(9003, 1, "SHIPPED");
        insertOrder(9004, 1, "OUT_FOR_DELIVERY");
        insertOrder(9005, 1, "DELIVERED");

        assertFalse(orders.cancel(9003, 1));
        assertFalse(orders.cancel(9004, 1));
        assertFalse(orders.cancel(9005, 1));
        assertEquals("SHIPPED", statusOf(9003));
        assertEquals("DELIVERED", statusOf(9005));
    }

    @Test
    void cannotCancelAnotherCustomersOrder() {
        insertOrder(9006, 1, "CONFIRMED");

        assertFalse(orders.cancel(9006, 99));
        assertEquals("CONFIRMED", statusOf(9006));
    }

    @Test
    void vendorCannotChangeACanceledOrder() {
        insertOrder(9007, 1, "CONFIRMED");
        orders.cancel(9007, 1);

        assertFalse(orders.update(9007, 2, OrderStatus.SHIPPED));
        assertEquals("CANCELED", statusOf(9007));
    }
}