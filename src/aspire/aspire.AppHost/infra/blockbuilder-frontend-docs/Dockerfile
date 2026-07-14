# ================================
# 1. Build MkDocs site
# ================================
FROM python:3.12-slim AS builder

# Install mkdocs + optional plugins/themes
RUN pip install --no-cache-dir mkdocs mkdocs-material
RUN pip install "mkdocs-techdocs-core==1.*"

# Copy mkdocs config, docs folder, and theme overrides
COPY mkdocs.yml .
COPY docs /docs

# Build mkdocs site
RUN mkdocs build

# ================================
# 2. Serve with NGINX
# ================================
FROM nginx:alpine AS production

COPY deploy/docs/nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /site /app

# Expose NGINX port
EXPOSE 80

# Use default NGINX entrypoint
CMD ["nginx", "-g", "daemon off;"]
