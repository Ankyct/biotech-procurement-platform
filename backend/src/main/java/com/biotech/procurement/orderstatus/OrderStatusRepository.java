package com.biotech.procurement.orderstatus;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.util.ArrayList;

@Repository
public class OrderStatusRepository {
    private final JdbcClient jdbc;

    public OrderStatusRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record OrderItemDetails(String productName, int quantity, BigDecimal subtotal) {}

    public record OrderDetails(long id, String itemName, OrderStatus status, List<OrderItemDetails> items, BigDecimal total) {}

    public List<OrderDetails> list(AppUser user) {
        return orderQuery(user, " ORDER BY id DESC").query((rs, rowNum) -> loadOrder(
            rs.getLong("id"),
            rs.getString("item_name"),
            OrderStatus.valueOf(rs.getString("status"))
        ))
        .list();
    }

    public Optional<OrderDetails> find(long id, AppUser user) {
        return orderQuery(user, " AND id = :orderId")
            .param("orderId", id).query((rs, rowNum) -> loadOrder(
            rs.getLong("id"),
            rs.getString("item_name"),
            OrderStatus.valueOf(rs.getString("status"))
        ))
        .optional();
    }

    private OrderDetails loadOrder(
        long orderId,
        String itemName,
        OrderStatus status) {

        List<OrderItemDetails> items = jdbc.sql("""
                SELECT product_name, quantity, subtotal
                FROM procurement_order_items
                WHERE order_id = :orderId
                ORDER BY id
                """)
            .param("orderId", orderId)
            .query(OrderItemDetails.class)
            .list();

        BigDecimal total = items.stream()
            .map(OrderItemDetails::subtotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new OrderDetails(
            orderId,
            itemName,
            status,
            items,
            total
        );
    }

    public boolean update(long id, long vendorId, OrderStatus status) {
        return jdbc.sql("""
                UPDATE procurement_orders SET status = :status
                WHERE id = :orderId AND vendor_id = :vendorId AND status <> 'CANCELED'
                """)
            .param("status", status.name())
            .param("orderId", id)
            .param("vendorId", vendorId)
            .update() == 1;
    }
    public boolean cancel(long id, long customer_id){
        return jdbc.sql("""
            UPDATE procurement_orders SET status = 'CANCELED'
            WHERE id = :orderId AND customer_id = :customerId
            AND status IN ('CONFIRMED', 'PREPARING')
            """)
        .param("orderId", id)
        .param("customerId", customer_id)
        .update() == 1;
    }
    private JdbcClient.StatementSpec orderQuery(AppUser user, String suffix) {
        String ownerColumn = user.role() == Role.VENDOR ? "vendor_id" : "customer_id";
        return jdbc.sql("SELECT id, item_name, status FROM procurement_orders WHERE "
                + ownerColumn + " = :userId" + suffix)
            .param("userId", user.id());
    }
}
