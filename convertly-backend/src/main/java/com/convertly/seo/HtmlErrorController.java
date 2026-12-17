package com.convertly.seo;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.web.servlet.error.ErrorController;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

/** Renders the branded 404 and 500 pages (the SPA shell with noindex) instead of an empty error response. */
@Controller
public class HtmlErrorController implements ErrorController {

    private final PageRenderer renderer;

    public HtmlErrorController(PageRenderer renderer) {
        this.renderer = renderer;
    }

    @RequestMapping("/error")
    @ResponseBody
    public ResponseEntity<String> error(HttpServletRequest request) {
        Object status = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        int code = status instanceof Integer i ? i : 500;
        return code == 404 ? renderer.notFound() : renderer.serverError();
    }
}
