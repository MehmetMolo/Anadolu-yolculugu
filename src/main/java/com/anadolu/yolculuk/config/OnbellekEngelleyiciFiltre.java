package com.anadolu.yolculuk.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Tarayicinin eski oyun.html / uygulama.js dosyalarini disk onbelleginden (cache)
 * yuklemesini kesin olarak engelleyen HTTP baslik filtresi.
 */
@Component
public class OnbellekEngelleyiciFiltre implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        if (request instanceof HttpServletRequest req && response instanceof HttpServletResponse res) {
            String uri = req.getRequestURI().toLowerCase();
            if (uri.equals("/") || uri.endsWith(".html") || uri.endsWith(".js") || uri.endsWith(".css")) {
                res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
                res.setHeader("Pragma", "no-cache");
                res.setDateHeader("Expires", 0);
            }
        }
        chain.doFilter(request, response);
    }
}
