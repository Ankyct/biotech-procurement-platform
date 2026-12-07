package com.biotech.procurement.orderprocessing;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;
import com.biotech.procurement.orderstatus.OrderStatusRepository;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:checkout-test",
    "spring.sql.init.mode=always"
})
@Transactional
class CheckoutServiceTest {

    @Autowired
    private CheckoutService checkoutService;

    @Autowired
    private CartService cartService;

    @Autowired
    private OrderStatusRepository orderRepository;

    private final AppUser customer = new AppUser(
        1L, "customer@example.com", "",
        "Demo Customer", "Research Lab",
        Role.CUSTOMER
    );

    private final AppUser vendor = new AppUser(
        2L, "vendor@example.com", "",
        "Demo Vendor", "Example BioSupplier",
        Role.VENDOR
    );

    @Test
    void customerCanCheckout() {
        cartService.addItem(customer, 2L, 2);

        var result = checkoutService.checkout(
            customer, List.of(2L)
        );

        assertEquals(1, result.orderIds().size());

        long orderId = result.orderIds().get(0);

        var order = orderRepository.find(orderId, customer)
            .orElseThrow();

        assertEquals("CONFIRMED", order.status().name());
        assertEquals(1, order.items().size());
        assertEquals("PCR Kit", order.items().get(0).productName());
        assertEquals(2, order.items().get(0).quantity());

        assertEquals(
            0,
            order.total().compareTo(new BigDecimal("240.00"))
        );

        assertTrue(cartService.getCart(customer).items().isEmpty());
    }

    @Test
    void checkoutOnlyRemovesSelectedProducts() {
        cartService.addItem(customer, 1L, 1);
        cartService.addItem(customer, 2L, 2);

        checkoutService.checkout(customer, List.of(2L));

        var remainingCart = cartService.getCart(customer);

        assertEquals(1, remainingCart.items().size());
        assertEquals(1L, remainingCart.items().get(0).productId());
    }

    @Test
    void checkoutCreatesSeparateOrdersForDifferentVendors() {
        cartService.addItem(customer, 1L, 1);
        cartService.addItem(customer, 2L, 1);

        var result = checkoutService.checkout(
            customer, List.of(1L, 2L)
        );

        assertEquals(2, result.orderIds().size());
        assertNotEquals(
            result.orderIds().get(0),
            result.orderIds().get(1)
        );

        assertEquals(
            2,
            orderRepository.list(customer).size()
        );
    }

    @Test
    void vendorCannotCheckout() {
        var exception = assertThrows(
            ResponseStatusException.class,
            () -> checkoutService.checkout(vendor, List.of(2L))
        );

        assertEquals(403, exception.getStatusCode().value());
    }

    @Test
    void guestCannotCheckout() {
        var exception = assertThrows(
            ResponseStatusException.class,
            () -> checkoutService.checkout(null, List.of(2L))
        );

        assertEquals(401, exception.getStatusCode().value());
    }

    @Test
    void cannotCheckoutEmptySelection() {
        var exception = assertThrows(
            ResponseStatusException.class,
            () -> checkoutService.checkout(customer, List.of())
        );

        assertEquals(400, exception.getStatusCode().value());
    }

    @Test
    void cannotCheckoutProductNotInCart() {
        var exception = assertThrows(
            ResponseStatusException.class,
            () -> checkoutService.checkout(customer, List.of(2L))
        );

        assertEquals(400, exception.getStatusCode().value());
    }

    @Test
    void cannotCheckoutDuplicateProducts() {
        cartService.addItem(customer, 2L, 1);

        var exception = assertThrows(
            ResponseStatusException.class,
            () -> checkoutService.checkout(customer, List.of(2L, 2L))
        );

        assertEquals(400, exception.getStatusCode().value());
    }
}
