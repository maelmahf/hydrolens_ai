# Pin image digests through BASE_IMAGE when mirroring images in deployment.
ARG BASE_IMAGE=python:3.13-slim-bookworm@sha256:f0fa218d5b06f9b9235024fa061cde2cb141f726de52134471053d2d9b5324a3
FROM ${BASE_IMAGE}
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY backend/requirements.lock /app/backend/requirements.lock
RUN python -m pip install --no-cache-dir -r backend/requirements.lock \
    && useradd --create-home --uid 10001 hydrolens \
    && mkdir -p /app/.hydrolens && chown -R hydrolens:hydrolens /app
COPY --chown=hydrolens:hydrolens backend /app/backend
COPY --chown=hydrolens:hydrolens datasets /app/datasets
COPY --chown=hydrolens:hydrolens infrastructure/docker/start-backend.sh /app/start-backend.sh
USER hydrolens
EXPOSE 8000
CMD ["sh", "/app/start-backend.sh"]
