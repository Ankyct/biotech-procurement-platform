package com.biotech.procurement.orderprocessing;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;
import com.biotech.procurement.productservices.Product;
import com.biotech.procurement.productservices.ProductService;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final ProductService productService;

    public CartService(
            CartRepository cartRepository,
            ProductService productService) {
        this.cartRepository = cartRepository;
        this.productService = productService;
    }

    // Data returned to the frontend.
    public record CartItemResponse(
            long productId,
            String name,
            String vendor,
            BigDecimal price,
            int quantity,
            BigDecimal subtotal
    ) {}

    public record CartResponse(
            List<CartItemResponse> items,
            int totalQuantity,
            BigDecimal totalPrice
    ) {}

    // Get the current customer's cart.
    public CartResponse getCart(AppUser user) {
        requireCustomer(user);

        List<CartItemResponse> items = cartRepository
                .findByCustomerId(user.id())
                .stream()
                .map(item -> {
                    Product product = productService
                            .findById(item.productId())
                            .orElseThrow(() ->
                                new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Product no longer exists"
                                )
                            );

                    BigDecimal subtotal = product.price()
                            .multiply(BigDecimal.valueOf(
                                    item.quantity()));

                    return new CartItemResponse(
                            product.id(),
                            product.name(),
                            product.vendor(),
                            product.price(),
                            item.quantity(),
                            subtotal
                    );
                })
                .toList();

        int totalQuantity = items.stream()
                .mapToInt(CartItemResponse::quantity)
                .sum();

        BigDecimal totalPrice = items.stream()
                .map(CartItemResponse::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartResponse(
                items,
                totalQuantity,
                totalPrice
        );
    }

    // Add a product to the cart.
    public CartResponse addItem(
            AppUser user,
            long productId,
            int quantity) {

        requireCustomer(user);
        validateQuantity(quantity);
        requireProduct(productId);

        cartRepository.addItem(
                user.id(),
                productId,
                quantity
        );

        return getCart(user);
    }

    // Update the quantity of a cart item.
    public CartResponse updateQuantity(
            AppUser user,
            long productId,
            int quantity) {

        requireCustomer(user);

        if (quantity < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity cannot be negative"
            );
        }

        if (quantity == 0) {
            cartRepository.removeItem(
                    user.id(),
                    productId
            );
        } else {
            validateQuantity(quantity);

            boolean updated = cartRepository
                    .updateQuantity(
                            user.id(),
                            productId,
                            quantity
                    );

            if (!updated) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product is not in cart"
                );
            }
        }

        return getCart(user);
    }

    // Remove one item from the cart.
    public CartResponse removeItem(
            AppUser user,
            long productId) {

        requireCustomer(user);

        cartRepository.removeItem(
                user.id(),
                productId
        );

        return getCart(user);
    }

    // Remove all items from the cart.
    public void clearCart(AppUser user) {
        requireCustomer(user);
        cartRepository.clearCart(user.id());
    }

    // Only customers can use the cart.
    private void requireCustomer(AppUser user) {
        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in first"
            );
        }

        if (user.role() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can use the cart"
            );
        }
    }

    private void validateQuantity(int quantity) {
        if (quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be greater than zero"
            );
        }
    }

    private void requireProduct(long productId) {
        if (productService.findById(productId).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found"
            );
        }
    }
}
