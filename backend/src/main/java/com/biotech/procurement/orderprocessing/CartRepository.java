package com.biotech.procurement.orderprocessing;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class CartRepository {

    private final JdbcClient jdbc;

    public CartRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // Represents a row from the cart_items table.
    public record CartItem(
        long id,
        long customerId,
        long productId,
        int quantity
    ) {}

    // Get all items belonging to a customer.
    public List<CartItem> findByCustomerId(long customerId) {
        return jdbc.sql("""
                SELECT id, customer_id, product_id, quantity
                FROM cart_items
                WHERE customer_id = :customerId
                ORDER BY id
                """)
            .param("customerId", customerId)
            .query(CartItem.class)
            .list();
    }

    // Add a product or increase its quantity.
    public void addItem(
        long customerId,
        long productId,
        int quantity
    ) {
        jdbc.sql("""
                MERGE INTO cart_items
                (customer_id, product_id, quantity)
                KEY (customer_id, product_id)
                VALUES (
                    :customerId,
                    :productId,
                    COALESCE(
                        (SELECT quantity
                         FROM cart_items
                         WHERE customer_id = :customerId
                         AND product_id = :productId),
                        0
                    ) + :quantity
                )
                """)
            .param("customerId", customerId)
            .param("productId", productId)
            .param("quantity", quantity)
            .update();
    }

    // Set the quantity of an existing item.
    public boolean updateQuantity(
        long customerId,
        long productId,
        int quantity
    ) {
        return jdbc.sql("""
                UPDATE cart_items
                SET quantity = :quantity
                WHERE customer_id = :customerId
                AND product_id = :productId
                """)
            .param("customerId", customerId)
            .param("productId", productId)
            .param("quantity", quantity)
            .update() > 0;
    }

    // Remove a product from the customer's cart.
    public boolean removeItem(
        long customerId,
        long productId
    ) {
        return jdbc.sql("""
                DELETE FROM cart_items
                WHERE customer_id = :customerId
                AND product_id = :productId
                """)
            .param("customerId", customerId)
            .param("productId", productId)
            .update() > 0;
    }

    // Clear the customer's entire cart.
    public void clearCart(long customerId) {
        jdbc.sql("""
                DELETE FROM cart_items
                WHERE customer_id = :customerId
                """)
            .param("customerId", customerId)
            .update();
    }
}