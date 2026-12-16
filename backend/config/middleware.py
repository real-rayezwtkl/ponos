class OptionalTrailingSlashMiddleware:
    """
    Treat /api/foo and /api/foo/ identically, without redirecting.

    Some proxies (notably Vercel rewrites) can drop the trailing slash. Django would
    answer with a 301 to the backend's own domain, which browsers block for cross-site
    POSTs and which can loop. Resolving the slashed URL internally avoids all of that.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path_info
        last = path.rsplit("/", 1)[-1]
        if path.startswith(("/api/", "/accounts/")) and not path.endswith("/") and "." not in last:
            request.path_info = path + "/"
        return self.get_response(request)
