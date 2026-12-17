package com.convertly.security;

import jakarta.servlet.http.HttpServletRequest;

import java.net.InetAddress;
import java.net.UnknownHostException;

/** Resolves the caller's address, trusting X-Forwarded-For only when the direct peer is a local or private proxy. */
public final class ClientIp {

    private ClientIp() {}

    public static String of(HttpServletRequest request) {
        String peer = request.getRemoteAddr();
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank() && isInternal(peer)) {
            return forwarded.split(",")[0].trim();
        }
        return peer;
    }

    private static boolean isInternal(String address) {
        try {
            InetAddress ip = InetAddress.getByName(address);
            return ip.isLoopbackAddress() || ip.isSiteLocalAddress() || ip.isLinkLocalAddress();
        } catch (UnknownHostException e) {
            return false;
        }
    }
}
