package com.biotech.procurement.orderprocessing;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.CurrentUser;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final CurrentUser currentUser;

    public CartController(
            CartService cartService,
            CurrentUser currentUser) {
        this.cartService = cartService;
        this.currentUser = currentUser;
    }

    // Get the current customer's shopping cart.
    @GetMapping
    public CartService.CartResponse getCart(
            HttpSession session) {

        return cartService.getCart(requireUser(session));
    }

    // Add a product to the cart.
    @PostMapping("/items")
    public CartService.CartResponse addItem(
            @RequestBody AddItemRequest request,
            HttpSession session) {

        return cartService.addItem(
                requireUser(session),
                request.productId(),
                request.quantity()
        );
    }

    // Update the quantity of an item.
    @PatchMapping("/items/{productId}")
    public CartService.CartResponse updateQuantity(
            @PathVariable long productId,
            @RequestBody UpdateQuantityRequest request,
            HttpSession session) {

        return cartService.updateQuantity(
                requireUser(session),
                productId,
                request.quantity()
        );
    }

    // Remove a product from the cart.
    @DeleteMapping("/items/{productId}")
    public CartService.CartResponse removeItem(
            @PathVariable long productId,
            HttpSession session) {

        return cartService.removeItem(
                requireUser(session),
                productId
        );
    }

    // Clear the entire shopping cart.
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clearCart(HttpSession session) {

        cartService.clearCart(requireUser(session));
    }

    // Check whether the user is logged in.
    private AppUser requireUser(HttpSession session) {
        return currentUser.find(session)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Please log in first"
                        )
                );
    }

    public record AddItemRequest(
            long productId,
            int quantity
    ) {}

    public record UpdateQuantityRequest(
            int quantity
    ) {}
}
