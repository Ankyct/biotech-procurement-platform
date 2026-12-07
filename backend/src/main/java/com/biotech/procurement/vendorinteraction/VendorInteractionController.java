package com.biotech.procurement.vendorinteraction;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.CurrentUser;
import com.biotech.procurement.vendorinteraction.VendorInteractionService.VendorInteraction;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/vendor-interactions")
public class VendorInteractionController {
    private final CurrentUser currentUser;
    private final VendorInteractionService service;

    public VendorInteractionController(CurrentUser currentUser, VendorInteractionService service) {
        this.currentUser = currentUser;
        this.service = service;
    }

    @GetMapping
    public List<VendorInteraction> list(HttpSession session) {
        return service.list(requireUser(session));
    }

    // Call this whenever a customer contacts a vendor (for example, when chat sends a first message).
    @PostMapping("/contacts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void recordContact(@RequestBody ContactRequest body, HttpSession session) {
        service.recordContact(requireUser(session), body.vendorId());
    }

    public record ContactRequest(long vendorId) {}

    private AppUser requireUser(HttpSession session) {
        return currentUser.find(session)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}