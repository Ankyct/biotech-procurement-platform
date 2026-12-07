package com.biotech.procurement.orderprocessing;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;
import com.biotech.procurement.productservices.Product;
import com.biotech.procurement.productservices.ProductService;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.HashSet;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CheckoutService {

    private final JdbcClient jdbc;
    private final CartService cartService;
    private final CartRepository cartRepository;
    private final ProductService productService;

    public CheckoutService(
            JdbcClient jdbc,
            CartService cartService,
            CartRepository cartRepository,
            ProductService productService) {
        this.jdbc = jdbc;
        this.cartService = cartService;
        this.cartRepository = cartRepository;
        this.productService = productService;
    }

    public record CheckoutResponse(List<Long> orderIds) {}

    @Transactional
    public CheckoutResponse checkout(
            AppUser user,
            List<Long> selectedProductIds) {

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in first"
            );
        }

        if (user.role() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can place orders"
            );
        }

        if (selectedProductIds == null
            || selectedProductIds.isEmpty()
            || selectedProductIds.stream().anyMatch(id -> id == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select products to checkout"
            );
        }

        Set<Long> uniqueIds = new HashSet<>(selectedProductIds);

        if (uniqueIds.size() != selectedProductIds.size()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duplicate products are not allowed"
            );
        }

        var cart = cartService.getCart(user);

        // Group selected products by vendor.
        Map<Long, List<CartService.CartItemResponse>> byVendor =
                new LinkedHashMap<>();

        for (Long productId : selectedProductIds) {

            var cartItem = cart.items().stream()
                    .filter(item -> item.productId() == productId)
                    .findFirst()
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.BAD_REQUEST,
                                    "Selected product is not in cart"
                            )
                    );

            Product product = productService.findById(productId)
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Product not found"
                            )
                    );

            long vendorId;

            try {
                vendorId = Long.parseLong(product.vendorId());
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Product has an invalid vendor ID"
                );
            }

            byVendor.computeIfAbsent(
                    vendorId,
                    ignored -> new ArrayList<>()
            ).add(cartItem);
        }

        List<Long> orderIds = new ArrayList<>();

        // Create one order per vendor.
        for (var entry : byVendor.entrySet()) {

            long vendorId = entry.getKey();
            var orderItems = entry.getValue();

            Long orderId = jdbc.sql(
                    "SELECT NEXT VALUE FOR order_id_seq"
            ).query(Long.class).single();

            String itemName = orderItems.size() == 1
                    ? orderItems.get(0).name()
                    : "Multiple items";

            jdbc.sql("""
                    INSERT INTO procurement_orders
                    (id, customer_id, vendor_id, item_name, status)
                    VALUES (:id, :customerId, :vendorId,
                            :itemName, 'CONFIRMED')
                    """)
                    .param("id", orderId)
                    .param("customerId", user.id())
                    .param("vendorId", vendorId)
                    .param("itemName", itemName)
                    .update();

            for (var item : orderItems) {

                jdbc.sql("""
                        INSERT INTO procurement_order_items
                        (order_id, product_id, product_name,
                         quantity, unit_price, subtotal)
                        VALUES
                        (:orderId, :productId, :productName,
                         :quantity, :unitPrice, :subtotal)
                        """)
                        .param("orderId", orderId)
                        .param("productId", item.productId())
                        .param("productName", item.name())
                        .param("quantity", item.quantity())
                        .param("unitPrice", item.price())
                        .param("subtotal", item.subtotal())
                        .update();
            }

            orderIds.add(orderId);
        }

        // Remove only the purchased items.
        for (Long productId : selectedProductIds) {
            cartRepository.removeItem(user.id(), productId);
        }

        return new CheckoutResponse(orderIds);
    }
}