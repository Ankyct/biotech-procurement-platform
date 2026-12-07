package com.biotech.procurement.orderstatus;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class OrderStatusRepository {
    private final JdbcClient jdbc;

    public OrderStatusRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record OrderDetails(long id, String itemName, OrderStatus status) {}

    public List<OrderDetails> list(AppUser user) {
        return orderQuery(user, " ORDER BY id").query(OrderDetails.class).list();
    }

    public Optional<OrderDetails> find(long id, AppUser user) {
        return orderQuery(user, " AND id = :orderId")
            .param("orderId", id).query(OrderDetails.class).optional();
    }

    public boolean update(long id, long vendorId, OrderStatus status) {
        return jdbc.sql("""
                UPDATE procurement_orders SET status = :status
                WHERE id = :orderId AND vendor_id = :vendorId
                """)
            .param("status", status.name())
            .param("orderId", id)
            .param("vendorId", vendorId)
            .update() == 1;
    }

    private JdbcClient.StatementSpec orderQuery(AppUser user, String suffix) {
        String ownerColumn = user.role() == Role.VENDOR ? "vendor_id" : "customer_id";
        return jdbc.sql("SELECT id, item_name, status FROM procurement_orders WHERE "
                + ownerColumn + " = :userId" + suffix)
            .param("userId", user.id());
    }
}
