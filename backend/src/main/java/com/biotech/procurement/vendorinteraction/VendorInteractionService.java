package com.biotech.procurement.vendorinteraction;

import com.biotech.procurement.authentication.AppUser;
import com.biotech.procurement.authentication.Role;
import com.biotech.procurement.authentication.UserRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class VendorInteractionService {
    private final VendorInteractionRepository interactions;
    private final UserRepository users;

    public VendorInteractionService(VendorInteractionRepository interactions, UserRepository users) {
        this.interactions = interactions;
        this.users = users;
    }

    // What the log page shows. profileId is the id used by /api/vendors/{id} and /vendors/{id}.
    public record VendorInteraction(String profileId, String vendorName, InteractionType type, long count) {}

    public List<VendorInteraction> list(AppUser user) {
        requireCustomer(user);

        return interactions.findByCustomerId(user.id()).stream()
            .flatMap(row -> toInteraction(row).stream())
            .sorted(Comparator.comparing(VendorInteraction::vendorName)
                    .thenComparing(VendorInteraction::type))
            .toList();
    }

    public void recordContact(AppUser user, long vendorId) {
        requireCustomer(user);
        boolean isVendor = users.findById(vendorId)
            .map(found -> found.role() == Role.VENDOR)
            .orElse(false);
        if (!isVendor) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found");
        }
        interactions.recordContact(user.id(), vendorId);
    }

    private Optional<VendorInteraction> toInteraction(VendorInteractionRepository.InteractionRow row) {
        return users.findById(row.vendorId())
            .filter(vendor -> vendor.role() == Role.VENDOR)
            .map(vendor -> new VendorInteraction(
                profileId(vendor.affiliation()),
                vendor.affiliation(),
                InteractionType.valueOf(row.interactionType()),
                row.total()));
    }

    // Vendor profiles are keyed by a slug of the company name ("Example BioSupplier" ->
    // "example-biosupplier"). Replace with an explicit vendor id column once vendors live in the database.
    static String profileId(String affiliation) {
        return affiliation.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");
    }

    private static void requireCustomer(AppUser user) {
        if (user.role() != Role.CUSTOMER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only customers have a vendor interaction log");
        }
    }
}