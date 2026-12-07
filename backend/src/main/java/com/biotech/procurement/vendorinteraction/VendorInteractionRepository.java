package com.biotech.procurement.vendorinteraction;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class VendorInteractionRepository {
    private final JdbcClient jdbc;

    public VendorInteractionRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // One row per vendor and interaction type, with how many times it happened.
    public record InteractionRow(long vendorId, String interactionType, long total) {}

    // Orders come from procurement_orders, so every order already counts as an interaction.
    // Contacts come from vendor_contacts.
    public List<InteractionRow> findByCustomerId(long customerId) {
        return jdbc.sql("""
                SELECT vendor_id, CAST('ORDERED' AS VARCHAR(16)) AS interaction_type, COUNT(*) AS total
                FROM procurement_orders
                WHERE customer_id = :customerId
                GROUP BY vendor_id
                UNION ALL
                SELECT vendor_id, CAST('CONTACTED' AS VARCHAR(16)) AS interaction_type, COUNT(*) AS total
                FROM vendor_contacts
                WHERE customer_id = :customerId
                GROUP BY vendor_id
                """)
            .param("customerId", customerId)
            .query(InteractionRow.class)
            .list();
    }

    public void recordContact(long customerId, long vendorId) {
        jdbc.sql("""
                INSERT INTO vendor_contacts (customer_id, vendor_id)
                VALUES (:customerId, :vendorId)
                """)
            .param("customerId", customerId)
            .param("vendorId", vendorId)
            .update();
    }
}