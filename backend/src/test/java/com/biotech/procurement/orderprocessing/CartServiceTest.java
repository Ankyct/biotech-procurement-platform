package com.biotech.procurement.orderprocessing;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:cart-test",
    "spring.sql.init.mode=always"
})
@Transactional
class CartServiceTest {

    @Autowired
    private CartService cartService;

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
    void addProductToCart() {
        var cart = cartService.addItem(customer, 2L, 1);

        assertEquals(1, cart.totalQuantity());
        assertEquals(1, cart.items().size());
        assertEquals("PCR Kit", cart.items().get(0).name());
        assertEquals(0, cart.totalPrice()
            .compareTo(new java.math.BigDecimal("120.00")));
    }

    @Test
    void addingSameProductIncreasesQuantity() {
        cartService.addItem(customer, 2L, 1);

        var cart = cartService.addItem(customer, 2L, 2);

        assertEquals(3, cart.totalQuantity());
        assertEquals(1, cart.items().size());
        assertEquals(0, cart.totalPrice()
            .compareTo(new java.math.BigDecimal("360.00")));
    }

    @Test
    void updateCartQuantity() {
        cartService.addItem(customer, 2L, 1);

        var cart = cartService.updateQuantity(
            customer, 2L, 5
        );

        assertEquals(5, cart.totalQuantity());
        assertEquals(0, cart.totalPrice()
            .compareTo(new java.math.BigDecimal("600.00")));
    }

    @Test
    void removeProductFromCart() {
        cartService.addItem(customer, 2L, 1);

        var cart = cartService.removeItem(customer, 2L);

        assertTrue(cart.items().isEmpty());
        assertEquals(0, cart.totalQuantity());
    }

    @Test
    void vendorCannotAddToCart() {
        ResponseStatusException exception =
            assertThrows(
                ResponseStatusException.class,
                () -> cartService.addItem(vendor, 2L, 1)
            );

        assertEquals(403, exception.getStatusCode().value());
    }

    @Test
    void guestCannotAddToCart() {
        ResponseStatusException exception =
            assertThrows(
                ResponseStatusException.class,
                () -> cartService.addItem(null, 2L, 1)
            );

        assertEquals(401, exception.getStatusCode().value());
    }

    @Test
    void invalidQuantityIsRejected() {
        ResponseStatusException exception =
            assertThrows(
                ResponseStatusException.class,
                () -> cartService.addItem(customer, 2L, -1)
            );

        assertEquals(400, exception.getStatusCode().value());
    }

    @Test
    void invalidProductIsRejected() {
        ResponseStatusException exception =
            assertThrows(
                ResponseStatusException.class,
                () -> cartService.addItem(customer, 999L, 1)
            );

        assertEquals(404, exception.getStatusCode().value());
    }
}
