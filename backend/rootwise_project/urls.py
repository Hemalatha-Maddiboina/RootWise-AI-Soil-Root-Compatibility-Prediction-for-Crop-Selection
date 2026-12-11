from pathlib import Path
import mimetypes

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404, JsonResponse
from django.urls import include, path, re_path


def serve_react_frontend(request, path=""):
    """Serve built React bundle when accessed directly via Django."""
    if path.startswith("api/"):
        return JsonResponse({"error": "API endpoint not found."}, status=404)

    dist_dir = Path(settings.FRONTEND_DIST_DIR)
    if not dist_dir.exists():
        return JsonResponse(
            {
                "service": "RootWise AI Django Backend",
                "status": "running",
                "message": "Frontend dist not built yet. Run Vite dev server or npm run build.",
            }
        )

    if path:
        target = (dist_dir / path).resolve()
        if str(target).startswith(str(dist_dir.resolve())) and target.is_file():
            ctype, _ = mimetypes.guess_type(str(target))
            return FileResponse(open(target, "rb"), content_type=ctype or "application/octet-stream")

    index_file = dist_dir / "index.html"
    if not index_file.exists():
        raise Http404("Frontend index.html not found.")
    return FileResponse(open(index_file, "rb"), content_type="text/html")


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("crop_api.urls")),
    re_path(r"^(?P<path>.*)$", serve_react_frontend),
]
