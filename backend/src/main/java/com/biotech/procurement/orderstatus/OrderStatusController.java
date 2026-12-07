package com.biotech.procurement.orderstatus;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.CurrentUser;
import com.biotech.procurement.authentication.Role;
import com.biotech.procurement.orderstatus.OrderStatusRepository.OrderDetails;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.biotech.procurement.orderprocessing.CheckoutService;
import org.springframework.web.bind.annotation.PostMapping;

@RestController
@RequestMapping("/api/orders")
public class OrderStatusController {
    private final CurrentUser currentUser;
    private final OrderStatusRepository orders;
    private final CheckoutService checkoutService;

    public OrderStatusController(CurrentUser currentUser, OrderStatusRepository orders, CheckoutService checkoutService) {
        this.currentUser = currentUser;
        this.orders = orders;
        this.checkoutService = checkoutService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutService.CheckoutResponse checkout(
            @RequestBody CheckoutRequest body,
            HttpSession session) {

        return checkoutService.checkout(
                requireUser(session),
                body.selectedProductIds()
        );
    }

    public record CheckoutRequest(List<Long> selectedProductIds) {}

    @GetMapping
    public List<OrderDetails> list(HttpSession session) {
        return orders.list(requireUser(session));
    }

    @GetMapping("/{id}")
    public OrderDetails get(@PathVariable long id, HttpSession session) {
        return orders.find(id, requireUser(session))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PatchMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(@PathVariable long id, @RequestBody StatusUpdate body, HttpSession session) {
        AppUser user = requireUser(session);
        if (user.role() != Role.VENDOR) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        OrderStatus status;
        try {
            status = OrderStatus.valueOf(body.status() == null ? "" : body.status());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid fulfillment status");
        }
        if (status == OrderStatus.CONFIRMED || status == OrderStatus.CANCELED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid fulfillment status");
        }
        if (!orders.update(id, user.id(), status)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    @PostMapping("/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable long id, HttpSession session){
        AppUser user = requireUser(session);
        if (user.role() != Role.CUSTOMER){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        orders.find(id,user)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!orders.cancel(id, user.id())){
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only orders that haven't been shipped can be canceled");
        }
    }

    private AppUser requireUser(HttpSession session) {
        return currentUser.find(session)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public record StatusUpdate(String status) {}
}
