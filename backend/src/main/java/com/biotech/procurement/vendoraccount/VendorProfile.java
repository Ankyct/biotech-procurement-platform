package com.biotech.procurement.vendoraccount;

import java.net.URI;

public record VendorProfile(String id, String name, URI website) {
    public VendorProfile {
        if (website != null && (website.getHost() == null
                || !("https".equalsIgnoreCase(website.getScheme())
                     || "http".equalsIgnoreCase(website.getScheme())))) {
            throw new IllegalArgumentException("Vendor websites must use HTTP or HTTPS.");
        }
    }
}
