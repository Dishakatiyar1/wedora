# REST API v1

Route handlers will remain thin: validate the request, identify the caller, authorize access, call a domain module service, and format a documented response. Keep public wedding, guest-token, vendor-directory, and private workspace routes in separate namespaces.
